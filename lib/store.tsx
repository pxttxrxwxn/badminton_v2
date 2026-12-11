"use client";

import { DEFAULT_COURT_COUNT, DEFAULT_RULE,
  MAX_COURTS,
  MIN_COURTS,
  STORAGE_KEY,
  type AppState,
  type Config,
  type Court,
  type Player,
  type Rule,
} from "./types";
import {
  addCourt as qAddCourt,
  assign as qAssign,
  auto as qAuto,
  clk as qClk,
  delCourt as qDelCourt,
  delPlayer as qDelPlayer,
  done as qDone,
  empty as qEmpty,
  emptyCourt as qEmptyCourt,
  filled as qFilled,
  finDone as qFinDone,
  link as qLink,
  allOut as qAllOut,
  noneOut as qNoneOut,
  swapSlots as qSwapSlots,
  swapTray as qSwapTray,
  startCourt as qStartCourt,
  tog as qTog,
  unlink as qUnlink,
  unassignSlot as qUnassignSlot,
  win as qWin,
} from "./queue";
import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";

export type Action =
  | { t: "addPlayers"; names: string[]; now: string }
  | { t: "addPair"; names: [string, string]; now: string }
  | { t: "removePlayer"; id: number }
  | { t: "linkPair"; a: number; b: number }
  | { t: "unlink"; id: number }
  | { t: "setCourtCount"; n: number }
  | { t: "setRule"; rule: Rule }
  | { t: "startGame"; now: string; sessionId: string }
  | { t: "toggleSelect"; id: number }
  | { t: "swapCourt"; idx: number; from: number; to: number }
  | {
      t: "swapTray";
      fromTeam: "A" | "B";
      fromIdx: number;
      toTeam: "A" | "B";
      toIdx: number;
    }
  | { t: "assignSel"; idx: number; now: string }
  | { t: "autoSel"; idx: number; now: string }
  | { t: "unassignSlot"; idx: number; id: number; now: string }
  | { t: "startCourt"; idx: number; now: string }
  | { t: "doneGame"; idx: number }
  | { t: "pickWin"; idx: number; side: 0 | 1 }
  | { t: "togOut"; idx: number; id: number }
  | { t: "allOut"; idx: number }
  | { t: "noneOut"; idx: number }
  | { t: "confirmFin"; idx: number; now: string }
  | { t: "addCourt" }
  | { t: "delCourt"; idx: number }
  | { t: "toSetup" }
  | { t: "resetAll" }
  | { t: "hydrate"; state: AppState }
  | { t: "replaceRemote"; snap: RemoteSnap };

export interface RemoteSnap {
  players: Player[];
  courts: Court[];
  cfg: Config;
  sessionId: string;
}

function fresh(): AppState {
  return {
    phase: "setup",
    players: [],
    courts: qEmpty(DEFAULT_COURT_COUNT),
    A: [],
    B: [],
    id: 1,
    cfg: { rule: DEFAULT_RULE },
    sessionId: "",
  };
}

function validRule(r: unknown): r is Rule {
  return r === "busy" || r === "pair";
}

function load(): AppState {
  if (typeof window === "undefined") return fresh();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fresh();
    return sanitize(JSON.parse(raw) as Partial<AppState>);
  } catch {
    return fresh();
  }
}

