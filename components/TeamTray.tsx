"use client";

import { useStore } from "@/lib/store";
import { useSend } from "@/components/SyncProvider";

export default function TeamTray() {
  const { state } = useStore();
  const dispatch = useSend();
  const byId = new Map(state.players.map((p) => [p.id, p]));
  if (state.A.length === 0 && state.B.length === 0) return null;
  const aPaired = state.A.length === 2 && byId.get(state.A[0])?.pair === state.A[1];
  return (
    <div className="card stack">
      <h2 className="sec">จัดทีมเอง</h2>
      <div className="chip-row">
        <span className="meta">ทีม A</span>
        {state.A.map((id) => (
          <button key={id} className="btn btn-quiet" onClick={() => dispatch({ t: "toggleSelect", id })}>
            {byId.get(id)?.name ?? "?"} ×
          </button>
        ))}
      </div>
      <div className="chip-row">
        <span className="meta">ทีม B</span>
        {state.B.map((id) => (
          <button key={id} className="btn btn-quiet" onClick={() => dispatch({ t: "toggleSelect", id })}>
            {byId.get(id)?.name ?? "?"} ×
          </button>
        ))}
      </div>
      {!aPaired && state.A.length === 2 && (
        <button className="btn" onClick={() => dispatch({ t: "linkPair", a: state.A[0], b: state.A[1] })}>
          ผูกคู่ประจำ
        </button>
      )}
    </div>
  );
}
