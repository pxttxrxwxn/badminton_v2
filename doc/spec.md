# spec.md — จัดคิวแบดมินตัน (ออกแบบใหม่ / Blueprint)

> ภาษา: ไทยละเอียด
> เป้าหมาย: ออกแบบเวอร์ชันใหม่ + สเปกกฎหมุนเวียน busy/pair ที่ implement แล้ว
> สถานะ: implement rotation เสร็จ ทดสอบด้วย node harness

## Skill ที่ต้องใช้
- `architecture`, `brainstorming`, `documentation-templates`
- เสนอใหม่: `badminton-spec` (กฎ busy/pair, data model Player/Court)

## 1. ภาพรวม

แอปจัดคิวแบดมินตันสำหรับวันแข่งจริง เปิดด้วย browser ได้ ไม่ต้องล็อกอินซับซ้อน
โฟกัสคือเรียกคิวลงสนามให้ยุติธรรม ไม่ต้องเถียงกันว่าใครรอมาก่อน

เวอร์ชันนี้เปลี่ยนระบบหมุนเวียนเป็น 2 กฎ (แทน cap/winner เดิม):
1. Busy Day: จบเซตออกทั้ง 4 คน เรียก 4 คนใหม่
2. Pair Rotation: เกมแรกผู้แพ้ออก เกมถัดไปคู่ครบ 2 เซตออก คู่ใหม่อยู่ต่อเสมอ ไม่สนผล

ยังค้าง (อยู่ในแผน ไม่ได้ทำรอบนี้): เริ่มว่างเปล่า, ตั้งจำนวนสนามตอนเริ่ม, ตัดบิล, Firebase sync
โค้ดรอบนี้แตะ `state.js cfg/rule`, `queue.js locked/win/done/finDone/del/assign`, `render.js ruleCard/courtCard/ct` เท่านั้น

โค้ดเดิมอ้างอิง:
- `index.html` โหลด `js/state.js → queue.js → billing.js → render.js`
- `js/state.js` มี `S = {phase, players[], courts[], A[], B[], id, cfg}`
- `js/queue.js` มี `units, mk, add, del, start, clk, assign, auto, done, win, tog, finDone, locked`
- `js/render.js` มี `viewSetup, viewPlay, bill, courtCard, modeCard, nextUp`
- `style.css` mobile-first + dark mode
- `localStorage KEY='badm_v4'`

## 2. User Flow ใหม่

```
setup (ใส่ชื่อ + ตั้งสนาม + ตั้งโหมด) → play (เรียกคิววนไป) [ไม่มี bill]
```

### 2.1 setup
- เปิดมาโล่ง `players = []` ไม่มี sample
- ช่องเพิ่มชื่อ 2 ช่องเหมือนเดิม: ช่องเดียวคือเดี่ยว สองช่องคือมาเป็นคู่
- เพิ่มปุ่มตั้งจำนวนสนามตอนเริ่ม เช่น 2-6 สนาม ค่าเริ่มต้น 3
- ตั้งโหมดการเล่น + จำนวนเซตตั้งแต่หน้านี้เลย ไม่ต้องรอเข้า play
- ต้องมีอย่างน้อย 4 คนถึงกดเริ่มได้
- แตะชื่อ 2 คนที่ยังไม่มีคู่เพื่อจับคู่ได้เหมือนเดิม (`pick`)

### 2.2 play
- แสดงสนามทั้งหมด การ์ดละ 1 สนาม
- แสดงคิวรอเรียงตามรอนานสุด คู่มาด้วยกันเรียกด้วยกันเสมอ
- แถบ `nextUp` บอก 4 คู่ถัดไป คู่แรกมีป้าย `ถัดไป` ถ้ามีสนามว่าง
- จัดทีมเอง A/B แล้วกดส่งเข้าสนาม หรือกดอัตโนมัติ
- จบเกม → เลือกทีมชนะ → เลือกคนออก/อยู่ต่อ → ยืนยัน
- เพิ่มคนทีหลังได้โดยไม่รีเซ็ตเกมที่กำลังเล่น

