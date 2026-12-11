import { describe, expect, it } from "vitest";
import {
  assign,
  auto,
  clk,
  delCourt,
  delPlayer,
  done,
  empty,
  emptyCourt,
  finDone,
  link,
  locked,
  need,
  noneOut,
  start,
  startCourt,
  tog,
  totalWait,
  tryAdd,
  unassignSlot,
  units,
  win,
} from "@/lib/queue";
import type { Court, Player } from "@/lib/types";

const T0 = "2026-12-11T09:00:00.000Z";
const T1 = "2026-12-11T09:30:00.000Z";

function mk(id: number, name: string, over: Partial<Player> = {}): Player {
  return {
    id,
    name,
    st: "w",
    since: new Date(Date.UTC(2026, 11, 11, 8, 0, id)).toISOString(),
    games: 0,
    waited: 0,
    pair: null,
    cs: 0,
    ...over,
  };
}

function mkCourt(rule: Court["rule"], ids: (number | null)[]): Court {
  return { ...emptyCourt(rule), p: [...ids] };
}

function byId(players: Player[], id: number): Player {
  const p = players.find((x) => x.id === id);
  if (!p) throw new Error(`missing player ${id}`);
  return p;
}

describe("1. busy ออก 4 เข้า 4", () => {
  it("เต็ม 4 → done → win → finDone ออกทั้งหมด", () => {
    let players = [mk(1, "A"), mk(2, "B"), mk(3, "C"), mk(4, "D")];
    const court = emptyCourt("busy");

    let r = assign(court, players, [1, 2, 3, 4], "busy", T0);
    expect(r.court.p).toEqual([1, 2, 3, 4]);
    expect(r.court.t).toBeNull();
    expect(r.court.rule).toBe("busy");
    expect(byId(r.players, 1).st).toBe("p");
    players = r.players;

    r = startCourt(r.court, players, T0);
    expect(r.court.t).toBe(T0);
    players = r.players;

    r = done(r.court, players);
    expect(r.court.fin).toBe(true);
    expect([...r.court.out].sort()).toEqual([1, 2, 3, 4]);

    r = win(r.court, players, 0);
    expect(r.court.w).toBe(0);
    expect([...r.court.out].sort()).toEqual([1, 2, 3, 4]);

    r = finDone(r.court, players, T1);
    expect(r.court.fin).toBe(false);
    expect(r.court.p).toEqual([null, null, null, null]);
    expect(r.court.t).toBeNull();
    for (const id of [1, 2, 3, 4]) {
      const p = byId(r.players, id);
      expect(p.st).toBe("w");
      expect(p.since).toBe(T1);
      expect(p.games).toBe(1);
      expect(p.cs).toBe(0);
    }
  });
});

describe("2. pair set1 ไม่มี veterans แพ้ออก", () => {
  it("A,B ชนะ C,D → C,D ออก A,B อยู่ต่อ", () => {
    const players = [mk(1, "A"), mk(2, "B"), mk(3, "C"), mk(4, "D")];
    let r = assign(mkCourt("pair", [1, 2, 3, 4]), players, [], "pair", T0);
    // assign ตรงสนามเต็มแล้วต้องไม่เปลี่ยน (need=0)
    expect(r.court.p).toEqual([1, 2, 3, 4]);

    r = startCourt(r.court, r.players, T0);
    expect(r.court.t).toBe(T0);

    r = done(r.court, r.players);
    expect(r.court.fin).toBe(true);
    expect(r.court.out).toEqual([]);

    r = win(r.court, r.players, 0);
    expect([...r.court.out].sort()).toEqual([3, 4]);

    r = finDone(r.court, r.players, T1);
    expect(r.court.p).toEqual([1, 2, null, null]);
    expect(r.court.t).toBeNull();
    expect(byId(r.players, 1).st).toBe("p");
    expect(byId(r.players, 1).cs).toBe(1);
    expect(byId(r.players, 1).games).toBe(1);
    expect(byId(r.players, 3).st).toBe("w");
    expect(byId(r.players, 3).since).toBe(T1);
    expect(byId(r.players, 3).cs).toBe(0);
  });
});

