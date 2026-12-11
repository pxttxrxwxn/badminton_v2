"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { useSend } from "@/components/SyncProvider";
import { newSessionId } from "@/lib/session";
import { MAX_COURTS, MIN_COURTS, MIN_PLAYERS_TO_START, type Player } from "@/lib/types";
import AddBar from "./AddBar";
import RuleCard from "./RuleCard";

// โชว์ทุกคน (รวมคนกำลังเล่น) ต่างจาก units() ที่เอาเฉพาะคิวรอ
function displayGroups(players: Player[]): number[][] {
  const byId = new Map(players.map((p) => [p.id, p]));
  const seen = new Set<number>();
  const groups: number[][] = [];
  for (const p of players) {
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

export default function SetupForm() {
  const { state } = useStore();
  const dispatch = useSend();
  const router = useRouter();
  const [pick, setPick] = useState<number[]>([]);
  const courtCount = state.courts.length;
  const [draft, setDraft] = useState(String(courtCount));

  useEffect(() => {
    setDraft(String(courtCount));
  }, [courtCount]);

  useEffect(() => {
    if (draft === String(courtCount)) return;
    if (draft.trim() === "") return;
    if (!Number.isFinite(Number(draft))) return;
    const id = setTimeout(() => dispatch({ t: "setCourtCount", n: Number(draft) }), 500);
    return () => clearTimeout(id);
  }, [draft, courtCount, dispatch]);
  const byId = new Map(state.players.map((p) => [p.id, p]));
  const groups = displayGroups(state.players);
  const canStart = state.players.length >= MIN_PLAYERS_TO_START;

  const tapUnit = (g: number[]) => {
    if (g.length === 2) return;
    const id = g[0];
    if (pick.includes(id)) {
      setPick(pick.filter((x) => x !== id));
      return;
    }
    if (pick.length === 1) {
      dispatch({ t: "linkPair", a: pick[0], b: id });
      setPick([]);
      return;
    }
    setPick([id]);
  };

  const start = () => {
    if (!canStart) return;
    dispatch({ t: "startGame", now: new Date().toISOString(), sessionId: newSessionId() });
    router.push("/play");
  };

  return (
    <div className="stack">
      <AddBar
        onAdd={(names) => dispatch({ t: "addPlayers", names, now: new Date().toISOString() })}
        onAddPair={([x, y]) =>
          dispatch({ t: "addPair", names: [x, y], now: new Date().toISOString() })
        }
      />
      <div className="stack-tight">
        <label className="sec" htmlFor="court-count">
          จำนวนสนาม ({MIN_COURTS}-{MAX_COURTS})
        </label>
        <input
          id="court-count"
          className="input"
          type="number"
          min={MIN_COURTS}
          max={MAX_COURTS}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      </div>
      <RuleCard rule={state.cfg.rule} onChange={(rule) => dispatch({ t: "setRule", rule })} />
      <div className="stack-tight">
        <h2 className="sec">รายชื่อ ({state.players.length})</h2>
        <ul className="clean">
          {groups.map((g) => (
            <li key={g.join("-")} className="chip-row">
              <button
                className="btn btn-block grow"
                aria-pressed={g.length === 1 && pick.includes(g[0])}
                onClick={() => tapUnit(g)}
              >
                {g.map((id) => byId.get(id)?.name ?? "?").join(" & ")}
              </button>
              {g.length === 2 && (
                <button className="btn btn-quiet" onClick={() => dispatch({ t: "unlink", id: g[0] })}>
                  แยกคู่
                </button>
              )}
              <button
                className="btn btn-danger"
                onClick={() => g.forEach((id) => dispatch({ t: "removePlayer", id }))}
              >
                ลบ
              </button>
            </li>
          ))}
        </ul>
      </div>
      <button className="btn btn-primary btn-block" disabled={!canStart} onClick={start}>
        เริ่มเกม
      </button>
      {!canStart && <p className="meta">ต้องมีอย่างน้อย {MIN_PLAYERS_TO_START} คนถึงกดเริ่มได้</p>}
    </div>
  );
}
