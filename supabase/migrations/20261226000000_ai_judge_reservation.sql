-- AI 判定枠と全体予算の事前予約・精算（app-specs/05 3章）。
-- API は AI を呼ぶ前に reserve_ai_judge、呼んだ後に settle_ai_judge を RPC で実行する。

-- 同じ attempt の二重予約を防ぐ。
-- default のない not null 列のため、台帳が空であることを前提にする（行があると適用に失敗する）
alter table public.ai_usage_ledger
  add column attempt_id text not null,
  add constraint ai_usage_ledger_user_attempt_key unique (user_id, attempt_id);

-- 予約できないときは何も記録せず、ok=false と reason を返す（呼び出し側は2択モードへ誘導する）。
-- p_now はテスト用。API からは指定しない。
create function public.reserve_ai_judge(
  p_user_id uuid,
  p_attempt_id text,
  p_estimated_cost_usd numeric,
  p_now timestamptz default now()
) returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  -- 個人枠と連続失敗の上限。全体予算の上限は global_budget_locks.limit_usd が正
  c_week_limit constant integer := 4;
  c_day_limit constant integer := 4;
  c_month_limit constant integer := 20;
  c_failure_limit constant integer := 5;
  c_failure_window constant interval := interval '10 minutes';

  v_local timestamp := p_now at time zone 'Asia/Tokyo';
  v_today date := v_local::date;
  v_week_start date := date_trunc('week', v_local)::date; -- 月曜
  v_month text := to_char(v_local, 'YYYY-MM');
  v_day_key text := 'day:' || to_char(v_local, 'YYYY-MM-DD');
  v_month_key text := 'month:' || to_char(v_local, 'YYYY-MM');
  v_next_day timestamptz := (v_today + 1)::timestamp at time zone 'Asia/Tokyo';
  v_next_week timestamptz := (v_week_start + 7)::timestamp at time zone 'Asia/Tokyo';
  v_next_month timestamptz :=
    (date_trunc('month', v_local) + interval '1 month') at time zone 'Asia/Tokyo';
  v_week_used integer;
  v_day_used integer;
  v_month_used integer;
  v_remaining integer;
  v_over_budget boolean;
  v_id uuid;
begin
  if p_attempt_id is null or p_attempt_id = '' then
    raise exception 'attempt_id is required';
  end if;
  if p_estimated_cost_usd is null or p_estimated_cost_usd <= 0 then
    raise exception 'estimated cost must be positive';
  end if;

  -- 同じ利用者の予約を直列化する（子テーブルへの追加は妨げない）
  perform 1 from public.users where id = p_user_id for no key update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'user_not_found');
  end if;

  if exists (
    select 1 from public.ai_usage_ledger
    where user_id = p_user_id and attempt_id = p_attempt_id
  ) then
    return jsonb_build_object('ok', false, 'reason', 'duplicate_attempt');
  end if;

  if (
    select count(*) from public.ai_usage_ledger
    where user_id = p_user_id and status = 'released' and created_at > p_now - c_failure_window
  ) >= c_failure_limit then
    return jsonb_build_object('ok', false, 'reason', 'rate_limited');
  end if;

  -- 返却済み（released）は個人枠に数えない
  select
    count(*) filter (where date_jst >= v_week_start),
    count(*) filter (where date_jst = v_today),
    count(*) filter (where month_jst = v_month)
  into v_week_used, v_day_used, v_month_used
  from public.ai_usage_ledger
  where user_id = p_user_id
    and status <> 'released'
    and (date_jst >= v_week_start or month_jst = v_month);

  v_remaining := least(
    c_week_limit - v_week_used,
    c_day_limit - v_day_used,
    c_month_limit - v_month_used
  );
  if v_remaining <= 0 then
    return jsonb_build_object(
      'ok', false,
      'reason', case
        when v_month_used >= c_month_limit then 'monthly_limit'
        when v_week_used >= c_week_limit then 'weekly_limit'
        else 'daily_limit'
      end,
      -- 尽きている枠がすべて回復する日時（greatest は null を無視する）
      'next_reset_at', greatest(
        case when v_day_used >= c_day_limit then v_next_day end,
        case when v_week_used >= c_week_limit then v_next_week end,
        case when v_month_used >= c_month_limit then v_next_month end
      )
    );
  end if;

  insert into public.global_budget_locks (period_key, limit_usd)
  values (v_day_key, 2), (v_month_key, 10)
  on conflict (period_key) do nothing;

  -- デッドロックを避けるため、常に日 → 月の順でロックする
  perform 1 from public.global_budget_locks where period_key = v_day_key for update;
  perform 1 from public.global_budget_locks where period_key = v_month_key for update;

  select spent_usd + p_estimated_cost_usd > limit_usd into v_over_budget
  from public.global_budget_locks where period_key = v_month_key;
  if v_over_budget then
    return jsonb_build_object(
      'ok', false, 'reason', 'monthly_budget', 'next_reset_at', v_next_month
    );
  end if;
  select spent_usd + p_estimated_cost_usd > limit_usd into v_over_budget
  from public.global_budget_locks where period_key = v_day_key;
  if v_over_budget then
    return jsonb_build_object('ok', false, 'reason', 'daily_budget', 'next_reset_at', v_next_day);
  end if;

  insert into public.ai_usage_ledger
    (user_id, attempt_id, date_jst, month_jst, estimated_cost_usd, status, created_at)
  values
    (p_user_id, p_attempt_id, v_today, v_month, p_estimated_cost_usd, 'reserved', p_now)
  returning id into v_id;

  update public.global_budget_locks
  set spent_usd = spent_usd + p_estimated_cost_usd
  where period_key in (v_day_key, v_month_key);

  return jsonb_build_object('ok', true, 'reservation_id', v_id, 'remaining', v_remaining - 1);