// ตรวจโครงข้อมูลจาก storage/cloud ก่อนเข้า state กันข้อมูลเน่า
function sanitize(s: Partial<AppState> | null | undefined): AppState {
  const f = fresh();
  if (!s || !Array.isArray(s.players) || !Array.isArray(s.courts) || s.courts.length === 0) return f;
    const maxId = s.players.reduce(
      (m: number, p) => (typeof p?.id === "number" && p.id > m ? p.id : m),
      0,
    );
    return {
      phase: s.phase === "play" ? "play" : "setup",
      players: s.players.filter((p) => typeof p?.id === "number"),
      courts: s.courts
        .filter((c) => Array.isArray(c?.p))
        .map((c) => ({
          p: [0, 1, 2, 3].map((i) => (typeof c.p[i] === "number" ? c.p[i] : null)),
          t: typeof c.t === "string" ? c.t : null,
          fin: c.fin === true,
          out: Array.isArray(c.out) ? c.out.filter((x): x is number => typeof x === "number") : [],
          w: c.w === 0 || c.w === 1 ? c.w : null,
          rule: validRule(c.rule) ? c.rule : DEFAULT_RULE,
        })),
      A: Array.isArray(s.A) ? s.A.filter((x): x is number => typeof x === "number") : [],
      B: Array.isArray(s.B) ? s.B.filter((x): x is number => typeof x === "number") : [],
      id: typeof s.id === "number" && s.id > maxId ? s.id : maxId + 1,
      cfg: { rule: validRule(s.cfg?.rule) ? s.cfg.rule : DEFAULT_RULE },
      sessionId: typeof s.sessionId === "string" ? s.sessionId : "",
    };
}

function setCourt(
  s: AppState,
  idx: number,
  court: AppState["courts"][number],
): AppState {
  return { ...s, courts: s.courts.map((c, i) => (i === idx ? court : c)) };
}

