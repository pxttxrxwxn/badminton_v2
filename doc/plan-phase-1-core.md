# Phase 1 — Core queue logic (pure TS + test)

## Skill ที่ต้องใช้
- `tdd-workflow`, `testing-patterns`, `clean-code`, `nodejs-best-practices`
- เสนอใหม่: `queue-logic` (units/link/assign/auto/done/win/locked/finDone)

## เป้าหมาย
`lib/queue.ts` ทำงานได้โดยไม่มี UI/Supabase ครอบ acceptance spec §12 ทั้ง 6 ข้อ

## ฟังก์ชันที่ต้องมี (ชื่อตรง spec §1/§4 ให้ย้ายง่าย)
```
units(players)            # รวม pair ที่หากันเจอในคิว w เป็น [p,q] ไม่งั้น [p]
link(a,b) / unlink(id) / pick flow (setup จับคู่แตะ 2 คน)
tryAdd(A,B,ids) / clk(A,B,player,id)
filled(c) / need(c)       # need = 4 - filled เติมเฉพาะช่อง null
assign(court, sel, now)   # ล็อก c.rule, waited+=now-since, st='p', cs=0, เติมเฉพาะช่องว่าง, ห้ามสร้างผีถ้าคิว < need
auto(court, players, now) # units เรียง since แล้ว tryAdd ไม่แยกคู่
done(court)               # เต็ม 4 เท่านั้น → fin=true, out=forcedOut
win(court, side)          # busy: out=ทั้ง 4 จำ w เฉยๆ / pair: มี veterans→out=veterans ไม่สนผล, ไม่มี→out=ผู้แพ้
tog(court, id)            # ติ๊กได้เฉพาะ !locked
allOut / noneOut          # noneOut = เฉพาะ forced
forcedOut(court, players) # busy→ทั้ง 4, pair→veterans หรือผู้แพ้เกมแรก
locked(court, player)     # busy→true ทุกคน, pair→veterans เท่านั้น
isVeteran(p) = (p.cs||0) >= 1
finDone(court, players, now) # บังคับเพิ่ม locked เข้า out, ทุกคน games++/cs++, ออก→st=w/since=now/cs=0, อยู่→st=p, เคลียร์ช่องเป็น null, fin=false/out=[]/w=null
addCourt / delCourt       # ลบเฉพาะ filled==0 และเหลือ ≥1 ต้อง confirm ฝั่ง UI
empty(courtCount) / start(players, now)  # start เซ็ต since=now, cs=0 ทุกคน
```

## กฎที่ห้ามทำผิด (spec §4.4–4.5 + §10)
- เปลี่ยนกฎกลางคัน: games/cs/waited/since ห้ามรีเซ็ต เซตค้างจบด้วย c.rule เดิม
- คิว < need: สนามรอ ห้ามสร้างผู้เล่นผี
- ชื่อซ้ำได้ (§6): แยกด้วย id เสมอ ห้ามเช็คซ้ำใน mk/add
- add: trim แล้วข้ามถ้าว่างทั้ง 2 ช่อง, 2 ช่อง = ผูก pair กันทันที
- del: เคลียร์ courts[].p เป็น null + เคลียร์ A/B + แก้ pair อีกฝั่งเป็น null
- c.t = null ตอนไม่เต็ม 4 timer โชว์ --:--

## เทสต์ (Vitest) — ต้องมีทุกข้อ ห้ามข้าม
1. Busy: เต็ม 4 → done → win(0) → finDone → ออก 4 เข้า 4 (out.size==4)
2. Pair Set1: A,B ชนะ C,D (ไม่มี veterans) → out = C,D
3. Pair Set2: A,B(cs=1) เจอ E,F(cs=0) → win ฝั่งไหนก็ตาม out = A,B เสมอ
4. เปลี่ยน busy→pair กลางคัน: games/cs ไม่รีเซ็ต + เซตค้างใช้ rule เดิม
5. คิวเหลือ 2 (need=4): assign ไม่ crash สนามรอ
6. del กลางเกม: p เคลียร์เป็น null เติม manual รอบถัดไปได้
7. add ไม่แยกคู่ + auto เรียงรอนานสุด (spec §11 TODO ข้อสุดท้าย)

## เกณฑ์ผ่าน Phase 1
- [ ] `npx vitest run` เขียว 7 กลุ่มข้างบน
- [ ] ไม่มี import จาก components/supabase ใน lib/queue.ts (pure)
