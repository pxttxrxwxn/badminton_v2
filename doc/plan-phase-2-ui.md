# Phase 2 — Setup + Play UI (ไทยล้วน)

## Skill ที่ต้องใช้
- `nextjs-react-expert`, `tailwind-patterns`, `frontend-design`, `mobile-design`, `i18n-localization`

## เป้าหมาย
ผู้ใช้เปิด browser เล่นได้จริงโดยยังไม่ต้องมี Supabase (ใช้ state ใน memory + localStorage cache key `badm_v4`)

## 2.1 Setup (`app/setup/page.tsx` + SetupForm)
- เปิดมาโล่ง players=[] ไม่มี sample (spec §2.1)
- addBar 2 ช่อง: ช่องเดียว=เดี่ยว 2 ช่อง=คู่ Enter เพื่อเพิ่ม
- input จำนวนสนาม 1–8 default 3 (spec §5)
- RuleCard เลือก busy/pair ตั้งแต่หน้านี้ (แทน modeCard เดิม):
  - busy: "จบเซตออกทั้ง 4 เรียก 4 ใหม่" fix 1 set
  - pair: "เกมแรกแพ้­ออก ถัดไปคู่ครบ 2 set ออก อยู่ต่อเสมอไม่สนผล" fix 2 set
  - ตัด select จำนวน sets ทิ้ง
- chips รายชื่อ: คู่โชว์ `A & B` ปุ่มลบ (ลบแพ็กคู่), แตะ 2 คนไม่มีคู่ = pick จับคู่ (ไฮไลต์ .on)
- ปุ่มเริ่ม disabled ถ้า <4 คน hint "ต้องมีอย่างน้อย 4 คน"

## 2.2 Play (`app/play/page.tsx` + CourtCard/QueueList/NextUp/RuleCard)
- header: stats กำลังเล่น/รอคิว/ทั้งหมด/โหมด + ปุ่ม [แก้ไขรายชื่อ] [ล้างทั้งหมด] — ห้ามมีปุ่มสรุปค่าใช้จ่าย
- RuleCard แสดงซ้ำบน play เปลี่ยนได้กลางคัน (มีผลเซตถัดไปเท่านั้น)
- NextUp: 4 คู่ถัดไปเรียง since คู่แรกป้าย `ถัดไป` ถ้ามีสนามว่าง คู่มาด้วยกันเรียกด้วยกันเสมอ
- CourtCard 3 สถานะ:
  - ว่าง/ค้าง (k<4): ป้ายมีคนค้าง k/4, ปุ่ม assign (disable ถ้า sel<need) + auto (disable ถ้า waiting<need) + ลบสนาม (disable ถ้าเหลือ 1)
  - กำลังเล่น (k==4): timer `data-t` เดินทุกวิ, โชว์เซตที่ m, ปุ่มจบเกม
  - fin: ปุ่มทีม A/B ชนะ, picks ติ๊กออก/อยู่ (locked กดไม่ได้ + ป้าย `ครบ N set → ออกทันที`), ปุ่มเลือกออกทั้งหมด/อยู่ต่อทั้งหมด, ปุ่มยืนยัน `ออก X เล่นต่อ 4-X`
- QueueList: card เรียงรอนานสุด แตะ = clk (แพ็กคู่), ป้าย `ถัดไป` + เวลารอ w1 + games, ปุ่มแยกคู่, เพิ่มคนทีหลังได้โดยไม่รีเซ็ตเกม (addBar ซ้ำด้านบนคิว)
- ทรายจัดทีมเอง A/B (2/2) + ปุ่มผูกคู่ประจำถ้า A เต็ม 2 แต่ไม่ใช่คู่กัน

## 2.3 งานที่ต้องลบจากของเดิม (checklist กันลืม)
- [ ] ลบ billing.js/table/calc/setc/copyb/bill + phase='bill'
- [ ] ลบ modeCard/setMode/setSets/lim/mode/court/sp/qty
- [ ] ลบ sample() (เก็บไว้แค่ storybook/test ถ้าจะดูจอตัวอย่าง)
- [ ] courts เริ่มต้นต้องเป็น p:[null,null,null,null] ยาว 4 ไม่ใช่ []

## เกณฑ์ผ่าน Phase 2
- [ ] มือถือ 360px กดได้ทุกปุ่ม, 640px/1100px grid ไม่แตก
- [ ] timer เดินทุกวิ, c.t=null โชว์ --:--
- [ ] ไม่มีคำว่า bill/cap/winner ใน UI
