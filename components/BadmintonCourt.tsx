"use client";

import { useState } from "react";

interface Props {
  top: (number | null)[];
  bottom: (number | null)[];
  nameOf: (id: number | null) => string;
  swappable: boolean;
  onSwap: (from: number, to: number) => void;
  topLabel?: string;
  bottomLabel?: string;
}

function Slot({
  id,
  index,
  name,
  active,
  swappable,
  onPick,
  onDropSlot,
}: {
  id: number | null;
  index: number;
  name: string;
  active: boolean;
  swappable: boolean;
  onPick: (i: number) => void;
  onDropSlot: (from: number, to: number) => void;
}) {
  const empty = id === null;
  return (
    <div
      role={swappable ? "button" : undefined}
      tabIndex={swappable ? 0 : undefined}
      aria-label={empty ? `ว่าง ${index + 1}` : name}
      draggable={swappable && !empty}
      onDragStart={(e) => {
        if (!swappable || empty) return;
        e.dataTransfer.setData("text/plain", String(index));
      }}
      onDragOver={(e) => {
        if (swappable) e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        const from = Number(e.dataTransfer.getData("text/plain"));
        if (Number.isInteger(from)) onDropSlot(from, index);
      }}
      onClick={() => swappable && onPick(index)}
      onKeyDown={(e) => {
        if (swappable && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onPick(index);
        }
      }}
      className={`bc-slot${empty ? " is-empty" : ""}${active ? " is-picked" : ""}${swappable && !empty ? " can-drag" : ""}`}
    >
      {empty ? (
        <span className="bc-slot-name">ว่าง</span>
      ) : (
        <span className="bc-slot-name">{name}</span>
      )}
    </div>
  );
}

export default function BadmintonCourt({
  top,
  bottom,
  nameOf,
  swappable,
  onSwap,
  topLabel = "ทีม A",
  bottomLabel = "ทีม B",
}: Props) {
  const [picked, setPicked] = useState<number | null>(null);

  const pick = (i: number) => {
    if (!swappable) return;
    if (picked === null) {
      setPicked(i);
      return;
    }
    if (picked !== i) onSwap(picked, i);
    setPicked(null);
  };

  const drop = (from: number, to: number) => {
    setPicked(null);
    if (from !== to) onSwap(from, to);
  };

  const ids: (number | null)[] = [...top.slice(0, 2), ...bottom.slice(0, 2)];
  const slotPos = [0, 1, 2, 3];

  return (
    <div className="bc-wrap">
      <p className="bc-team bc-top">{topLabel}</p>
      <div className="bc" aria-hidden={false}>
        <div className="bc-half">
          {[0, 1].map((s) => (
            <Slot
              key={slotPos[s]}
              id={ids[slotPos[s]]}
              index={slotPos[s]}
              name={nameOf(ids[slotPos[s]])}
              active={picked === slotPos[s]}
              swappable={swappable}
              onPick={pick}
              onDropSlot={drop}
            />
          ))}
        </div>
        <div className="bc-net" aria-hidden="true" />
        <div className="bc-half">
          {[2, 3].map((s) => (
            <Slot
              key={slotPos[s]}
              id={ids[slotPos[s]]}
              index={slotPos[s]}
              name={nameOf(ids[slotPos[s]])}
              active={picked === slotPos[s]}
              swappable={swappable}
              onPick={pick}
              onDropSlot={drop}
            />
          ))}
        </div>
        <svg className="bc-lines" viewBox="0 0 610 1340" preserveAspectRatio="none" aria-hidden="true">
          <rect x="8" y="8" width="594" height="1324" />
          <path d="M46 8V1332 M564 8V1332 M305 8V472 M305 868V1332 M8 472H602 M8 868H602 M8 76H602 M8 1264H602" />
        </svg>
      </div>
      <p className="bc-team bc-bottom">{bottomLabel}</p>
      {swappable && (
        <p className="meta bc-hint">ลากสลับคู่ หรือแตะ 2 ช่องเพื่อสลับ</p>
      )}
    </div>
  );
}
