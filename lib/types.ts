export type Rule = "busy" | "pair";

export interface Player {
  id: number;
  name: string;
  st: "w" | "p";
  since: string;
  games: number;
  waited: number;
  pair: number | null;
  cs: number;
}

export interface Court {
  p: (number | null)[];
  t: string | null;
  fin: boolean;
  out: number[];
  w: 0 | 1 | null;
  rule: Rule;
}

export interface Config {
  rule: Rule;
}

export interface AppState {
  phase: "setup" | "play";
  players: Player[];
  courts: Court[];
  A: number[];
  B: number[];
  id: number;
  cfg: Config;
  sessionId: string;
}

export const DEFAULT_RULE: Rule = "pair";
export const DEFAULT_COURT_COUNT = 1;
export const MIN_COURTS = 1;
export const MAX_COURTS = 8;
export const MIN_PLAYERS_TO_START = 4;
export const STORAGE_KEY = "badm_v4";
