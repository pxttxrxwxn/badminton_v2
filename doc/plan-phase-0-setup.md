# Phase 0 — ตั้งโครง Next.js + TS (รันได้เปล่าๆ)

## Skill ที่ต้องใช้
- `architecture`, `nodejs-best-practices`, `nextjs-react-expert`, `tailwind-patterns`

## เป้าหมาย
มีโครง greenfield รัน `npm run dev` ได้ มี types ตรง spec §3 ครบ ยังไม่มี logic คิว

## คำสั่งตั้งต้น
```bash
npx create-next-app@latest badminton-v2 --typescript --app --eslint --tailwind
cd badminton-v2
npm i @supabase/supabase-js qrcode.react
npm i -D vitest @playwright/test
```

## โครงไฟล์ที่ต้องสร้าง
```
app/layout.tsx            # Sarabun font + theme light/dark + viewport mobile
app/page.tsx              # redirect → /setup
app/setup/page.tsx        # หน้า setup (phase 2 ค่อยเติมจริง)
app/play/page.tsx         # หน้า play (phase 2 ค่อยเติมจริง)
app/join/[sessionId]/page.tsx  # รับ link/QR เข้าห้อง (phase 3 ค่อยเติม)
components/SetupForm.tsx
components/RuleCard.tsx
components/CourtCard.tsx
components/QueueList.tsx
components/NextUp.tsx
lib/types.ts
lib/queue.ts              # phase 1 ค่อยเติม
lib/supabase.ts
lib/session.ts
.env.local                # NEXT_PUBLIC_SUPABASE_URL + ANON_KEY (phase 3)
```

## lib/types.ts (ล็อกตาม spec §3 ตรงตัว ห้ามเบี่ยง)
```ts
export type Rule = 'busy' | 'pair';
export interface Player {
  id: number; name: string;
  st: 'w' | 'p';
  since: string;   // ISO timestamptz (server time แทน Date.now())
  games: number; waited: number; // waited = ms สะสม
  pair: number | null; cs: number;
}
export interface Court {
  p: (number | null)[]; // ยาว 4 เสมอ [A0,A1,B0,B1]
  t: string | null;     // null แทน 0 = สนามไม่เต็ม timer โชว์ --:--
  fin: boolean; out: number[]; w: 0 | 1 | null;
  rule: Rule;           // ล็อกตอน assign
}
export interface Config { rule: Rule; }       // default {rule:'pair'}
export interface AppState {
  phase: 'setup' | 'play'; // ตัด 'bill' ทิ้ง
  players: Player[]; courts: Court[];
  A: number[]; B: number[];
  id: number; cfg: Config; sessionId: string;
}
```

## งาน style (port จาก style.css เดิม)
- tokens: --bg/--card/--ac gradient #8b5cf6→#ec4899, chip สลับ 3 สี, court diagram .ct
- mobile-first 320/400/640 breakpoints เดิม, dark mode prefers-color-scheme
- ปุ่ม min-height 42–44px, input font-size 16px กัน iOS zoom

## เกณฑ์ผ่าน Phase 0
- [ ] `npm run dev` เปิด setup ว่างๆ ได้
- [ ] `lib/types.ts` ตรงสเปกข้างบน ไม่มี billing/mode/sets/court/sp/qty
- [ ] `grep -r "bill\|cap\|winner" app lib components` ต้องไม่เจอ (ยกเว้น comment)
