import { describe, expect, it } from "vitest";
import { parseBulkNames } from "@/lib/names";
import { reducer } from "@/lib/store";
import { empty as qEmpty } from "@/lib/queue";
import { DEFAULT_RULE, type AppState } from "@/lib/types";

function baseState(): AppState {
  return {
    phase: "setup",
    players: [],
    courts: qEmpty(1),
    A: [],
    B: [],
    id: 1,
    cfg: { rule: DEFAULT_RULE },
    sessionId: "",
  };
}

const NOW = "2026-12-11T09:00:00.000Z";

describe("parseBulkNames", () => {
  it("แยกด้วยบรรทัดใหม่", () => {
    expect(parseBulkNames("A\nB\nC")).toEqual(["A", "B", "C"]);
  });
  it("แยกด้วย comma/semicolon และ trim + ตัดว่าง", () => {
    expect(parseBulkNames(" A, B ;\n\nC ,, ")).toEqual(["A", "B", "C"]);
  });
  it("ไม่แยกด้วยเว้นวรรค (ชื่อ-นามสกุลไม่แตก)", () => {
    expect(parseBulkNames("สมชาย ใจดี\nA")).toEqual(["สมชาย ใจดี", "A"]);
  });
  it("ตัดชื่อซ้ำใน batch เดียวกัน", () => {
    expect(parseBulkNames("A,A\nB")).toEqual(["A", "B"]);
  });
});

describe("reducer addPlayers bulk", () => {
  it("เพิ่ม 5 คนทีเดียว ทุกคนเป็นเดี่ยว", () => {
    const s = reducer(baseState(), {
      t: "addPlayers",
      names: ["A", "B", "C", "D", "E"],
      now: NOW,
    });
    expect(s.players).toHaveLength(5);
    expect(s.players.map((p) => p.name)).toEqual(["A", "B", "C", "D", "E"]);
    expect(s.players.every((p) => p.pair === null)).toBe(true);
    expect(s.id).toBe(6);
  });
  it("ส่ง 2 ชื่อก็ไม่จับคู่ auto แล้ว", () => {
    const s = reducer(baseState(), { t: "addPlayers", names: ["A", "B"], now: NOW });
    expect(s.players).toHaveLength(2);
    expect(s.players.every((p) => p.pair === null)).toBe(true);
  });
});

describe("reducer addPair", () => {
  it("เพิ่มคู่จับคู่กัน auto", () => {
    const s = reducer(baseState(), { t: "addPair", names: ["A", "B"], now: NOW });
    expect(s.players).toHaveLength(2);
    expect(s.players[0].pair).toBe(s.players[1].id);
    expect(s.players[1].pair).toBe(s.players[0].id);
    expect(s.id).toBe(3);
  });
  it("ชื่อว่างไม่เพิ่ม", () => {
    const s = reducer(baseState(), { t: "addPair", names: ["A", " "], now: NOW });
    expect(s.players).toHaveLength(0);
  });
});
