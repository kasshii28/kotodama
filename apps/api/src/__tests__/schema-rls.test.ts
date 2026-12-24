/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const HERE = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS = resolve(HERE, '../../../../supabase/migrations');

// Supabase が用意するロール・auth スキーマ・既定権限の最小の代替
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated, service_role;
  alter default privileges in schema public
    grant all on tables to anon, authenticated, service_role;
`;

const ALICE = '00000000-0000-0000-0000-00000000000a';
const BOB = '00000000-0000-0000-0000-00000000000b';

const USER_TABLES = [
  'users',
  'quest_runs',
  'turn_attempts',
  'episode_rewards',
  'user_progress',
  'kotodama_items',
  'ai_usage_ledger',
];
const ALL_TABLES = [...USER_TABLES, 'global_budget_locks'];

const seed = (userId: string) => `
  insert into auth.users (id) values ('${userId}');
  insert into public.users (id) values ('${userId}');
  insert into public.quest_runs (id, user_id, episode_id, node_id, state_json)
    values ('${userId}', '${userId}', 'ep01', 'ep01-battle-1', '{}');
  insert into public.turn_attempts (user_id, run_id, turn_no, attempt_id)
    values ('${userId}', '${userId}', 1, 'a1');
  insert into public.episode_rewards (user_id, episode_id, base_exp, base_gold)
    values ('${userId}', 'ep01', 30, 20);
  insert into public.user_progress (user_id, episode_id, node_id, status)
    values ('${userId}', 'ep01', 'ep01-battle-1', 'cleared');
  insert into public.kotodama_items (user_id, phrase_id) values ('${userId}', 'watch-out');
  insert into public.ai_usage_ledger (user_id, date_jst, month_jst, estimated_cost_usd, status)
    values ('${userId}', '2026-12-25', '2026-12', 0.002, 'settled');
`;

let db: PGlite;

async function asRole(role: 'anon' | 'authenticated', userId: string, sql: string) {
  await db.exec(`set request.jwt.claim.sub = '${userId}'; set role ${role};`);
  try {
    return await db.query<Record<string, unknown>>(sql);
  } finally {
    await db.exec('reset role; reset request.jwt.claim.sub;');
  }
}

beforeAll(async () => {
  db = await PGlite.create();
  await db.exec(SUPABASE_STUB);
  for (const name of readdirSync(MIGRATIONS).sort()) {
    await db.exec(readFileSync(resolve(MIGRATIONS, name), 'utf8'));
  }
  await db.exec(seed(ALICE) + seed(BOB));
  await db.exec(
    "insert into public.global_budget_locks (period_key, limit_usd) values ('day:2026-12-25', 2)",
  );
}, 30_000);

afterAll(async () => {
  await db.close();
});

describe('スキーマと RLS', () => {
  it('全テーブルで RLS が有効', async () => {
    const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r'`,
    );
    expect(rows.map((row) => row.relname).sort()).toEqual([...ALL_TABLES].sort());
    expect(rows.every((row) => row.relrowsecurity)).toBe(true);
  });

  it('users の初期値', async () => {
    const { rows } = await db.query(
      `select plan_tier, exp, level, gold, water_count from public.users where id = '${ALICE}'`,
    );
    expect(rows).toEqual([{ plan_tier: 'free', exp: 0, level: 1, gold: 0, water_count: 1 }]);
  });

  it.each(USER_TABLES)('%s は本人の行だけ参照できる', async (table) => {
    const owner = table === 'users' ? 'id' : 'user_id';
    const { rows } = await asRole('authenticated', ALICE, `select ${owner} from public.${table}`);
    expect(rows).toEqual([{ [owner]: ALICE }]);
  });

  it.each(ALL_TABLES)('%s はクライアントから書き込めない', async (table) => {
    const column = { users: 'id', global_budget_locks: 'period_key' }[table] ?? 'user_id';
    for (const role of ['anon', 'authenticated'] as const) {
      for (const sql of [
        `insert into public.${table} default values`,
        `update public.${table} set ${column} = ${column}`,
        `delete from public.${table}`,
        `truncate public.${table} cascade`,
      ]) {
        await expect(asRole(role, ALICE, sql)).rejects.toThrow('permission denied');
      }
    }
  });

  it('未ログインと全体予算はクライアントから参照できない', async () => {
    for (const table of ALL_TABLES) {
      await expect(asRole('anon', ALICE, `select * from public.${table}`)).rejects.toThrow(
        'permission denied',
      );
    }
    await expect(
      asRole('authenticated', ALICE, 'select * from public.global_budget_locks'),
    ).rejects.toThrow('permission denied');
  });

  it('他人の run に試行を紐付けられない', async () => {
    await expect(
      db.exec(`insert into public.turn_attempts (user_id, run_id, turn_no, attempt_id)
               values ('${ALICE}', '${BOB}', 1, 'x')`),
    ).rejects.toThrow('foreign key');
  });

  it('初回報酬は利用者とエピソードごとに1件', async () => {
    await expect(
      db.exec(`insert into public.episode_rewards (user_id, episode_id, base_exp, base_gold)
               values ('${ALICE}', 'ep01', 30, 20)`),
    ).rejects.toThrow('duplicate key');
  });

  it('認証ユーザーを削除すると本人のデータだけが消え、全体予算は残る', async () => {
    await db.exec(`delete from auth.users where id = '${BOB}'`);
    for (const table of USER_TABLES) {
      const { rows } = await db.query(`select * from public.${table}`);
      expect(rows).toHaveLength(1);
    }
    const budget = await db.query('select * from public.global_budget_locks');
    expect(budget.rows).toHaveLength(1);
  });
});
