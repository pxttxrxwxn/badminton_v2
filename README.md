# จัดคิวแบดมินตัน

แอปจัดคิวแบดมินตันสำหรับวันแข่งจริง ภาษาไทยทั้งหมด ไม่ต้องล็อกอิน
กฎ 2 แบบ: `busy` (จบเซตออกทั้ง 4) และ `pair` (เกมแรกแพ้ออก ถัดไปคู่ครบ 2 เซตออก)

## รันในเครื่อง

```bash
npm install
npm run dev     # เปิด http://localhost:3000
```

## Supabase (ข้ามเครื่อง realtime)

1. copy `.env.example` เป็น `.env.local` ใส่ค่าจริงจาก Supabase Dashboard → Project Settings → API
   (`NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` ใช้ anon key เท่านั้น)
2. Dashboard → SQL Editor → รันไฟล์ `supabase/schema.sql`
3. กดเริ่มเกมแล้วกดปุ่ม `แชร์ห้อง` สแกน QR หรือส่งลิงก์ `/join/[sessionId]` ให้อีกเครื่อง

## เทสต์

```bash
npx vitest run     # unit: queue logic 7 กลุ่ม
npx playwright test  # e2e: setup/busy/pair/rules/share (รัน dev server ให้เอง)
npx playwright test --config playwright.live.config.ts  # e2e cloud จริง (ต้องมี keys ใน .env.local)
npm run build      # type check + production build
```

## ตรวจ cloud จริง (มี keys แล้ว)

```bash
node scripts/verify-cloud.mjs      # ตาราง + RPC อยู่ครบไหม
node scripts/verify-race.mjs       # กันชน assign/finDone (สร้างแล้วลบห้อง BD-TEST-*)
node scripts/cleanup-session.mjs   # ลบห้องเทสต์ที่ live e2e สร้างไว้
```

## Deploy (Vercel)

1. Import repo ใน Vercel
2. ใส่ env 2 ตัวเดียวกับ `.env.local`
3. Deploy แล้วเปิด QR จากมือถือจริง 2 เครื่องเทสต์ห้องเดียวกัน
