# Phase 3 — Supabase sync + QR ห้อง (Vercel + Cloud)

## การตัดสินใจที่ล็อก
- Supabase Postgres + Realtime (แปลงจาก schema Firestore spec §7.2)

## Skill ที่ต้องใช้
- `database-design`, `api-patterns`, `deployment-procedures`
- เสนอใหม่: `supabase-realtime-sync` (schema Postgres, RLS open-by-link, RPC กันชน, QR join)
- RLS = เปิดด้วย link (anon อ่าน/เขียนได้เฉพาะ session_id ที่ join)
- Deploy = Vercel + Supabase Cloud, QR link ชี้ `/join/[sessionId]`

## 3.1 สร้าง project (ทำใน dashboard ครั้งเดียว)
1. New project → จด `NEXT_PUBLIC_SUPABASE_URL` + `ANON_KEY` ใส่ `.env.local` + Vercel env
2. SQL สร้าง tables (รันใน SQL editor):
```sql
create table sessions (
  id text primary key,            -- เช่น BD-20261209-X7 (เติม suffix กันชนวันเดียวกัน)
  created_at timestamptz default now(),
  court_count int not null default 3 check (court_count between 1 and 8),
  rule text not null default 'pair' check (rule in ('busy','pair')),
  status text not null default 'open'
);
create table players (
  id uuid primary key default gen_random_uuid(),
  session_id text references sessions(id) on delete cascade,
  player_id int not null,          -- id รันในห้อง ไม่ reuse หลังลบ
  name text not null,
  st text not null check (st in ('w','p')),
  since timestamptz not null default now(),
  games int not null default 0,
  waited bigint not null default 0,
  pair int,
  cs int not null default 0,
  unique(session_id, player_id)
);
create table courts (
  session_id text references sessions(id) on delete cascade,
  idx int not null,
  p int[4] not null default '{NULL,NULL,NULL,NULL}',
  t timestamptz,
  fin boolean not null default false,
  out int[] not null default '{}',
  w int check (w in (0,1)),
  rule text not null default 'pair' check (rule in ('busy','pair')),
  primary key (session_id, idx)
);
```
3. เปิด Realtime: `alter publication supabase_realtime add table players, courts, sessions;`
4. RLS (เปิดด้วย link):
```sql
alter table sessions enable row level security;
alter table players enable row level security;
alter table courts enable row level security;
-- policy: anon อ่าน/เขียนได้ทุกแถว (ถือว่า link = password)
-- เหตุผล: ตรง spec "ไม่ต้องล็อกอินซับซ้อน" ถ้าจะเพิ่ม PIN ค่อยทำ phase ถัดไป
create policy "open by link" on sessions for all to anon using (true) with check (true);
create policy "open by link" on players for all to anon using (true) with check (true);
create policy "open by link" on courts for all to anon using (true) with check (true);
```

## 3.2 lib/supabase.ts + lib/session.ts
- `supabase.ts`: createClient ด้วย env ข้างบน
- `session.ts`: `newSessionId()` = `BD-YYYYMMDD-` + base36 2 ตัว (กันชน 2 ห้องวันเดียวกัน), `createSession(courtCount, rule)`, `joinSession(id)`, subscribe `channel session:{id}` → players/courts/sessions UPDATE → setState + เก็บ localStorage `badm_v4` เป็น cache offline
- เวลา: ใช้ server time (`now()` จาก DB / `created_at`) ไม่ใช้เวลเครื่องลูก (spec §7.3)

## 3.3 กันกดชน (spec §7.3)
- ทำเป็น RPC 2 ตัว `rpc_assign(session_id, idx, ids[])` + `rpc_fin_done(session_id, idx, out[])` ใช้ `SELECT ... FOR UPDATE` ล็อกแถว courts ก่อนเขียน
- กติกา: คนกดก่อนชนะ คนกดทีหลังได้ state ใหม่แล้วกดซ้ำ (UI โชว์ toast "ข้อมูลเปลี่ยนแล้ว ลองอีกครั้ง")
- รอบแรกถ้า RPC ยังไม่เสร็จ อนุญาต optimistic UI + refetch ทันทีหลัง write (ต้องไม่พังถ้า 2 เครื่องกดพร้อมกัน)

## 3.4 QR/link join
- `/join/[sessionId]`: เปิดมา subscribe session นั้นเลย ปุ่ม "เข้าห้อง"
- header play เพิ่มปุ่ม "แชร์ห้อง" → modal QR (`qrcode.react` value = `${origin}/join/${sessionId}`) + ปุ่มคัดลอก link
- sessionId ตัวอย่าง: `BD-20261209-X7`

## เกณฑ์ผ่าน Phase 3
- [ ] 2 browser เปิด session เดียวกัน assign/done/win/finDone แล้วอีกเครื่องเห็นภายใน 2 วิ
- [ ] ตัดเน็ตแล้ว localStorage ยังโชว์คิวเดิม ต่อเน็ตแล้ว sync กลับ
- [ ] กด assign พร้อมกัน 2 เครื่อง ไม่เกิดผี (ไม่มี id ซ้ำ 2 สนาม)
