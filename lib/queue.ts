import {
  DEFAULT_COURT_COUNT,
  MAX_COURTS,
  MIN_COURTS,
  type Court,
  type Player,
  type Rule,
} from "./types";

export function isVeteran(p: Player): boolean {
  return (p.cs || 0) >= 1;
}

// เวลารอสะสมทั้งหมด: waited เดิม + ช่วงปัจจุบันตั้งแต่ since
export function totalWait(p: Player, nowMs: number): number {
  return (p.waited || 0) + Math.max(0, nowMs - Date.parse(p.since));
}

export function filled(court: Court): number {
  return court.p.filter((id) => id !== null).length;
}

export function need(court: Court): number {
  return 4 - filled(court);
}

function onCourtIds(court: Court): number[] {
  return court.p.filter((id): id is number => id !== null);
}

// คู่ที่หากันเจอในคิวรอรวมเป็นหน่วยเดียว ไม่แยกคู่
export function units(players: Player[]): number[][] {
  const waiting = players.filter((p) => p.st === "w");
  const byId = new Map(waiting.map((p) => [p.id, p]));
  const seen = new Set<number>();
  const groups: number[][] = [];
  for (const p of waiting) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    const mate = p.pair !== null ? byId.get(p.pair) : undefined;
    if (mate && !seen.has(mate.id)) {
      seen.add(mate.id);
      groups.push([p.id, mate.id]);
    } else {
      groups.push([p.id]);
    }
  }
  return groups;
}

export function link(players: Player[], a: number, b: number): Player[] {
  if (a === b) return players;
  return players.map((p) =>
    p.id === a ? { ...p, pair: b } : p.id === b ? { ...p, pair: a } : p,
  );
}

export function unlink(players: Player[], id: number): Player[] {
  const me = players.find((p) => p.id === id);
  if (!me || me.pair === null) return players;
  const other = me.pair;
  return players.map((p) =>
    p.id === id || p.id === other ? { ...p, pair: null } : p,
  );
}

export function tryAdd(
  A: number[],
  B: number[],
  ids: number[],
): { A: number[]; B: number[] } {
  if (A.length + ids.length <= 2) return { A: [...A, ...ids], B };
  if (B.length + ids.length <= 2) return { A, B: [...B, ...ids] };
  return { A, B };
}

// แตะเลือกจากคิว: มีคู่และคู่อยู่ในคิวรอ เลือกแพ็กคู่เสมอ กดซ้ำคือเอาออก
export function clk(
  A: number[],
  B: number[],
  players: Player[],
  id: number,
): { A: number[]; B: number[] } {
  if (A.includes(id)) return { A: A.filter((x) => x !== id), B };
  if (B.includes(id)) return { A, B: B.filter((x) => x !== id) };
  const me = players.find((p) => p.id === id);
  let ids = [id];
  const mate =
    me && me.pair !== null
      ? players.find((p) => p.id === me.pair && p.st === "w")
      : undefined;
  if (mate && !A.includes(mate.id) && !B.includes(mate.id)) ids = [id, mate.id];
  return tryAdd(A, B, ids);
}

// เติมเฉพาะช่องว่าง ล็อก c.rule ห้ามสร้างผีถ้าคิวไม่พอ
export function assign(
  court: Court,
  players: Player[],
  sel: number[],
  rule: Rule,
  now: string,
): { court: Court; players: Player[] } {
  const n = need(court);
  if (n === 0) return { court, players };
  const byId = new Map(players.map((p) => [p.id, p]));
  const ids = sel.filter((id) => byId.get(id)?.st === "w").slice(0, n);
  if (ids.length < n) return { court, players };
  const nowMs = Date.parse(now);
  const slots: (number | null)[] = [...court.p];
  let k = 0;
  for (let i = 0; i < slots.length && k < ids.length; i++) {
    if (slots[i] === null) slots[i] = ids[k++];
  }
  const picked = new Set(ids);
  const nextPlayers = players.map((p) =>
    picked.has(p.id)
      ? {
          ...p,
          st: "p" as const,
          waited: p.waited + Math.max(0, nowMs - Date.parse(p.since)),
          since: now,
          cs: 0,
        }
      : p,
  );
  return {
    court: { ...court, p: slots, rule },
    players: nextPlayers,
  };
}

