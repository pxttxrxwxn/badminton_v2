"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { useSend } from "@/components/SyncProvider";

type Team = "A" | "B";

export default function TeamTray() {
  const { state } = useStore();
  const dispatch = useSend();
  const byId = new Map(state.players.map((p) => [p.id, p]));
  const [picked, setPicked] = useState<{ team: Team; idx: number } | null>(null);
  if (state.A.length === 0 && state.B.length === 0) return null;
  const aPaired = state.A.length === 2 && byId.get(state.A[0])?.pair === state.A[1];

  const tap = (team: Team, idx: number) => {
    if (!picked) {
      setPicked({ team, idx });
      return;
    }
    if (picked.team === team && picked.idx === idx) {
      setPicked(null);
      return;
    }
    dispatch({ t: "swapTray", fromTeam: picked.team, fromIdx: picked.idx, toTeam: team, toIdx: idx });
    setPicked(null);
  };

  const dropOn = (e: React.DragEvent, team: Team, idx: number) => {
    e.preventDefault();
    try {
      const src = JSON.parse(e.dataTransfer.getData("text/plain")) as { team: Team; idx: number };
      if (src && (src.team !== team || src.idx !== idx)) {
        dispatch({ t: "swapTray", fromTeam: src.team, fromIdx: src.idx, toTeam: team, toIdx: idx });
      }
    } catch {
      // drop นอกถาด ไม่ต้องทำอะไร
    }
    setPicked(null);
  };

  const chip = (team: Team, id: number, idx: number) => {
    const active = picked?.team === team && picked?.idx === idx;
    return (
      <span
        key={`${team}-${id}`}
        role="button"
        tabIndex={0}
        aria-label={`${byId.get(id)?.name ?? "?"} ทีม ${team}`}
        draggable
        onDragStart={(e) => e.dataTransfer.setData("text/plain", JSON.stringify({ team, idx }))}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => dropOn(e, team, idx)}
        onClick={() => tap(team, idx)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            tap(team, idx);
          }
        }}
        className={`btn tray-chip${active ? " is-picked" : ""}`}
      >
        {byId.get(id)?.name ?? "?"}
        <button
          className="tray-x"
          aria-label={`เอาออก ${byId.get(id)?.name ?? "?"}`}
          onClick={(e) => {
            e.stopPropagation();
            dispatch({ t: "toggleSelect", id });
            setPicked(null);
          }}
        >
          ×
        </button>
      </span>
    );
  };

  return (
    <div className="card stack">
      <h2 className="sec">จัดทีมเอง</h2>
      <div className="chip-row">
        <span className="meta">ทีม A</span>
        {state.A.map((id, i) => chip("A", id, i))}
      </div>
      <div className="chip-row">
        <span className="meta">ทีม B</span>
        {state.B.map((id, i) => chip("B", id, i))}
      </div>
      <p className="meta">ลากสลับคู่ หรือแตะ 2 คนเพื่อสลับ (ข้าม A/B ได้)</p>
      {!aPaired && state.A.length === 2 && (
        <button className="btn" onClick={() => dispatch({ t: "linkPair", a: state.A[0], b: state.A[1] })}>
          ผูกคู่ประจำ
        </button>
      )}
    </div>
  );
}