describe("3. pair set2 veterans ออกไม่สนผล", () => {
  const setup = () => {
    const players = [
      mk(1, "A", { st: "p", cs: 1, games: 1 }),
      mk(2, "B", { st: "p", cs: 1, games: 1 }),
      mk(3, "E", { st: "p", cs: 0, games: 0 }),
      mk(4, "F", { st: "p", cs: 0, games: 0 }),
    ];
    return { players, court: mkCourt("pair", [1, 2, 3, 4]) };
  };

  it("E,F ชนะ A,B เก๋า → A,B ออก", () => {
    const { players, court } = setup();
    const started = startCourt(court, players, T0);
    expect(started.court.t).toBe(T0);

    let r = done(started.court, players);
    expect([...r.court.out].sort()).toEqual([1, 2]);

    r = win(r.court, r.players, 1);
    expect([...r.court.out].sort()).toEqual([1, 2]);

    r = finDone(r.court, r.players, T1);
    expect(r.court.p).toEqual([null, null, 3, 4]);
    expect(byId(r.players, 3).cs).toBe(1);
  });

  it("A,B ชนะเอง → A,B ก็ยังออก", () => {
    const { players, court } = setup();
    const started = startCourt(court, players, T0);
    let r = done(started.court, players);
    r = win(r.court, r.players, 0);
    expect([...r.court.out].sort()).toEqual([1, 2]);
  });
});

describe("4. เปลี่ยนกฎกลางคัน", () => {
  it("เซตค้างจบด้วยกฎเดิม ตัวเลขสะสมไม่รีเซ็ต", () => {
    let players = [mk(1, "A"), mk(2, "B"), mk(3, "C"), mk(4, "D")];
    // เซตนี้ล็อก busy ไว้แล้ว แม้ cfg จะเปลี่ยนเป็น pair
    let r = assign(emptyCourt("busy"), players, [1, 2, 3, 4], "busy", T0);
    expect(r.court.rule).toBe("busy");
    // ยังไม่กดเริ่ม จบเกมไม่ได้
    expect(done(r.court, players).court.fin).toBe(false);
    players = r.players;

    r = startCourt(r.court, players, T0);
    players = r.players;

    r = done(r.court, players);
    r = win(r.court, r.players, 1);
    expect([...r.court.out].sort()).toEqual([1, 2, 3, 4]);

    r = finDone(r.court, r.players, T1);
    for (const id of [1, 2, 3, 4]) {
      expect(byId(r.players, id).games).toBe(1);
    }
    // ออกหลังจบเกม เวลารอรีเซ็ตเป็น 0 แต่ games ยังอยู่
    expect(byId(r.players, 1).waited).toBe(0);
  });
});

describe("5. คิวเหลือ 2 สนามรอไม่ crash", () => {
  it("assign/auto คืนค่าเดิมเมื่อ sel < need", () => {
    const players = [mk(1, "A"), mk(2, "B")];
    const court = emptyCourt("pair");
    expect(need(court)).toBe(4);

    const r1 = assign(court, players, [1, 2], "pair", T0);
    expect(r1.court.p).toEqual([null, null, null, null]);
    expect(r1.players).toBe(players);

    const r2 = auto(court, players, "pair", T0);
    expect(r2.court.p).toEqual([null, null, null, null]);

    const r3 = done(court, players);
    expect(r3.court.fin).toBe(false);
  });
});

describe("6. del กลางเกม", () => {
  it("ลบแล้วช่องว่าง เติม manual รอบถัดไปได้", () => {
    let players = [
      mk(1, "A", { st: "p" }),
      mk(2, "B", { st: "p" }),
      mk(3, "C", { st: "p" }),
      mk(4, "D", { st: "p" }),
      mk(5, "E"),
    ];
    let courts = [mkCourt("pair", [1, 2, 3, 4])];

    const d = delPlayer(players, courts, [], [], 2);
    expect(d.players.find((p) => p.id === 2)).toBeUndefined();
    expect(d.courts[0].p).toEqual([1, null, 3, 4]);

    const r = assign(d.courts[0], d.players, [5], "pair", T1);
    expect(r.court.p).toEqual([1, 5, 3, 4]);
    // เติมครบแล้วยังไม่เริ่มจับเวลา ต้องกดเริ่มเกมก่อน
    expect(r.court.t).toBeNull();
  });
});

