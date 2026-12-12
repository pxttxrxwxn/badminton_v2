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
      <div className="chip-row">
        {waiting.map((p) => {
          const detail = `${fmtElapsed(totalWait(p, nowMs))} · ${p.games} เกม`;
          const isPicked = selected.has(p.id);
          return (
            <span
              key={p.id}
              role="button"
              tabIndex={0}
              aria-label={`${p.name} ${detail}${p.pair !== null ? " คู่" : ""}`}
              aria-pressed={isPicked}
              onClick={() => dispatch({ t: "toggleSelect", id: p.id })}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  dispatch({ t: "toggleSelect", id: p.id });
                }
              }}
              className={`btn tray-chip${isPicked ? " is-picked" : ""}`}
            >
              <span aria-hidden="true">{p.name}</span>
              {p.pair !== null && (
                <span className="tag" aria-hidden="true">
                  คู่
                </span>
              )}
              <span className="meta mono" aria-hidden="true">
                {detail}
              </span>
              {p.pair !== null && (
                <button
                  className="tray-x"
                  aria-label={`แยกคู่ ${p.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    dispatch({ t: "unlink", id: p.id });
                  }}
                >
                  แยก
                </button>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
