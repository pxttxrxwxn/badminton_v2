-- schema.sql — รันครั้งเดียวใน Supabase Dashboard → SQL Editor → New query → paste ทั้งไฟล์ → Run
-- ถ้ารันซ้ำแล้วเจอ "already a member" ตรง publication ให้ลบบรรทัด alter publication แล้วรันใหม่
-- เสร็จแล้วไป Project Settings → API → copy URL + anon key ใส่ .env.local

create table if not exists sessions (
  id text primary key,
  created_at timestamptz default now(),
  court_count int not null default 1 check (court_count between 1 and 8),
  rule text not null default 'pair' check (rule in ('busy','pair')),
  status text not null default 'open' check (status in ('open','closed'))
);

create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  session_id text references sessions(id) on delete cascade,
  player_id int not null,
  name text not null,
  st text not null check (st in ('w','p')),
  since timestamptz not null default now(),
  games int not null default 0,
  waited bigint not null default 0,
  pair int,
  cs int not null default 0,
  unique(session_id, player_id)
);

create table if not exists courts (
  session_id text references sessions(id) on delete cascade,
  idx int not null,
  p int[4] not null default '{NULL,NULL,NULL,NULL}',
  t timestamptz,
  fin boolean not null default false,
  out int[] not null default '{}',
  w int check (w in (0,1)),
  rule text not null default 'pair' check (rule in ('busy','pair')),
  primary key (session_id, idx),
  check (coalesce(cardinality(p), 0) = 4)
);

alter publication supabase_realtime add table players, courts, sessions;

alter table sessions enable row level security;
alter table players enable row level security;
alter table courts enable row level security;

-- เปิดด้วยลิงก์: ใครมี sessionId เข้าได้เลย ไม่ต้อง login (ตรง spec "ไม่ต้องล็อกอินซับซ้อน")
drop policy if exists "open by link" on sessions;
drop policy if exists "open by link" on players;
drop policy if exists "open by link" on courts;
create policy "open by link" on sessions for all to anon using (true) with check (true);
create policy "open by link" on players for all to anon using (true) with check (true);
create policy "open by link" on courts for all to anon using (true) with check (true);

-- ส่งลงสนามแบบกันชน: ล็อกแถวสนามก่อนเขียน กันกดพร้อมกัน 2 เครื่อง
-- ห้องที่ปิดแล้ว (status closed) เขียนต่อไม่ได้
create or replace function rpc_assign(
  p_session_id text, p_idx int, p_ids int[], p_p int[], p_rule text, p_now timestamptz
) returns jsonb language plpgsql as $$
declare
  v_cur int[];
  v_n int;
  v_status text;
begin
  select status into v_status from sessions where id = p_session_id;
  if v_status = 'closed' then
    return jsonb_build_object('ok', false, 'reason', 'room_closed');
  end if;
  select p into v_cur from courts
    where session_id = p_session_id and idx = p_idx for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'no_court');
  end if;
  select count(*) into v_n from unnest(v_cur) as y(id) where y.id is not null;
  if v_n + coalesce(cardinality(p_ids), 0) <> 4 then
    return jsonb_build_object('ok', false, 'reason', 'no_room');
  end if;
  -- กันซ้อน: id ชุดนี้ต้องไม่อยู่สนามอื่นแล้ว
  select count(*) into v_n from courts
    where session_id = p_session_id and idx <> p_idx and p && p_ids;
  if v_n > 0 then
    return jsonb_build_object('ok', false, 'reason', 'overlap');
  end if;
  -- ต้องเป็นคนรอคิวเท่านั้น (กันผี)
  select count(*) into v_n from players
    where session_id = p_session_id and player_id = any(p_ids) and st <> 'w';
  if v_n > 0 then
    return jsonb_build_object('ok', false, 'reason', 'not_waiting');
  end if;
  update courts set p = p_p, rule = p_rule
    where session_id = p_session_id and idx = p_idx;
  update players set
    st = 'p',
    cs = 0,
    waited = waited + greatest((extract(epoch from (p_now - since)) * 1000)::bigint, 0),
    since = p_now
    where session_id = p_session_id and player_id = any(p_ids);
  return jsonb_build_object('ok', true);
end $$;

-- ยืนยันจบเกมแบบกันชน: ล็อกแถวสนาม คำนวณ locked ฝั่ง server (mirror lib/queue.ts finDone)
create or replace function rpc_fin_done(
  p_session_id text, p_idx int, p_out int[], p_now timestamptz
) returns jsonb language plpgsql as $$
declare
  v_rule text;
  v_p int[];
  v_fin boolean;
  v_leaving int[];
  v_status text;
begin
  select status into v_status from sessions where id = p_session_id;
  if v_status = 'closed' then
    return jsonb_build_object('ok', false, 'reason', 'room_closed');
  end if;
  select rule, p, fin into v_rule, v_p, v_fin from courts
    where session_id = p_session_id and idx = p_idx for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'no_court');
  end if;
  if not v_fin then
    return jsonb_build_object('ok', false, 'reason', 'not_fin');
  end if;
  -- leaving = ที่เลือกออก ∪ locked (busy ทั้งหมด, pair เฉพาะ veterans cs>=1)
  select array_agg(x.id) into v_leaving from unnest(v_p) as x(id)
    where x.id is not null and (
      v_rule = 'busy'
      or x.id = any(p_out)
      or coalesce(
        (select cs from players s where s.session_id = p_session_id and s.player_id = x.id),
        0
      ) >= 1
    );
  update players pl set
    games = pl.games + 1,
    cs = case when pl.player_id = any(v_leaving) then 0 else pl.cs + 1 end,
    st = case when pl.player_id = any(v_leaving) then 'w' else 'p' end,
    since = case when pl.player_id = any(v_leaving) then p_now else pl.since end,
    waited = case when pl.player_id = any(v_leaving) then 0 else pl.waited end
    where pl.session_id = p_session_id and pl.player_id = any(v_p);
  update courts set
    p = (
      select array_agg(
        case when x.id = any(v_leaving) then null else x.id end
        order by x.ord
      )
      from unnest(v_p) with ordinality as x(id, ord)
    ),
    fin = false,
    out = '{}',
    w = null,
    t = null
    where session_id = p_session_id and idx = p_idx;
  return jsonb_build_object('ok', true);
end $$;

grant execute on function rpc_assign(text, int, int[], int[], text, timestamptz) to anon;
grant execute on function rpc_fin_done(text, int, int[], timestamptz) to anon;
