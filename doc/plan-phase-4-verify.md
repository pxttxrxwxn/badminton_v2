# Phase 4 — ตรวจสอบ + เกณฑ์รับงาน

## Skill ที่ต้องใช้
- `webapp-testing`, `testing-patterns`, `performance-profiling`, `lint-and-validate`, `deployment-procedures`

## 4.1 Unit (ต้องเขียวก่อน merge)
```bash
npx vitest run
```
- 7 กลุ่มจาก phase-1-core.md ต้องผ่านทั้งหมด

## 4.2 E2E (Playwright)
```bash
npx playwright test
```
- setup: ใส่ 4 ชื่อ → ตั้ง 1 สนาม → เลือก pair → เริ่มได้
- play busy: auto → เต็ม 4 → done → win → finDone → ออก 4
- play pair set1/set2 ตาม acceptance
- เปลี่ยนกฎกลางคันแล้วเซตค้างใช้กฎเดิม
- คิวเหลือ 2: ปุ่ม assign/auto disable ไม่ crash
- แชร์ห้อง: เปิด 2 context session เดียวกันเห็นตรงกัน

## 4.3 มือถือ + ประสิทธิภาพ
- DevTools 360px: กดได้ทุกปุ่ม ไม่มี horizontal scroll
- Lighthouse mobile: Performance/Best Practices ≥85
- timer ไม่ drift (setInterval 1000 + data-t)

## 4.4 เช็กลบของเก่าเกลี้ยง
```bash
grep -ri "bill\|calc()\|setc\|phase='bill'\|cap\|winner\|lim()\|sample()" app lib components || echo OK
```
- ต้องเจอเฉพาะใน comment/docs เท่านั้น

## 4.5 Deploy
- Vercel: import repo → ใส่ env Supabase → deploy → เปิด QR จากมือถือจริง 2 เครื่องเทสต์
- เก็บ URL + sessionId ตัวอย่างไว้ใน README

## Definition of Done
- [ ] ครบ acceptance overview.md 9 ข้อ
- [ ] `npm run build` ผ่านไม่มี type error
- [ ] README มีวิธีสร้าง Supabase + วิธีแชร์ห้อง + วิธีรัน test
