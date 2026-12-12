-- migrate ปิดห้อง: รันครั้งเดียวใน SQL Editor สำหรับ DB ที่มีอยู่แล้ว
-- schema.sql ใหม่มี check + rpc guard แล้ว ไฟล์นี้สำหรับของเก่า

-- กัน status นอก open/closed (ถ้ามีข้อมูลเก่าหลุดจะ fail ให้แก้ก่อน)
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'sessions_status_check') then
    alter table sessions add constraint sessions_status_check check (status in ('open','closed'));
  end if;
end $$;

-- rpc รุ่นกันห้องปิด (copy จาก schema.sql)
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
  select count(*) into v_n from courts
    where session_id = p_session_id and idx <> p_idx and p && p_ids;
  if v_n > 0 then
    return jsonb_build_object('ok', false, 'reason', 'overlap');
  end if;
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
