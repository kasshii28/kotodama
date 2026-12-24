-- 初期スキーマ（app-specs/04 4章）。
-- クライアントは本人の行の SELECT だけを許可し、書き込みはサーバー（service_role）だけが行う。

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  age_confirmed_at timestamptz,
  ai_consent_at timestamptz,
  plan_tier text not null default 'free' check (plan_tier in ('free', 'pro')),
  exp integer not null default 0 check (exp >= 0),
  level smallint not null default 1 check (level between 1 and 3),
  gold integer not null default 0 check (gold >= 0),
  job_id text not null default 'adventurer',
  water_count smallint not null default 1 check (water_count between 0 and 2),
  created_at timestamptz not null default now()
);

create table public.quest_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  episode_id text not null,
  node_id text not null,
  state_json jsonb not null,
  -- 楽観ロック用
  version integer not null default 1 check (version >= 1),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index quest_runs_user_id_idx on public.quest_runs (user_id);

create table public.turn_attempts (
  user_id uuid not null,
  run_id uuid not null,
  turn_no integer not null check (turn_no >= 1),
  attempt_id text not null,
  -- 推論中は null
  result_json jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, run_id, turn_no, attempt_id),
  -- 他人の run への紐付けを防ぐ
  foreign key (run_id, user_id) references public.quest_runs (id, user_id) on delete cascade
);
create index turn_attempts_run_idx on public.turn_attempts (run_id, user_id);

create table public.episode_rewards (
  user_id uuid not null references public.users (id) on delete cascade,
  episode_id text not null,
  base_exp integer not null check (base_exp >= 0),
  bonus_exp integer not null default 0 check (bonus_exp >= 0),
  base_gold integer not null check (base_gold >= 0),
  bonus_gold integer not null default 0 check (bonus_gold >= 0),
  claimed_at timestamptz not null default now(),
  primary key (user_id, episode_id)
);

create table public.user_progress (
  user_id uuid not null references public.users (id) on delete cascade,
  episode_id text not null,
  node_id text not null,
  status text not null check (status in ('in_progress', 'cleared')),
  best_rank text,
  primary key (user_id, episode_id, node_id)
);

create table public.kotodama_items (
  user_id uuid not null references public.users (id) on delete cascade,
  phrase_id text not null,
  -- 0: 発見 / 1: 習得 / 2: 熟練★
  mastery_level smallint not null default 0 check (mastery_level between 0 and 2),
  equipped_slot smallint check (equipped_slot between 1 and 4),
  next_review_at timestamptz,
  primary key (user_id, phrase_id),
  -- 未装備（null）は何件でも可。スロットを入れ替えるときは、サーバー側で先に null に戻す
  unique (user_id, equipped_slot)
);

create table public.ai_usage_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  date_jst date not null,
  month_jst text not null check (month_jst ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  estimated_cost_usd numeric(10, 6) not null check (estimated_cost_usd >= 0),
  status text not null check (status in ('reserved', 'settled', 'released')),
  created_at timestamptz not null default now()
);
create index ai_usage_ledger_user_date_idx on public.ai_usage_ledger (user_id, date_jst);
create index ai_usage_ledger_user_month_idx on public.ai_usage_ledger (user_id, month_jst);

-- アプリ全体の予算。利用者の削除後も支出額が残る
create table public.global_budget_locks (
  period_key text primary key check (period_key ~ '^(day:\d{4}-\d{2}-\d{2}|month:\d{4}-\d{2})$'),
  spent_usd numeric(10, 6) not null default 0 check (spent_usd >= 0),
  limit_usd numeric(10, 6) not null check (limit_usd >= 0)
);

-- Supabase の既定権限はクライアントにも書き込みを与えるため、いったんすべて取り消す
revoke all on
  public.users,
  public.quest_runs,
  public.turn_attempts,
  public.episode_rewards,
  public.user_progress,
  public.kotodama_items,
  public.ai_usage_ledger,
  public.global_budget_locks
from public, anon, authenticated;

grant all on
  public.users,
  public.quest_runs,
  public.turn_attempts,
  public.episode_rewards,
  public.user_progress,
  public.kotodama_items,
  public.ai_usage_ledger,
  public.global_budget_locks
to service_role;

-- ゲスト（匿名サインイン）も authenticated ロールになる
grant select on
  public.users,
  public.quest_runs,
  public.turn_attempts,
  public.episode_rewards,
  public.user_progress,
  public.kotodama_items,
  public.ai_usage_ledger
to authenticated;

alter table public.users enable row level security;
alter table public.quest_runs enable row level security;
alter table public.turn_attempts enable row level security;
alter table public.episode_rewards enable row level security;
alter table public.user_progress enable row level security;
alter table public.kotodama_items enable row level security;
alter table public.ai_usage_ledger enable row level security;
alter table public.global_budget_locks enable row level security;

create policy users_select_own on public.users
  for select to authenticated using (id = (select auth.uid()));
create policy quest_runs_select_own on public.quest_runs
  for select to authenticated using (user_id = (select auth.uid()));
create policy turn_attempts_select_own on public.turn_attempts
  for select to authenticated using (user_id = (select auth.uid()));
create policy episode_rewards_select_own on public.episode_rewards
  for select to authenticated using (user_id = (select auth.uid()));
create policy user_progress_select_own on public.user_progress
  for select to authenticated using (user_id = (select auth.uid()));
create policy kotodama_items_select_own on public.kotodama_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy ai_usage_ledger_select_own on public.ai_usage_ledger
  for select to authenticated using (user_id = (select auth.uid()));