### 2.3 ตัด bill ออก
- ไม่มี `phase='bill'` ไม่มีหน้าสรุปเงิน
- ตัดปุ่ม `สรุปค่าใช้จ่าย` ใน header ออก

## 3. Data Model ใหม่

### 3.1 Player
```js
{
  id: number,        // รันไม่ซ้ำ ไม่ reuse หลังลบ
  name: string,      // ซ้ำได้ แยกด้วย id
  st: 'w' | 'p',     // w = รอคิว, p = กำลังเล่น
  since: number,     // timestamp เริ่มรอ ใช้จัดลำดับ + โชว์เวลารอ
  games: number,     // จำนวนเกมที่เล่นสะสมในวันนั้น
  waited: number,    // เวลารอสะสม ms
  pair: number|null, // id คู่ประจำ หรือ null
  cs: number         // เซตติดกันที่เล่นไม่หยุด นับรวมคนอยู่ต่อด้วย
}
```

### 3.2 Court
```js
{
  p: [id|null x4], // ช่อง 0,1 = ทีม A, ช่อง 2,3 = ทีม B
  t: number,       // timestamp เริ่มเกมนี้ (0 ถ้ายังไม่เต็ม 4 คน)
  fin: boolean,    // true = จบเกมแล้ว รอเลือกผู้ชนะ
  out: number[],   // id ที่เลือกให้ออก
  w: 0|1|null,     // ทีมชนะ 0=A, 1=B
  rule: 'busy'|'pair' // กฎที่ใช้กับเซตนี้ ล็อกตอน assign กันเปลี่ยนกลางเซต
}
```

### 3.3 Config ปัจจุบัน
```js
{
  rule: 'busy' | 'pair' // ค่าเริ่มต้น pair (migrate จาก mode winner/cap เดิม)
}
```
- ตัด `court, sp, qty, sets, mode` ออกจาก cfg แล้ว (billing กับตัวเลือกเซตเอาออก)
- `localStorage KEY='badm_v4'` ยังใช้เหมือนเดิม มี migrate `mode→rule` อัตโนมัติ

### 3.4 AppState
```js
{
  phase: 'setup' | 'play',
  players: Player[],
  courts: Court[],
  A: number[], B: number[],
  id: number,
  cfg: Config,
  sessionId: string // ใหม่: id ห้องสำหรับ sync ข้ามเครื่อง
}
```

## 4. กฎคิวที่ implement แล้ว (busy/pair)

### 4.1 คู่ประจำ
- `units()` รวมคนที่มี `pair` หากันเจอในคิวรอให้เป็นหน่วยเดียว `[p,q]`
- ถ้าคู่อีกคนกำลังเล่นหรือไม่มีในคิว ถือว่าเป็นเดี่ยวชั่วคราว
- `link(a,b)` ผูกคู่ `unlink(id)` แยกคู่ `pick` แตะ 2 คนเพื่อผูกก่อนเริ่ม

### 4.2 เลือกทีม A/B
- `tryAdd(ids)` เติม A ก่อนถ้า `A.length + k <= 2` ไม่งั้นเติม B
- `clk(id)` ถ้ามีคู่และคู่อยู่ในคิวรอ เลือกแพ็กคู่เสมอ กดซ้ำคือเอาออก
- แอดมินแก้รายชื่อที่แนะนำได้ก่อนกด assign ทั้งสองกฎ

### 4.3 ส่งเข้าสนาม
- `need(c) = 4 - filled(c)` เติมเฉพาะช่องว่าง `c.p[i] == null`
- ล็อก `c.rule = rule()` ตอน assign สนามที่เล่นค้างจบด้วยกฎเดิมก่อน
- คนลงสนาม: `waited += now - since`, `st='p'`, `cs=0`
- ถ้าคิวรอ < need: สนามรอ แอดมินโยกคนเอง ห้ามสร้างผู้เล่นเอง

