import { getSupabase } from "./supabase";
import type { RemoteSnap } from "./store";
import type { AppState } from "./types";

interface DbPlayer {
  session_id: string;
  player_id: number;
  name: string;
  st: string;
  since: string;
  games: number;
  waited: number;
  pair: number | null;
  cs: number;
}

interface DbCourt {
  session_id: string;
  idx: number;
  p: (number | null)[];
  t: string | null;
  fin: boolean;
  out: number[];
  w: number | null;
  rule: string;
}

// ลิงก์ห้องที่ปิดแล้วเข้าไม่ได้: fetch/subscribe โยน error นี้ (แยกจาก null = ไม่พบห้อง)
export const ROOM_CLOSED = "ROOM_CLOSED";

function validRule(r: unknown): r is "busy" | "pair" {
  return r === "busy" || r === "pair";
}

export function isRoomClosedError(e: unknown): boolean {
  return e instanceof Error && e.message === ROOM_CLOSED;
}

// ดึง snapshot ทั้งห้อง (ไม่มีแถว sessions = ห้องไม่มีอยู่จริง, status closed = โยน ROOM_CLOSED)
export async function fetchSnapshot(sessionId: string): Promise<RemoteSnap | null> {
  const sb = getSupabase();
  const { data: sess, error: e0 } = await sb
    .from("sessions")
    .select("id,rule,status")
    .eq("id", sessionId)
    .maybeSingle();
  if (e0) throw e0;
  if (!sess) return null;
  if ((sess as { status?: unknown }).status === "closed") throw new Error(ROOM_CLOSED);
  const sessRule = (sess as { rule: unknown }).rule;
  const { data: prows, error: e1 } = await sb
    .from("players")
    .select("player_id,name,st,since,games,waited,pair,cs")
    .eq("session_id", sessionId)
    .order("player_id");
  if (e1) throw e1;
  const { data: crows, error: e2 } = await sb
    .from("courts")
    .select("idx,p,t,fin,out,w,rule")
    .eq("session_id", sessionId)
    .order("idx");
  if (e2) throw e2;
  return {
    players: (prows ?? []).map((r) => ({
      id: r.player_id as number,
      name: r.name as string,
      st: r.st === "p" ? ("p" as const) : ("w" as const),
      since: r.since as string,
      games: Number(r.games) || 0,
      waited: Number(r.waited) || 0,
      pair: typeof r.pair === "number" ? r.pair : null,
      cs: Number(r.cs) || 0,
    })),
    courts: (crows ?? []).map((r) => ({
      p: [0, 1, 2, 3].map((i) =>
        Array.isArray(r.p) && typeof r.p[i] === "number" ? (r.p[i] as number) : null,
      ),
      t: typeof r.t === "string" ? (r.t as string) : null,
      fin: r.fin === true,
      out: Array.isArray(r.out)
        ? (r.out as unknown[]).filter((x): x is number => typeof x === "number")
        : [],
      w: r.w === 0 || r.w === 1 ? r.w : null,
      rule: validRule(r.rule) ? r.rule : "pair",
    })),
    cfg: { rule: validRule(sessRule) ? sessRule : "pair" },
    sessionId,
  };
}