export function reducer(s: AppState, a: Action): AppState {
  switch (a.t) {
    case "addPlayers": {
      const names = a.names.map((n) => n.trim()).filter((n) => n.length > 0);
      if (names.length === 0) return s;
      const base = s.id;
      const ps = names.map((name, i) => ({
        id: base + i,
        name,
        st: "w" as const,
        since: a.now,
        games: 0,
        waited: 0,
        pair: null,
        cs: 0,
      }));
      return { ...s, players: [...s.players, ...ps], id: base + names.length };
    }
    case "addPair": {
      const names = a.names.map((n) => n.trim());
      if (names.length !== 2 || names.some((n) => n.length === 0)) return s;
      const base = s.id;
      const ps = names.map((name, i) => ({
        id: base + i,
        name,
        st: "w" as const,
        since: a.now,
        games: 0,
        waited: 0,
        pair: base + (i === 0 ? 1 : 0),
        cs: 0,
      }));
      return { ...s, players: [...s.players, ...ps], id: base + 2 };
    }
    case "removePlayer":
      return { ...s, ...qDelPlayer(s.players, s.courts, s.A, s.B, a.id) };
    case "linkPair":
      return { ...s, players: qLink(s.players, a.a, a.b) };
    case "unlink":
      return { ...s, players: qUnlink(s.players, a.id) };
    case "setCourtCount": {
      const n = Math.min(MAX_COURTS, Math.max(MIN_COURTS, a.n));
      const courts = [...s.courts];
      while (courts.length < n) courts.push(qEmptyCourt(s.cfg.rule));
      while (courts.length > n) {
        const lastEmpty = courts.map((c) => qFilled(c)).lastIndexOf(0);
        if (lastEmpty < 0) break;
        courts.splice(lastEmpty, 1);
      }
      return { ...s, courts };
    }
    case "setRule":
      return { ...s, cfg: { rule: a.rule } };
    case "startGame": {
      if (s.players.length < 4) return s;
      const playing = s.players.some((p) => p.st === "p");
      return {
        ...s,
        phase: "play",
        players: playing
          ? s.players.map((p) => (p.st === "w" ? { ...p, since: a.now, cs: 0 } : p))
          : s.players.map((p) => ({ ...p, since: a.now, cs: 0 })),
        sessionId: s.sessionId || a.sessionId,
      };
    }
    case "toggleSelect":
      return { ...s, ...qClk(s.A, s.B, s.players, a.id) };
    case "swapCourt": {
      const court = s.courts[a.idx];
      if (!court) return s;
      return setCourt(s, a.idx, qSwapSlots(court, a.from, a.to));
    }
    case "swapTray":
      return { ...s, ...qSwapTray(s.A, s.B, a.fromTeam, a.fromIdx, a.toTeam, a.toIdx) };
    case "assignSel": {
      const court = s.courts[a.idx];
      if (!court) return s;
      const r = qAssign(court, s.players, [...s.A, ...s.B], s.cfg.rule, a.now);
      if (r.court === court) return s;
      return { ...s, courts: s.courts.map((c, i) => (i === a.idx ? r.court : c)), players: r.players, A: [], B: [] };
    }
    case "autoSel": {
      const court = s.courts[a.idx];
      if (!court) return s;
      const r = qAuto(court, s.players, s.cfg.rule, a.now);
      if (r.court === court) return s;
      return { ...s, courts: s.courts.map((c, i) => (i === a.idx ? r.court : c)), players: r.players };
    }
    case "unassignSlot": {
      const court = s.courts[a.idx];
      if (!court) return s;
      const r = qUnassignSlot(court, s.players, a.id, a.now);
      if (r.court === court) return s;
      return { ...s, courts: s.courts.map((c, i) => (i === a.idx ? r.court : c)), players: r.players };
    }
    case "doneGame": {
      const court = s.courts[a.idx];
      if (!court) return s;
      const r = qDone(court, s.players);
      return setCourt({ ...s, players: r.players }, a.idx, r.court);
    }
    case "startCourt": {
      const court = s.courts[a.idx];
      if (!court) return s;
      const r = qStartCourt(court, s.players, a.now);
      return setCourt(s, a.idx, r.court);
    }
    case "pickWin": {
      const court = s.courts[a.idx];
      if (!court) return s;
      const r = qWin(court, s.players, a.side);
      return setCourt({ ...s, players: r.players }, a.idx, r.court);
    }
    case "togOut": {
      const court = s.courts[a.idx];
      if (!court) return s;
      const r = qTog(court, s.players, a.id);
      return setCourt({ ...s, players: r.players }, a.idx, r.court);
    }
    case "allOut": {
      const court = s.courts[a.idx];
      if (!court) return s;
      const r = qAllOut(court, s.players);
      return setCourt({ ...s, players: r.players }, a.idx, r.court);
    }
    case "noneOut": {
      const court = s.courts[a.idx];
      if (!court) return s;
      const r = qNoneOut(court, s.players);
      return setCourt({ ...s, players: r.players }, a.idx, r.court);
    }
    case "confirmFin": {
      const court = s.courts[a.idx];
      if (!court) return s;
      const r = qFinDone(court, s.players, a.now);
      if (r.court === court) return s;
      return setCourt({ ...s, players: r.players }, a.idx, r.court);
    }
    case "addCourt":
      return { ...s, courts: qAddCourt(s.courts, s.cfg.rule) };
    case "delCourt":
      return { ...s, courts: qDelCourt(s.courts, a.idx) };
    case "replaceRemote": {
      const maxId = a.snap.players.reduce((m, p) => Math.max(m, p.id), 0);
      return {
        ...s,
        players: a.snap.players,
        courts: a.snap.courts,
        cfg: a.snap.cfg,
        sessionId: a.snap.sessionId,
        id: Math.max(s.id, maxId + 1),
      };
    }
    case "toSetup":
      return { ...s, phase: "setup" };
    case "resetAll":
      return fresh();
    case "hydrate":
      return sanitize(a.state);
  }
}

const Ctx = createContext<{ state: AppState; dispatch: React.Dispatch<Action> } | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  // render แรกต้องตรงกับ server (fresh ทั้งคู่) แล้วค่อย hydrate จาก storage ใน effect
  const [state, dispatch] = useReducer(reducer, fresh());
  const firstRef = useRef(true);
  useEffect(() => {
    dispatch({ t: "hydrate", state: load() });
  }, []);
  useEffect(() => {
    // ข้าม commit แรก: กัน fresh ทับข้อมูลใน storage ก่อน hydrate render เสร็จ
    if (firstRef.current) {
      firstRef.current = false;
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage เต็มหรือปิดไว้ เล่นต่อแบบไม่ persist
    }
  }, [state]);
  const v = useMemo(() => ({ state, dispatch }), [state]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore outside provider");
  return v;
}