### 4.4 จบเกม / เลือกผู้ชนะ
- `done(ci)` ต้องเต็ม 4 คน ตั้ง `fin=true`, `out=forcedOut(c)` (busy=ทั้ง 4, pair=veterans)
- `win(ci,s)`:
  - busy: `out` = ทั้ง 4 คนเสมอ จำ `w` ไว้เฉยๆ
  - pair: มี veterans → `out` = veterans ไม่สนผล · ไม่มี veterans (เกมแรก) → `out` = ผู้แพ้
- `tog` ติ๊กได้เฉพาะคนไม่โดน `locked` (busy ล็อกหมด, pair ล็อก veterans)
- `allOut` = ทั้งหมด, `noneOut` = เฉพาะ forced

### 4.5 locked / forcedOut
- `isVeteran(id) = (p.cs||0) >= 1`
- `locked(c,id)`: busy → true ทุกคน · pair → veterans เท่านั้น
- `finDone(ci)`: บังคับเพิ่ม locked เข้า out, ทุกคน `games++/cs++`, คนออก `st=w/since=now/cs=0`, คนอยู่ `st=p`
- เปลี่ยนกฎกลางคัน: ตัวเลข `games/cs/waited/since` ห้ามรีเซ็ต มีผลกับเซตถัดไปเท่านั้น

## 5. จำนวนสนาม (ของใหม่)

- ตั้งได้ตอน setup ค่าเริ่มต้น 3 ช่วง 1-8
- เพิ่มทีหลังได้เหมือนเดิม `addCourt`
- ลบได้เฉพาะสนามว่างและต้องเหลืออย่างน้อย 1 สนาม ต้อง confirm
- กระทบไฟล์: `state.js empty()` ต้องรับจำนวนสนาม, `render.js viewSetup` เพิ่ม input, `queue.js addCourt/delCourt` คงเดิม

## 6. ชื่อซ้ำ (ยืนยัน: ซ้ำได้)

- ไม่เช็คซ้ำตอน `mk/add` แยกตัวตนด้วย `id` เสมอ
- แสดงผลใช้ `nm(id)` ระวังสับสนตอนเรียกคิว อนาคตอาจเติม `#id` ต่อท้ายถ้างง

## 7. Sync ข้ามเครื่อง (ของใหม่ใหญ่สุด)

### 7.1 ทางเลือกที่ยืนยัน: Firebase/Supabase
- มี `sessionId` ต่อวันแข่ง เช่น `BD-20261209` แชร์ผ่าน QR/link
- ทุกเครื่องเปิด session เดียวกันเห็นคิวเดียวกัน realtime
- `localStorage badm_v4` เก็บเป็น cache offline เท่านั้น ไม่ใช่ source of truth อีกต่อไป

### 7.2 Schema แนะนำ (Firestore)
- `sessions/{sessionId}`: `{createdAt, courtCount, cfg, status}`
- `sessions/{sessionId}/players/{playerId}`: Player
- `sessions/{sessionId}/courts/{courtIndex}`: Court
- ใช้ transaction ตอน `assign/finDone` กันกดพร้อมกัน 2 เครื่อง

### 7.3 กฎกันชน
- กด `assign/auto/done/win/finDone` พร้อมกัน ให้คนกดก่อนชนะ คนกดทีหลังได้ข้อมูลใหม่แล้วกดซ้ำ
- ตัวจับเวลา `t/since` เก็บเป็น server timestamp ไม่ใช้เวลเครื่องลูก

## 8. UI/UX คงเดิม

- ภาษาไทยทั้งหมด ฟอนต์ Sarabun
- mobile-first 320-640px หลัก, desktop ขยายเป็น grid
- dark mode ตาม `prefers-color-scheme`
- ตัวจับเวลาเดินทุกวินาที `setInterval 1000`
- ปุ่มแตะง่าย `min-height 42-44px`

## 9. ผลกระทบรายไฟล์ (รอบ rotation นี้)

