import { DEFAULT_COURT_COUNT } from "./types";

export function fmtElapsed(ms: number): string {
  const safe = Number.isFinite(ms) && ms > 0 ? ms : 0;
  const s = Math.floor(safe / 1000);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function fmtSince(iso: string, nowMs: number): string {
  return fmtElapsed(nowMs - Date.parse(iso));
}
