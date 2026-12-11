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
const sid = `BD-TEST-${Date.now().toString(36).toUpperCase()}`;
const log = [];
const now = new Date().toISOString();

// stage: session + 8 คนรอคิว + สนาม 0 ว่าง
await sb.from("sessions").insert({ id: sid, court_count: 2, rule: "pair", status: "test" });
await sb.from("players").insert(
  [1, 2, 3, 4, 5, 6, 7, 8].map((player_id) => ({
    session_id: sid,
    player_id,
    name: `T${player_id}`,
    st: "w",
    since: now,
  })),
);
await sb.from("courts").insert([
  { session_id: sid, idx: 0, p: [null, null, null, null], rule: "pair" },
  { session_id: sid, idx: 1, p: [null, null, null, null], rule: "pair" },
]);

// 1. assign 4 คนลงสนาม 0 ต้อง ok
const r1 = await sb.rpc("rpc_assign", {
  p_session_id: sid,
  p_idx: 0,
  p_ids: [1, 2, 3, 4],
  p_p: [1, 2, 3, 4],
  p_rule: "pair",
  p_now: now,
});
log.push(`assign-ok:${JSON.stringify(r1.data)}`);

// 2. อีกเครื่อง assign ซ้อน [3,4,5,6] ลงสนาม 1 ต้องโดน overlap
const r2 = await sb.rpc("rpc_assign", {
  p_session_id: sid,
  p_idx: 1,
  p_ids: [3, 4, 5, 6],
  p_p: [3, 4, 5, 6],
  p_rule: "pair",
  p_now: now,
});
log.push(`assign-overlap:${JSON.stringify(r2.data)}`);

// 3. finDone: ตั้ง fin เอง (จำลอง done ฝั่ง client) แล้วให้ [3,4] ออก
await sb.from("courts").update({ fin: true }).eq("session_id", sid).eq("idx", 0);
const r3 = await sb.rpc("rpc_fin_done", {
  p_session_id: sid,
  p_idx: 0,
  p_out: [3, 4],
  p_now: now,
});
log.push(`fin_done:${JSON.stringify(r3.data)}`);
const { data: after } = await sb
  .from("players")
  .select("player_id,st,cs,games")
  .eq("session_id", sid)
  .order("player_id");
log.push(`players:${JSON.stringify(after)}`);
const { data: court } = await sb
  .from("courts")
  .select("idx,p,fin,out,w,t")
  .eq("session_id", sid)
  .order("idx");
log.push(`courts:${JSON.stringify(court)}`);

// cleanup ลบห้องเทสต์ (cascade ลบ players/courts)
await sb.from("sessions").delete().eq("id", sid);
log.push("cleanup:deleted");
console.log(log.join("\n"));