// อัปโหลด snapshot ทั้งก้อน (upsert + ลบแถวที่ local ไม่มีแล้ว, ไม่แตะ status กัน reopen ห้องที่ปิด)
export async function pushSnapshot(sessionId: string, s: AppState): Promise<void> {
  const sb = getSupabase();
  const { data: sess, error: eCheck } = await sb
    .from("sessions")
    .select("status")
    .eq("id", sessionId)
    .maybeSingle();
  if (eCheck) throw eCheck;
  if (sess && (sess as { status?: unknown }).status === "closed") throw new Error(ROOM_CLOSED);
  const { error: e0 } = await sb.from("sessions").upsert(
    { id: sessionId, court_count: s.courts.length, rule: s.cfg.rule },
    { onConflict: "id" },
  );
  if (e0) throw e0;
  const { error: e1 } = await sb
    .from("courts")
    .upsert(
      s.courts.map((c, idx) => ({
        session_id: sessionId,
        idx,
        p: c.p,
        t: c.t,
        fin: c.fin,
        out: c.out,
        w: c.w,
        rule: c.rule,
      })),
      { onConflict: "session_id,idx" },
    );
  if (e1) throw e1;
  const ids = s.players.map((p) => p.id);
  const { error: e2 } = await sb
    .from("players")
    .upsert(
      s.players.map((p) => ({
        session_id: sessionId,
        player_id: p.id,
        name: p.name,
        st: p.st,
        since: p.since,
        games: p.games,
        waited: p.waited,
        pair: p.pair,
        cs: p.cs,
      })),
      { onConflict: "session_id,player_id" },
    );
  if (e2) throw e2;
  if (ids.length > 0) {
    const { error } = await sb
      .from("players")
      .delete()
      .eq("session_id", sessionId)
      .not("player_id", "in", `(${ids.join(",")})`);
    if (error) throw error;
  } else {
    const { error } = await sb.from("players").delete().eq("session_id", sessionId);
    if (error) throw error;
  }
  const { error: e3 } = await sb
    .from("courts")
    .delete()
    .eq("session_id", sessionId)
    .gte("idx", s.courts.length);
  if (e3) throw e3;
}

// ปิดห้อง: ลิงก์เก่าเข้าไม่ได้อีก (fetch/subscribe เจอ ROOM_CLOSED)
export async function closeRoom(sessionId: string): Promise<void> {
  const sb = getSupabase();
  const { error } = await sb.from("sessions").update({ status: "closed" }).eq("id", sessionId);
  if (error) throw error;
}

export interface RpcResult {
  ok: boolean;
  reason?: string;
}

// ส่งลงสนามแบบกันชน: ล็อกแถวสนาม เช็กว่าไม่ซ้อนกับสนามอื่น
export async function rpcAssign(
  sessionId: string,
  idx: number,
  ids: number[],
  p: (number | null)[],
  rule: string,
  now: string,
): Promise<RpcResult> {
  const sb = getSupabase();
  const { data, error } = await sb.rpc("rpc_assign", {
    p_session_id: sessionId,
    p_idx: idx,
    p_ids: ids,
    p_p: p,
    p_rule: rule,
    p_now: now,
  });
  if (error) throw error;
  return data as RpcResult;
}

// ยืนยันจบเกมแบบกันชน: ล็อกแถวสนาม คำนวณ locked ฝั่ง server
export async function rpcFinDone(
  sessionId: string,
  idx: number,
  out: number[],
  now: string,
): Promise<RpcResult> {
  const sb = getSupabase();
  const { data, error } = await sb.rpc("rpc_fin_done", {
    p_session_id: sessionId,
    p_idx: idx,
    p_out: out,
    p_now: now,
  });
  if (error) throw error;
  return data as RpcResult;
}

// subscribe 3 ตารางของห้อง มีอะไรเปลี่ยนดึง snapshot ใหม่ (reconnect แล้วดึงซ้ำให้เอง)
export function subscribeSession(
  sessionId: string,
  onSnap: (snap: RemoteSnap) => void,
  onClosed?: () => void,
): () => void {
  const sb = getSupabase();
  let alive = true;
  const refetch = async () => {
    try {
      const s = await fetchSnapshot(sessionId);
      if (s && alive) onSnap(s);
    } catch (e) {
      if (isRoomClosedError(e)) {
        if (alive) onClosed?.();
        return;
      }
      // เงียบไว้ รอบหน้า realtime ดันมาใหม่
    }
  };
  const filter = `session_id=eq.${sessionId}`;
  const ch = sb
    .channel(`room:${sessionId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "players", filter }, refetch)
    .on("postgres_changes", { event: "*", schema: "public", table: "courts", filter }, refetch)
    .on("postgres_changes", { event: "*", schema: "public", table: "sessions", filter: `id=eq.${sessionId}` }, refetch)
    .subscribe((status) => {
      if (status === "SUBSCRIBED") void refetch();
    });
  return () => {
    alive = false;
    void sb.removeChannel(ch);
  };
}
