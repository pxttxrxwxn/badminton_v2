import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function hasEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

let client: SupabaseClient | null = null;

// สร้างตอนเรียกใช้จริงเท่านั้น กัน build พังตอนยังไม่มี keys
export function getSupabase(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  if (!url || !key) throw new Error("ยังไม่ได้ตั้งค่า Supabase (.env.local)");
  client = createClient(url, key);
  return client;
}
