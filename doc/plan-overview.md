# ภาพรวม — สร้างระบบจัดคิวแบดมินตันใหม่จาก spec.md

> ที่มา: `D:\badminton/doc/spec.md` เทียบกับโค้ดจริง `index.html / js/*.js / style.css`
> สถานะ spec: blueprint เวอร์ชันใหม่ (busy/pair, ตัดบิล, Supabase) — ไม่ใช่ as-built ของโค้ดปัจจุบัน

## Skill ที่ต้องใช้
- `plan-writing`, `architecture`

## คำตอบ: spec สร้างใหม่ได้ ~70% ต้องเติมอีก 30%

- ใช้ได้เลย: Data model Player/Court (spec §3), กฎ busy/pair + locked/forcedOut/finDone (spec §4), units/tryAdd/clk/assign/auto (spec §4.1–4.3), UI ไทย + mobile-first + dark mode + timer (spec §8)
- ได้ของใหม่ไม่เหมือนของเดิม: กฎ cap/winner → busy/pair, sample() → empty(), fix 3 สนาม → เลือก 1–8, มี billing → ตัดทิ้ง, localStorage เดี่ยว → Supabase + sessionId
- spec ขาดต้องล็อกในแผนนี้: schema Firestore (§7.2) ต้องแปลงเป็น Postgres, RLS/Auth ไม่ระบุ → ล็อกเป็น **เปิดด้วย link**, sessionId ชนกัน → ล็อกวิธี gen, transaction กันกดชน (§7.3) → ล็อกเป็น RPC

## การตัดสินใจที่ล็อกแล้ว (ห้ามเดาเพิ่ม)

| เรื่อง | ค่าที่ล็อก |
|---|---|
| เป้าหมาย | สร้างใหม่หมดจาก spec (greenfield) ไม่ reuse โค้ดเก่า |
| กฎ | busy/pair เท่านั้น ตัด cap/winner + ตัด sets |
| billing | ตัดทิ้ง ไม่มี billing.js / phase='bill' |
| sync | Supabase (Postgres + Realtime) ตั้งใหม่หมด |
| stack | Next.js + TypeScript App Router |
| โฟลเดอร์ใหม่ | ยังไม่สร้าง เขียนแผนรอก่อน |
| doc | เขียนใน `C:\Users\Lenovo\.opencode\plan` (Plan mode ห้ามเขียนที่อื่น) |
| RLS | เปิดด้วย link ใครมี sessionId เข้าได้เลย ไม่ต้อง login |
| deploy | Vercel + Supabase Cloud |
| ภาษา UI | ไทยทั้งหมด ฟอนต์ Sarabun |

## สารบัญ phase

- `phase-0-setup.md` — ตั้งโครง Next.js + Tailwind + types
- `phase-1-core.md` — queue logic ล้วน + unit test (acceptance spec §12)
- `phase-2-ui.md` — หน้า setup/play ภาษาไทย
- `phase-3-supabase.md` — schema Postgres + Realtime + QR + RPC กันชน
- `phase-4-verify.md` — E2E + Lighthouse + เกณฑ์รับงาน

## เกณฑ์รับงานรวม (จาก spec §12 + ที่ล็อกเพิ่ม)

- [ ] Busy: เล่น 1 set ออก 4 เข้า 4
- [ ] Pair Set1: A,B ชนะ C,D → C,D ออก A,B อยู่ต่อ
- [ ] Pair Set2: A,B เจอ E,F → A,B ออก E,F อยู่ต่อ ไม่สนผล
- [ ] เปลี่ยนกฎกลางคัน games/cs/waited/since ไม่รีเซ็ต เซตค้างจบด้วยกฎเดิม
- [ ] คิวเหลือ 2 คน สนามรอ ไม่ crash ปุ่ม disable ถูกต้อง
- [ ] มือถือ 360px กดได้ทุกปุ่ม timer เดินทุกวิ
- [ ] ไม่มี billing หลงเหลือ (grep ไม่เจอ phase='bill'/calc/setc)
- [ ] 2 เครื่องเปิด session เดียวกันเห็นคิวเดียวกัน realtime
