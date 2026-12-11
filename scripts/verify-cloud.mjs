import { readFileSync } from "node:fs";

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
const out = [];
for (const t of ["sessions", "players", "courts"]) {
  const { error } = await sb.from(t).select("count", { count: "exact", head: true });
  out.push(`${t}:${error ? "ERR " + error.message : "ok"}`);
}
const now = new Date().toISOString();
const r1 = await sb.rpc("rpc_assign", {
  p_session_id: "BD-00000000-XX",
  p_idx: 0,
  p_ids: [],
  p_p: [null, null, null, null],
  p_rule: "pair",
  p_now: now,
});
out.push(`rpc_assign:${r1.error ? "ERR " + r1.error.message : JSON.stringify(r1.data)}`);
const r2 = await sb.rpc("rpc_fin_done", {
  p_session_id: "BD-00000000-XX",
  p_idx: 0,
  p_out: [],
  p_now: now,
});
out.push(`rpc_fin_done:${r2.error ? "ERR " + r2.error.message : JSON.stringify(r2.data)}`);
console.log(out.join("\n"));
