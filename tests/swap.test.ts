import { describe, expect, it } from "vitest";
import { done, emptyCourt, forcedOut, startCourt, swapSlots, swapTray } from "@/lib/queue";
import type { Player } from "@/lib/types";

const T0 = "2026-12-11T09:00:00.000Z";

function mk(id: number, cs: number): Player {
  return {
    id,
    name: `P${id}`,
    st: "p",
    since: "2026-12-11T08:00:00.000Z",
    games: cs,
    waited: 0,
    pair: null,
    cs,
  };
}

describe("swap ไม่แตะกติกา", () => {
  it("A(1)+B(1) vs C(0)+D(0) สลับใน Tray เป็น A+C vs B+D ยังบังคับ A,B ออก", () => {
    const players = [mk(1, 1), mk(2, 1), mk(3, 0), mk(4, 0)];
    const t = swapTray([1, 2], [3, 4], "A", 1, "B", 0);
    expect(t).toEqual({ A: [1, 3], B: [2, 4] });
    const court = { ...emptyCourt("pair"), p: [t.A[0], t.A[1], t.B[0], t.B[1]] as (number | null)[] };
    expect(court.p).toEqual([1, 3, 2, 4]);
    expect([...forcedOut(court, players)].sort()).toEqual([1, 2]);
  });

  it("swapTray ข้าม A/B ได้ และย้ายลงช่องว่างใน court ได้", () => {
    expect(swapTray([1, 2], [3, 4], "A", 1, "B", 0)).toEqual({ A: [1, 3], B: [2, 4] });
    const court = { ...emptyCourt("pair"), p: [1, null, 3, 4] as (number | null)[] };
    expect(swapSlots(court, 0, 1).p).toEqual([null, 1, 3, 4]);
  });

  it("สนามเต็มแต่ยังไม่กดเริ่มสลับได้ เริ่มแล้วล็อก", () => {
    const players = [mk(1, 0), mk(2, 0), mk(3, 0), mk(4, 0)];
    const pending = { ...emptyCourt("pair"), p: [1, 2, 3, 4] as (number | null)[] };
    // ยังไม่เริ่มจับเวลา: สลับได้ และจบเกมไม่ได้
    expect(swapSlots(pending, 0, 3).p).toEqual([4, 2, 3, 1]);
    expect(done(pending, players).court.fin).toBe(false);

    const started = startCourt(pending, players, T0);
    expect(started.court.t).toBe(T0);
    expect(swapSlots(started.court, 0, 3)).toBe(started.court);
    expect(done(started.court, players).court.fin).toBe(true);
  });

  it("จบเกมแล้วสลับไม่ได้", () => {
    const full = { ...emptyCourt("pair"), p: [1, 2, 3, 4] as (number | null)[], t: T0, fin: true };
    expect(swapSlots(full, 0, 1)).toBe(full);
  });
});
