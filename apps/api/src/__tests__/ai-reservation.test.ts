/// <reference types="node" />
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from './testDb';

const ALICE = '00000000-0000-0000-0000-00000000000a';
const BOB = '00000000-0000-0000-0000-00000000000b';
// 2026-12-23（水）12:00 JST
const WED = '2026-12-23T12:00:00+09:00';

type Reservation = {
  ok: boolean;
  reason?: string;
  reservation_id?: string;
  remaining?: number;
  next_reset_at?: string;
};

let db: PGlite;
let sequence = 0;

async function reserve(now: string, userId = ALICE, cost = 0.002, attemptId?: string) {
  sequence += 1;
  const { rows } = await db.query<{ result: Reservation }>(
    'select public.reserve_ai_judge($1, $2, $3, $4) as result',
    [userId, attemptId ?? `attempt-${sequence}`, cost, now],
  );
  return rows[0].result;
}

async function settle(id: string | undefined, cost: number | null, refund: boolean) {
  const { rows } = await db.query<{ done: boolean }>(
    'select public.settle_ai_judge($1, $2, $3) as done',
    [id, cost, refund],
  );
  return rows[0].done;
}

async function spent(periodKey: string) {
  const { rows } = await db.query<{ spent_usd: string }>(
    'select spent_usd from public.global_budget_locks where period_key = $1',
    [periodKey],
  );
  return Number(rows[0]?.spent_usd ?? 0);
}

async function ledger() {
  const { rows } = await db.query<{ status: string; estimated_cost_usd: string }>(
    'select status, estimated_cost_usd from public.ai_usage_ledger order by created_at',
  );
  return rows.map((row) => ({ status: row.status, cost: Number(row.estimated_cost_usd) }));
}

// 上限の検証用に、過去の利用を台帳へ直接入れる
async function addUsage(dateJst: string, count: number) {
  await db.query(
    `insert into public.ai_usage_ledger
       (user_id, attempt_id, date_jst, month_jst, estimated_cost_usd, status, created_at)
     select $1, 'past-' || $2 || '-' || n, $2::date, left($2, 7), 0.002, 'settled', $2::date
     from generate_series(1, $3::int) as n`,
    [ALICE, dateJst, count],
  );
}

beforeAll(async () => {
  db = await createTestDb();
  await db.exec(`insert into auth.users (id) values ('${ALICE}'), ('${BOB}');
                 insert into public.users (id) values ('${ALICE}'), ('${BOB}');`);
}, 30_000);

beforeEach(async () => {
  await db.exec('delete from public.ai_usage_ledger; delete from public.global_budget_locks;');
});

afterAll(async () => {
  await db.close();
});

describe('AI 判定の予約', () => {
  it('予約すると台帳と日・月の予算に記録する', async () => {
    const result = await reserve(WED);
    expect(result).toMatchObject({ ok: true, remaining: 3 });
    expect(await ledger()).toEqual([{ status: 'reserved', cost: 0.002 }]);
    expect(await spent('day:2026-12-23')).toBe(0.002);
    expect(await spent('month:2026-12')).toBe(0.002);
  });

  it('週4回を超えると予約せず、次の月曜 00:00 JST を返す', async () => {
    await addUsage('2026-12-21', 4);
    const result = await reserve('2026-12-27T23:59:59+09:00');
    expect(result).toMatchObject({ ok: false, reason: 'weekly_limit' });
    expect(Date.parse(result.next_reset_at ?? '')).toBe(Date.parse('2026-12-28T00:00:00+09:00'));
    expect(await ledger()).toHaveLength(4);
    expect(await spent('month:2026-12')).toBe(0);
  });

  it('週の枠は月曜 00:00 JST に回復する', async () => {
    await addUsage('2026-12-27', 4);
    expect(await reserve('2026-12-28T00:00:00+09:00')).toMatchObject({ ok: true, remaining: 3 });
  });

  it('日4回に達した当日は予約できない', async () => {
    await addUsage('2026-12-23', 4);
    const result = await reserve(WED);
    // 週も同時に尽きるため、回復は次の月曜になる
    expect(result).toMatchObject({ ok: false, reason: 'weekly_limit' });
    expect(Date.parse(result.next_reset_at ?? '')).toBe(Date.parse('2026-12-28T00:00:00+09:00'));
  });

  it('月20回に達すると翌月まで予約できない', async () => {
    await addUsage('2026-12-01', 20);
    const result = await reserve(WED);
    expect(result).toMatchObject({ ok: false, reason: 'monthly_limit' });
    expect(Date.parse(result.next_reset_at ?? '')).toBe(Date.parse('2027-01-01T00:00:00+09:00'));
  });

  it('残数は週と月の小さいほう', async () => {
    await addUsage('2026-12-01', 19);
    expect(await reserve(WED)).toMatchObject({ ok: true, remaining: 0 });
  });

  it('月をまたぐ週でも前月分を週の枠に数える', async () => {
    await addUsage('2026-12-28', 4);
    expect(await reserve('2027-01-01T12:00:00+09:00')).toMatchObject({
      ok: false,
      reason: 'weekly_limit',
    });
  });

  it.each([
    ['day:2026-12-23', 'daily_budget', 2],
    ['month:2026-12', 'monthly_budget', 10],
  ])('%s の予算を超える予約はしない', async (periodKey, reason, limit) => {
    await db.query(
      'insert into public.global_budget_locks (period_key, spent_usd, limit_usd) values ($1, $2, $3)',
      [periodKey, limit - 0.001, limit],
    );
    expect(await reserve(WED)).toMatchObject({ ok: false, reason });
    expect(await ledger()).toEqual([]);
    expect(await spent(periodKey)).toBe(limit - 0.001);
  });

  it('予算の上限ちょうどまでは予約でき、全利用者で共有する', async () => {
    expect((await reserve(WED, ALICE, 1.5)).ok).toBe(true);
    expect((await reserve(WED, BOB, 0.5)).ok).toBe(true);
    expect(await reserve(WED, BOB, 0.000001)).toMatchObject({ reason: 'daily_budget' });
  });

  it('同じ attempt_id は二重に予約しない', async () => {
    expect((await reserve(WED, ALICE, 0.002, 'same')).ok).toBe(true);
    expect(await reserve(WED, ALICE, 0.002, 'same')).toEqual({
      ok: false,
      reason: 'duplicate_attempt',
    });
    expect(await spent('month:2026-12')).toBe(0.002);
  });

  it('存在しない利用者は予約できない', async () => {
    expect(await reserve(WED, '00000000-0000-0000-0000-0000000000ff')).toEqual({
      ok: false,
      reason: 'user_not_found',
    });
  });

  it('0以下の見積もりはエラーにする', async () => {
    await expect(reserve(WED, ALICE, 0)).rejects.toThrow('estimated cost');
  });
});

