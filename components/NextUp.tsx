"use client";

import { useStore } from "@/lib/store";
import { need, units } from "@/lib/queue";

export default function NextUp() {
  const { state } = useStore();
  const sinceOf = new Map(state.players.map((p) => [p.id, Date.parse(p.since) - (p.waited || 0)]));
  const groups = units(state.players)
    .map((ids) => ({
      ids,
      since: Math.min(...ids.map((id) => sinceOf.get(id) ?? Infinity)),
    }))
    .sort((a, b) => a.since - b.since)
    .slice(0, 4);
  const hasVacancy = state.courts.some((c) => need(c) > 0);
  const byId = new Map(state.players.map((p) => [p.id, p]));
  if (groups.length === 0) return null;
  return (
    <div className="card stack">
      <h2 className="sec">คิวถัดไป</h2>
      <ol className="clean">
        {groups.map((g, i) => (
          <li key={g.ids.join("-")} className="chip-row">
            {i === 0 && hasVacancy && <span className="tag tag-accent">ถัดไป</span>}
            <span>{g.ids.map((id) => byId.get(id)?.name ?? "?").join(" & ")}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
