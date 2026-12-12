"use client";

import { useStore } from "@/lib/store";
import { useSend } from "@/components/SyncProvider";
import { filled, isVeteran, locked, need, totalWait } from "@/lib/queue";
import { fmtElapsed } from "@/lib/format";
import { useNow } from "./useNow";
import BadmintonCourt from "./BadmintonCourt";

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
  const top = [court.p[0], court.p[1]];
  const bottom = [court.p[2], court.p[3]];

  if (k < 4) {
    const sel = [...state.A, ...state.B];
    const waiting = state.players.filter((p) => p.st === "w").length;
    return (
      <div className="card stack" data-testid={`court-${idx}`}>
        <h3 className="court-head">
          สนาม {idx + 1}{" "}
          {k === 0 ? <span className="tag">สนามว่าง</span> : <span className="tag">มีคนค้าง {k}/4</span>}
        </h3>
        <BadmintonCourt
          top={top}
          bottom={bottom}
          nameOf={nameOf}
          swappable={k > 0}
          onSwap={(from, to) => dispatch({ t: "swapCourt", idx, from, to })}
        />
        {k > 0 && (
          <div className="pick-grid">
            {court.p.map((id) => {
              if (id === null) return null;
              const p = byId.get(id);
              return (
                <span key={id} className="btn tray-chip">
                  <span aria-hidden="true">
                    {nameOf(id)}{" "}
                    {p && <span className="meta mono">{fmtElapsed(totalWait(p, nowMs))}</span>}
                  </span>
                  <button
                    className="tray-x"
                    aria-label={`เอาออก ${nameOf(id)}`}
                    onClick={() => dispatch({ t: "unassignSlot", idx, id, now: now() })}
                  >
                    เอาออก
                  </button>
                </span>
              );
            })}
          </div>
        )}
        <div className="btn-row">
          <button
            className="btn btn-primary"
            disabled={sel.length !== n}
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
    if (court.t === null) {
      return (
        <div className="card stack" data-testid={`court-${idx}`}>
          <h3 className="court-head">
            สนาม {idx + 1} <span className="tag">รอเริ่มเกม</span>
          </h3>
          <BadmintonCourt
            top={top}
            bottom={bottom}
            nameOf={nameOf}
            swappable
            onSwap={(from, to) => dispatch({ t: "swapCourt", idx, from, to })}
          />
          <div className="pick-grid">
            {court.p.map((id) => {
              if (id === null) return null;
              return (
                <span key={id} className="btn tray-chip">
                  <span aria-hidden="true">{nameOf(id)}</span>
                  <button
                    className="tray-x"
                    aria-label={`เอาออก ${nameOf(id)}`}
                    onClick={() => dispatch({ t: "unassignSlot", idx, id, now: now() })}
                  >
                    เอาออก
                  </button>
                </span>
              );
            })}
          </div>
          <div className="btn-row">
            <button
              className="btn btn-primary"
              onClick={() => dispatch({ t: "startCourt", idx, now: now() })}
            >
              เริ่มเกม
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="card stack" data-testid={`court-${idx}`}>
        <h3 className="court-head">
          สนาม {idx + 1} <span className="tag tag-accent">กำลังเล่น</span>
        </h3>
        <BadmintonCourt
          top={top}
          bottom={bottom}
          nameOf={nameOf}
          swappable={false}
          onSwap={() => {}}
        />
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
    <div className="card stack court-fin" data-testid={`court-${idx}`}>
      <h3 className="court-head">
        สนาม {idx + 1} <span className="tag">จบเกมแล้ว</span>
      </h3>
      <BadmintonCourt
        top={top}
        bottom={bottom}
        nameOf={nameOf}
        swappable={false}
        onSwap={() => {}}
      />
      <div className="btn-row">
        <button className="btn" aria-pressed={court.w === 0} onClick={() => dispatch({ t: "pickWin", idx, side: 0 })}>
          ทีม A ชนะ
        </button>
        <button className="btn" aria-pressed={court.w === 1} onClick={() => dispatch({ t: "pickWin", idx, side: 1 })}>
          ทีม B ชนะ
        </button>
      </div>
      <div className="pick-grid">
        {court.p.map((id, i) => {
          if (id === null) return null;
          const p = byId.get(id);
          const isLocked = p ? locked(court, p) : false;
          const out = court.out.includes(id);
          return (
            <span key={i} className="pick-cell">
              <button
                className={`btn tray-chip${out ? " is-picked" : ""}`}
                disabled={isLocked}
                aria-pressed={out}
                onClick={() => dispatch({ t: "togOut", idx, id })}
              >
                {nameOf(id)} {out ? "(ออก)" : "(อยู่ต่อ)"}
              </button>
              {isLocked && p && isVeteran(p) && <span className="tag">อยู่ครบ → ออกทันที</span>}
            </span>
          );
        })}
      </div>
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