describe('AI 判定の精算', () => {
  it('実費との差額を予約した日・月の予算へ反映する', async () => {
    const { reservation_id } = await reserve(WED);
    expect(await settle(reservation_id, 0.0015, false)).toBe(true);
    expect(await ledger()).toEqual([{ status: 'settled', cost: 0.0015 }]);
    expect(await spent('day:2026-12-23')).toBe(0.0015);
    expect(await spent('month:2026-12')).toBe(0.0015);
  });

  it('個人枠を返却しても実費は予算に残る', async () => {
    await addUsage('2026-12-21', 3);
    const { reservation_id } = await reserve(WED);
    expect(await settle(reservation_id, 0.001, true)).toBe(true);
    expect(await spent('month:2026-12')).toBe(0.001);
    expect((await ledger()).at(-1)).toEqual({ status: 'released', cost: 0.001 });
    expect(await reserve(WED)).toMatchObject({ ok: true, remaining: 0 });
  });

  it('実費が不明なら予約額を残す', async () => {
    const { reservation_id } = await reserve(WED);
    await settle(reservation_id, null, true);
    expect(await spent('month:2026-12')).toBe(0.002);
  });

  it('二度目の精算は何も変えない', async () => {
    const { reservation_id } = await reserve(WED);
    await settle(reservation_id, 0.0015, false);
    expect(await settle(reservation_id, 0, true)).toBe(false);
    expect(await ledger()).toEqual([{ status: 'settled', cost: 0.0015 }]);
    expect(await spent('month:2026-12')).toBe(0.0015);
  });

  it('負の実費はエラーにして何も変えない', async () => {
    const { reservation_id } = await reserve(WED);
    await expect(settle(reservation_id, -1, false)).rejects.toThrow('actual cost');
    expect(await ledger()).toEqual([{ status: 'reserved', cost: 0.002 }]);
    expect(await spent('month:2026-12')).toBe(0.002);
  });

  it('10分以内に5回失敗すると一時的に予約できない', async () => {
    for (let i = 0; i < 5; i += 1) {
      const { reservation_id } = await reserve(WED);
      await settle(reservation_id, 0, true);
    }
    expect(await reserve(WED)).toEqual({ ok: false, reason: 'rate_limited' });
    expect((await reserve('2026-12-23T12:10:00+09:00')).ok).toBe(true);
  });
});

describe('実行権限', () => {
  it.each(['anon', 'authenticated'])('%s は予約も精算もできない', async (role) => {
    for (const sql of [
      `select public.reserve_ai_judge('${ALICE}', 'x', 0.002)`,
      `select public.settle_ai_judge('${ALICE}', 0, true)`,
    ]) {
      await db.exec(`set role ${role};`);
      try {
        await expect(db.query(sql)).rejects.toThrow('permission denied');
      } finally {
        await db.exec('reset role;');
      }
    }
  });

  it('service_role は実行できる', async () => {
    await db.exec('set role service_role;');
    try {
      const { reservation_id } = await reserve(WED);
      expect(await settle(reservation_id, 0.001, false)).toBe(true);
    } finally {
      await db.exec('reset role;');
    }
  });
});