// เริ่มจับเวลาหลังลงสนามครบ 4 แล้วเท่านั้น กดก่อนเริ่มลากสลับตำแหน่งได้
export function startCourt(
  court: Court,
  players: Player[],
  now: string,
): { court: Court; players: Player[] } {
  if (court.fin) return { court, players };
  if (filled(court) !== 4 || court.t !== null) return { court, players };
  return { court: { ...court, t: now }, players };
}

// units เรียงรอนานสุดก่อน ไม่แยกคู่ หน่วยไหนไม่พอที่ข้ามไปก่อน
export function auto(
  court: Court,
  players: Player[],
  rule: Rule,
  now: string,
): { court: Court; players: Player[] } {
  const n = need(court);
  if (n === 0) return { court, players };
  const sinceOf = new Map(players.map((p) => [p.id, Date.parse(p.since) - (p.waited || 0)]));
  const ordered = units(players).sort(
    (a, b) =>
      Math.min(...a.map((id) => sinceOf.get(id) ?? Infinity)) -
      Math.min(...b.map((id) => sinceOf.get(id) ?? Infinity)),
  );
  const sel: number[] = [];
  for (const g of ordered) {
    if (sel.length + g.length <= n) sel.push(...g);
    if (sel.length === n) break;
  }
  return assign(court, players, sel, rule, now);
}

export function forcedOut(court: Court, players: Player[]): number[] {
  const ids = onCourtIds(court);
  if (court.rule === "busy") return ids;
  const byId = new Map(players.map((p) => [p.id, p]));
  return ids.filter((id) => {
    const p = byId.get(id);
    return p ? isVeteran(p) : false;
  });
}

export function locked(court: Court, player: Player): boolean {
  if (court.rule === "busy") return true;
  return isVeteran(player);
}

// เต็ม 4 และเริ่มจับเวลาแล้วเท่านั้นถึงจบเกมได้
export function done(
  court: Court,
  players: Player[],
): { court: Court; players: Player[] } {
  if (filled(court) !== 4 || court.t === null) return { court, players };
  return { court: { ...court, fin: true, out: forcedOut(court, players) }, players };
}

export function win(
  court: Court,
  players: Player[],
  side: 0 | 1,
): { court: Court; players: Player[] } {
  if (!court.fin) return { court, players };
  const ids = onCourtIds(court);
  if (court.rule === "busy") {
    return { court: { ...court, w: side, out: ids }, players };
  }
  const vets = forcedOut(court, players);
  if (vets.length > 0) return { court: { ...court, w: side, out: vets }, players };
  const losers = side === 0 ? ids.slice(2, 4) : ids.slice(0, 2);
  return { court: { ...court, w: side, out: losers }, players };
}

// ติ๊กได้เฉพาะคนไม่โดน locked
export function tog(
  court: Court,
  players: Player[],
  id: number,
): { court: Court; players: Player[] } {
  if (!onCourtIds(court).includes(id)) return { court, players };
  const p = players.find((x) => x.id === id);
  if (p && locked(court, p)) return { court, players };
  const out = court.out.includes(id)
    ? court.out.filter((x) => x !== id)
    : [...court.out, id];
  return { court: { ...court, out }, players };
}

export function allOut(
  court: Court,
  players: Player[],
): { court: Court; players: Player[] } {
  return { court: { ...court, out: onCourtIds(court) }, players };
}

// อยู่ต่อทั้งหมด = เหลือเฉพาะ forced (locked บังคับออกอยู่ดี)
export function noneOut(
  court: Court,
  players: Player[],
): { court: Court; players: Player[] } {
  return { court: { ...court, out: forcedOut(court, players) }, players };
}

export function finDone(
  court: Court,
  players: Player[],
  now: string,
): { court: Court; players: Player[] } {
  if (!court.fin) return { court, players };
  const ids = onCourtIds(court);
  const byId = new Map(players.map((p) => [p.id, p]));
  // บังคับเพิ่ม locked เข้า out กันติ๊กหนี
  const leaving = new Set(court.out);
  for (const id of ids) {
    const p = byId.get(id);
    if (p && locked(court, p)) leaving.add(id);
  }
  const nextPlayers = players.map((p) => {
    if (!ids.includes(p.id)) return p;
    const out = leaving.has(p.id);
    return {
      ...p,
      games: p.games + 1,
      cs: out ? 0 : p.cs + 1,
      st: out ? ("w" as const) : ("p" as const),
      since: out ? now : p.since,
      waited: out ? 0 : p.waited,
    };
  });
  const slots: (number | null)[] = court.p.map((id) =>
    id !== null && leaving.has(id) ? null : id,
  );
  return {
    court: {
      ...court,
      p: slots,
      fin: false,
      out: [],
      w: null,
      t: null,
    },
    players: nextPlayers,
  };
}