| การเปลี่ยน | ข้อดี | ข้อเสีย | กระทบไฟล์ |
|---|---|---|---|
| `cfg.mode→rule` + migrate อัตโนมัติ | โค้ดกฎเดียวทั้งแอป ไม่ต้องดูแล cap/winner เก่า | ข้อมูลเก่า `badm_v4` โดน migrate ถาวร ย้อนกลับไม่ได้ | `state.js` เท่านั้น `render/queue` อ่านผ่าน `rule()/courtRule()` |
| ล็อก `c.rule` ต่อสนามตอน assign | เปลี่ยนกฎกลางคันไม่พังเซตที่เล่นค้าง | ต้องจำว่าเซตค้างใช้กฎเก่า | `queue.js assign/done/win/finDone`, `render.js courtCard` |
| `win` pair: มี veterans ออกแค่ veterans | ตรงตัวอย่าง Set2 คู่ใหม่อยู่ต่อแม้แพ้ | ถ้าแอดมินโยกมั่ว (veterans 1 + ใหม่ 3) ผลอาจงง | `queue.js win/forcedOut/locked/tog` |
| `del` เคลียร์ช่องสนามด้วย | ลบกลางเกมไม่ทิ้ง id ผีในสนาม | ช่องว่างต้องเติม manual รอบถัดไป | `queue.js del` |
| ตัดตัวเลือกจำนวนเซตออก | กฎ fix ตายตัว busy=1 pair=2 ไม่ต้องเถียง | เอาฟีเจอร์ตั้งเซตออกไปเลย | `render.js ruleCard` แทน `modeCard` เดิม |
| ยังไม่ทำ: เริ่ม empty / ตั้งสนามตอนเริ่ม / ตัดบิล / Firebase | ไม่ขยาย scope รอบนี้ | spec ข้อ 2.1/5/7 ยังเป็นแผน ไม่ใช่ของจริง | เก็บไว้รอบหน้า |

## 10. Edge Cases ต้องรองรับ

- สนามไม่เต็มแล้วกดส่ง: ปุ่ม disable ถ้า `sel < need`
- ลบผู้เล่นกลางเกม: `del` เคลียร์ `courts[].p` เป็น null แล้ว (ทำแล้วรอบนี้)
- ลบสนามที่มีคนค้าง: ห้ามลบ `filled>0`
- คนไม่พอ 4: สนามรอ แอดมินโยกเอง ห้ามสร้างผี
- ชื่อว่าง/ช่องว่าง: `add` ตัด trim แล้วข้ามถ้าว่างทั้งสองช่อง
- `c.t=0` ตอนสนามไม่เต็ม: timer ต้องโชว์ `--:--`
- เปลี่ยน busy→pair กลางคัน: เซตค้างจบด้วยกฎเดิม ตัวเลขสะสมไม่รีเซ็ต

## 11. TODO หลังรอบนี้

- [ ] เริ่ม empty (แก้ `let S=sample()` เป็น `empty()` เก็บ sample ไว้ปุ่มทดลอง)
- [ ] ตั้งจำนวนสนามตอน setup
- [ ] ตัด `billing.js` + ปุ่มบิลใน `render.js` (spec เดิมสั่งตัด แต่โค้ดยังอยู่)
- [ ] Firebase/Supabase sync + QR ห้อง
- [ ] test `assign` ไม่แยกคู่, `auto` เรียงรอนานสุด

## 12. Acceptance Criteria (รอบ rotation)

- [ ] Busy: เล่น 1 Set ออก 4 เข้า 4
- [ ] Pair Set1: A,B ชนะ C,D → C,D ออก A,B อยู่ต่อ
- [ ] Pair Set2: A,B เจอ E,F → จบแล้ว A,B ออก E,F อยู่ต่อ ไม่ว่าฝ่ายไหนชนะ
- [ ] เปลี่ยนกฎกลางคัน ตัวเลข `games/cs` ไม่รีเซ็ต
- [ ] คิวเหลือ 2 คน: สนามรอ ไม่ crash
- [ ] มือถือ 360px กดได้ทุกปุ่ม
