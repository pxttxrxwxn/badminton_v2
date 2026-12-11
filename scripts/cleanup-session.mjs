import { readFileSync, rmSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1)];
    }),
);
const { createClient } = await import("@supabase/supabase-js");
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const sid = readFileSync("test-results/live-session.txt", "utf8").trim();
const { error } = await sb.from("sessions").delete().eq("id", sid);
if (error) throw new Error(error.message);
rmSync("test-results/live-session.txt");
console.log(`deleted ${sid}`);