// เอาคนออกจากสนามก่อนเริ่มเกมเท่านั้น (t === null && !fin)
// เวลารอนับต่อ: สะสมช่วงบนสนามเข้า waited แล้วตั้ง since = now ไม่รีเซ็ตเป็น 00
export function unassignSlot(
  court: Court,
  players: Player[],
  id: number,
  now: string,
): { court: Court; players: Player[] } {
  if (court.fin || court.t !== null) return { court, players };
  if (!court.p.includes(id)) return { court, players };
  const nowMs = Date.parse(now);
  return {
    court: { ...court, p: court.p.map((x) => (x === id ? null : x)) },
    players: players.map((p) =>
      p.id === id
        ? {
            ...p,
            st: "w" as const,
            waited: p.waited + Math.max(0, nowMs - Date.parse(p.since)),
            since: now,
          }
        : p,
    ),
  };
}

// สลับตำแหน่งยืนในสนามเท่านั้น ไม่แตะ cs/games/pair
// สลับได้จนกว่าจะกดเริ่มจับเวลา เริ่มแล้วล็อก
export function swapSlots(court: Court, from: number, to: number): Court {
  if (from === to) return court;
  if (from < 0 || from > 3 || to < 0 || to > 3) return court;
  if (court.fin || court.t !== null) return court;
  const p: (number | null)[] = [...court.p];
  [p[from], p[to]] = [p[to], p[from]];
  return { ...court, p };
}

// สลับถาดเลือก A/B ข้ามทีมหรือในทีมเดียวกันก็ได้ ไม่แตะ player
export function swapTray(
  A: number[],
  B: number[],
  fromTeam: "A" | "B",
  fromIdx: number,
  toTeam: "A" | "B",
  toIdx: number,
): { A: number[]; B: number[] } {
  const a = [...A];
  const b = [...B];
  const src = fromTeam === "A" ? a : b;
  const dst = toTeam === "A" ? a : b;
  if (fromTeam === toTeam && fromIdx === toIdx) return { A, B };
  if (!src[fromIdx] || !dst[toIdx]) return { A, B };
  [src[fromIdx], dst[toIdx]] = [dst[toIdx], src[fromIdx]];
  return { A: a, B: b };
}

export function emptyCourt(rule: Rule): Court {
  return { p: [null, null, null, null], t: null, fin: false, out: [], w: null, rule };
}

export function empty(courtCount: number = DEFAULT_COURT_COUNT): Court[] {
  const n = Math.min(MAX_COURTS, Math.max(MIN_COURTS, courtCount));
  return Array.from({ length: n }, () => emptyCourt("pair"));
}

export function addCourt(courts: Court[], rule: Rule = "pair"): Court[] {
  if (courts.length >= MAX_COURTS) return courts;
  return [...courts, emptyCourt(rule)];
}

// ลบเฉพาะสนามว่างและต้องเหลืออย่างน้อย 1 (confirm ฝั่ง UI)
export function delCourt(courts: Court[], idx: number): Court[] {
  if (courts.length <= 1) return courts;
  const target = courts[idx];
  if (!target || filled(target) > 0) return courts;
  return courts.filter((_, i) => i !== idx);
}

export function start(players: Player[], now: string): Player[] {
  return players.map((p) => ({ ...p, since: now, cs: 0 }));
}

// ลบผู้เล่นกลางเกม: เคลียร์ช่องสนาม A/B และ pair อีกฝั่ง
export function delPlayer(
  players: Player[],
  courts: Court[],
  A: number[],
  B: number[],
  id: number,
): { players: Player[]; courts: Court[]; A: number[]; B: number[] } {
  const me = players.find((p) => p.id === id);
  if (!me) return { players, courts, A, B };
  const mate = me.pair;
  return {
    players: players
      .filter((p) => p.id !== id)
      .map((p) => (p.id === mate ? { ...p, pair: null } : p)),
    courts: courts.map((c) => ({
      ...c,
      p: c.p.map((x) => (x === id ? null : x)),
    })),
    A: A.filter((x) => x !== id),
    B: B.filter((x) => x !== id),
  };
}