end;
$$;

-- 予約を精算する。p_refund は通信・判定エラーで個人枠を返すときに true。
-- 返却しても実費は台帳と全体予算に残る。p_actual_cost_usd が null なら予約額を実費とみなす。
-- 精算済みの予約や存在しない予約には何もせず false を返す。
create function public.settle_ai_judge(
  p_reservation_id uuid,
  p_actual_cost_usd numeric default null,
  p_refund boolean default false
) returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_entry public.ai_usage_ledger;
  v_cost numeric(10, 6);
  v_day_key text;
  v_month_key text;
begin
  if p_actual_cost_usd < 0 then
    raise exception 'actual cost must not be negative';
  end if;

  select * into v_entry from public.ai_usage_ledger where id = p_reservation_id for update;
  if not found or v_entry.status <> 'reserved' then
    return false;
  end if;

  v_cost := coalesce(p_actual_cost_usd, v_entry.estimated_cost_usd);
  -- 精算は予約した日・月の予算に反映する
  v_day_key := 'day:' || to_char(v_entry.date_jst, 'YYYY-MM-DD');
  v_month_key := 'month:' || v_entry.month_jst;

  update public.ai_usage_ledger
  set estimated_cost_usd = v_cost,
      status = case when p_refund then 'released' else 'settled' end
  where id = p_reservation_id;

  -- reserve_ai_judge と同じ日 → 月の順で更新する
  update public.global_budget_locks
  set spent_usd = greatest(spent_usd + v_cost - v_entry.estimated_cost_usd, 0)
  where period_key = v_day_key;
  update public.global_budget_locks
  set spent_usd = greatest(spent_usd + v_cost - v_entry.estimated_cost_usd, 0)
  where period_key = v_month_key;

  return true;
end;
$$;

-- Supabase の既定権限はクライアントにも実行を許すため、取り消してサーバーだけに与える
revoke all on function
  public.reserve_ai_judge(uuid, text, numeric, timestamptz),
  public.settle_ai_judge(uuid, numeric, boolean)
from public, anon, authenticated;
grant execute on function
  public.reserve_ai_judge(uuid, text, numeric, timestamptz),
  public.settle_ai_judge(uuid, numeric, boolean)
to service_role;
