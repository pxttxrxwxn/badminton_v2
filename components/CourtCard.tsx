"use client";

import { useStore } from "@/lib/store";
import { useSend } from "@/components/SyncProvider";
import { filled, isVeteran, locked, need } from "@/lib/queue";
import { fmtElapsed } from "@/lib/format";
import { useNow } from "./useNow";

export default function CourtCard({ idx }: { idx: number }) {
  const { state } = useStore();
  const dispatch = useSend();
  const court = state.courts[idx];
  const nowMs = useNow(true);
  if (!court) return null;
  const byId = new Map(state.players.map((p) => [p.id, p]));
  const nameOf = (id: number | null) =>
    id === null ? "ว่าง" : (byId.get(id)?.name ?? "?");
  const now = () => new Date().toISOString();

  const k = filled(court);
  const n = need(court);

  if (k < 4) {
    const sel = [...state.A, ...state.B];
    const waiting = state.players.filter((p) => p.st === "w").length;
    return (
      <div className="card stack" data-testid={`court-${idx}`}>
        <h3 className="court-head">
          สนาม {idx + 1}{" "}
          {k === 0 ? <span className="tag">สนามว่าง</span> : <span className="tag">มีคนค้าง {k}/4</span>}
        </h3>
        <ul className="clean court-teams">
          {court.p.map((id, i) => (
            <li key={i}>{nameOf(id)}</li>
          ))}
        </ul>
        <div className="btn-row">
          <button
            className="btn btn-primary"
            disabled={sel.length < n}
            onClick={() => dispatch({ t: "assignSel", idx, now: now() })}
          >
            ส่งลงสนาม ({sel.length}/{n})
          </button>
          <button
            className="btn"
            disabled={waiting < n}
            onClick={() => dispatch({ t: "autoSel", idx, now: now() })}
          >
            อัตโนมัติ
          </button>
          <button
            className="btn btn-quiet"
            disabled={state.courts.length <= 1 || k > 0}
            onClick={() => dispatch({ t: "delCourt", idx })}
          >
            ลบสนาม
          </button>
        </div>
      </div>
    );
  }

  if (!court.fin) {
    return (
      <div className="card stack" data-testid={`court-${idx}`}>
        <h3 className="court-head">
          สนาม {idx + 1} <span className="tag tag-accent">กำลังเล่น</span>
        </h3>
        <div className="court-teams">
          <span>
            A: {nameOf(court.p[0])} & {nameOf(court.p[1])}
          </span>
          <span>
            B: {nameOf(court.p[2])} & {nameOf(court.p[3])}
          </span>
        </div>
        <p className="timer mono">{court.t ? fmtElapsed(nowMs - Date.parse(court.t)) : "--:--"}</p>
        <div className="btn-row">
          <button className="btn btn-primary" onClick={() => dispatch({ t: "doneGame", idx })}>
            จบเกม
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card stack" data-testid={`court-${idx}`}>
      <h3 className="court-head">
        สนาม {idx + 1} <span className="tag">จบเกมแล้ว</span>
      </h3>
      <div className="btn-row">
        <button className="btn" aria-pressed={court.w === 0} onClick={() => dispatch({ t: "pickWin", idx, side: 0 })}>
          ทีม A ชนะ
        </button>
        <button className="btn" aria-pressed={court.w === 1} onClick={() => dispatch({ t: "pickWin", idx, side: 1 })}>
          ทีม B ชนะ
        </button>
      </div>
      <ul className="clean">
        {court.p.map((id, i) => {
          if (id === null) return null;
          const p = byId.get(id);
          const isLocked = p ? locked(court, p) : false;
          const out = court.out.includes(id);
          return (
            <li key={i} className="chip-row">
              <button
                className="btn btn-block grow"
                disabled={isLocked}
                aria-pressed={out}
                onClick={() => dispatch({ t: "togOut", idx, id })}
              >
                {nameOf(id)} {out ? "(ออก)" : "(อยู่ต่อ)"}
              </button>
              {isLocked && p && isVeteran(p) && <span className="tag">อยู่ครบ → ออกทันที</span>}
            </li>
          );
        })}
      </ul>
      <div className="btn-row">
        <button className="btn" onClick={() => dispatch({ t: "allOut", idx })}>
          เลือกออกทั้งหมด
        </button>
        <button className="btn" onClick={() => dispatch({ t: "noneOut", idx })}>
          อยู่ต่อทั้งหมด
        </button>
      </div>
      <button
        className="btn btn-primary btn-block"
        onClick={() => dispatch({ t: "confirmFin", idx, now: now() })}
      >
        ยืนยัน (ออก {court.out.length} เล่นต่อ {4 - court.out.length})
      </button>
    </div>
  );
}