describe("7. add ไม่แยกคู่ + auto เรียงรอนานสุด", () => {
  it("clk เลือกแพ็กคู่ tryAdd ไม่แยกคู่", () => {
    let players = [mk(1, "A"), mk(2, "B"), mk(3, "C")];
    players = link(players, 1, 2);

    let s = clk([], [], players, 1);
    expect(s.A).toEqual([1, 2]);

    // A เต็มแล้ว คู่ใหม่ยัด A ไม่ได้ต้องไป B ทั้งคู่
    players = link(players, 1, 2);
    s = clk([1, 2], [], players, 3);
    expect(s.B).toEqual([3]);

    // tryAdd ตรง: คู่ลง A ไม่พอต้องไป B ยกแพ็ก
    expect(tryAdd([1], [], [2, 3])).toEqual({ A: [1], B: [2, 3] });
  });

  it("auto หยิบคู่รอนานสุดก่อน ไม่แยกคู่", () => {
    const early = "2026-12-11T07:00:00.000Z";
    const late = "2026-12-11T08:30:00.000Z";
    let players = [
      mk(1, "X", { since: late }),
      mk(2, "Y", { since: early }),
      mk(3, "Z", { since: early }),
      mk(4, "W", { since: late }),
      mk(5, "V", { since: late }),
    ];
    players = link(players, 2, 3);

    expect(units(players)).toEqual([[1], [2, 3], [4], [5]]);

    const r = auto(emptyCourt("pair"), players, "pair", T0);
    // [Y,Z] รอนานสุดมาก่อน ตามด้วย X,W (V ที่ช้าตกคิว)
    expect(r.court.p).toEqual([2, 3, 1, 4]);
  });

  it("locked/tog/noneOut/delCourt/start/empty ครบ", () => {
    const vet = mk(1, "A", { st: "p", cs: 1 });
    const fresh = mk(2, "B", { st: "p", cs: 0 });
    const busyCourt = mkCourt("busy", [1, 2, null, null]);
    const pairCourt = mkCourt("pair", [1, 2, null, null]);
    expect(locked(busyCourt, fresh)).toBe(true);
    expect(locked(pairCourt, vet)).toBe(true);
    expect(locked(pairCourt, fresh)).toBe(false);

    // fresh ติ๊กได้ vet ติ๊กไม่ได้
    let r = tog({ ...pairCourt, fin: true, out: [1] }, [vet, fresh], 2);
    expect(r.court.out).toEqual([1, 2]);
    r = tog(r.court, [vet, fresh], 1);
    expect(r.court.out).toEqual([1, 2]);

    const n = noneOut({ ...pairCourt, fin: true, out: [] }, [vet, fresh]);
    expect(n.court.out).toEqual([1]);

    const courts = empty(2);
    expect(courts).toHaveLength(2);
    expect(delCourt(courts, 0)).toHaveLength(1);
    expect(delCourt(empty(1), 0)).toHaveLength(1);

    const started = start([mk(1, "A")], T0);
    expect(started[0].since).toBe(T0);
    expect(started[0].cs).toBe(0);
  });
});

describe("8. เอาออกก่อนเริ่มเกม เวลานับต่อ", () => {
  it("assign -> unassign สะสมเวลาบนสนาม ไม่รีเซ็ต 00", () => {
    const tAssign = "2026-12-11T09:00:00.000Z";
    const tRemove = "2026-12-11T09:10:00.000Z";
    const tCheck = "2026-12-11T09:15:00.000Z";
    const base = "2026-12-11T08:00:00.000Z";
    let players = [1, 2, 3, 4].map((id) => mk(id, `P${id}`, { since: base }));
    const r1 = assign(emptyCourt("pair"), players, [1, 2, 3, 4], "pair", tAssign);
    expect(byId(r1.players, 1).waited).toBeGreaterThan(0);
    const r2 = unassignSlot(r1.court, r1.players, 1, tRemove);
    const back = byId(r2.players, 1);
    expect(back.st).toBe("w");
    // 60 นาทีในคิว + 10 นาทีบนสนาม = 70 นาทีสะสม
    expect(back.waited).toBe(70 * 60 * 1000);
    // อีก 5 นาทีต่อมา ต้องได้ 75 ไม่ใช่ 5
    expect(totalWait(back, Date.parse(tCheck))).toBe(75 * 60 * 1000);
  });

  it("finDone ออกหลังจบเกม รีเซ็ต 00", () => {
    const base = "2026-12-11T08:00:00.000Z";
    const tEnd = "2026-12-11T09:30:00.000Z";
    let players = [1, 2, 3, 4].map((id) => mk(id, `P${id}`, { since: base }));
    let r = assign(emptyCourt("pair"), players, [1, 2, 3, 4], "pair", T0);
    r = startCourt(r.court, r.players, T0);
    r = done(r.court, r.players);
    r = win(r.court, r.players, 0);
    r = finDone(r.court, r.players, tEnd);
    const back = byId(r.players, 3);
    expect(back.st).toBe("w");
    expect(back.waited).toBe(0);
    expect(totalWait(back, Date.parse(tEnd))).toBe(0);
  });
});
