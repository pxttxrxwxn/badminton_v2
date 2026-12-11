"use client";

import { useStore } from "@/lib/store";
import { useSend } from "@/components/SyncProvider";
import { fmtElapsed } from "@/lib/format";
import { totalWait } from "@/lib/queue";
import AddBar from "./AddBar";
import { useNow } from "./useNow";

export default function QueueList() {
  const { state } = useStore();
  const dispatch = useSend();
  const nowMs = useNow(true);
  const waiting = state.players
    .filter((p) => p.st === "w")
    .sort((a, b) => Date.parse(a.since) - a.waited - (Date.parse(b.since) - b.waited));
  const selected = new Set([...state.A, ...state.B]);
  return (
    <div className="card stack">
      <h2 className="sec">คิวรอ ({waiting.length})</h2>
      <AddBar
        variant="bulkOnly"
        onAdd={(names) => dispatch({ t: "addPlayers", names, now: new Date().toISOString() })}
      />
      <ul className="clean">
        {waiting.map((p) => (
          <li key={p.id} className="chip-row">
            <button
              className="btn btn-block grow"
              aria-pressed={selected.has(p.id)}
              onClick={() => dispatch({ t: "toggleSelect", id: p.id })}
            >
              {p.name}
              {p.pair !== null && <span className="tag">คู่</span>}
            </button>
            <span className="meta mono">
              {fmtElapsed(totalWait(p, nowMs))} · {p.games} เกม
            </span>
            {p.pair !== null && (
              <button className="btn btn-quiet" onClick={() => dispatch({ t: "unlink", id: p.id })}>
                แยกคู่
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
