"use client";

import { useState } from "react";
import { parseBulkNames } from "@/lib/names";

type Mode = "single" | "bulk";

interface AddBarProps {
  onAdd: (names: string[]) => void;
  onAddPair?: (pair: [string, string]) => void;
  /** "tabs" = เลือกทีละคน/หลายคนได้ (หน้า setup), "bulkOnly" = หลายคนอย่างเดียว (หน้าคิว) */
  variant?: "tabs" | "bulkOnly";
}

function BulkForm({ onAdd }: { onAdd: (names: string[]) => void }) {
  const [raw, setRaw] = useState("");
  const names = parseBulkNames(raw);
  const submit = () => {
    if (names.length === 0) return;
    onAdd(names);
    setRaw("");
  };
  return (
    <div className="stack-tight">
      <textarea
        id="bulk-names"
        className="input"
        aria-label="รายชื่อผู้เล่น"
        rows={3}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder="วางรายชื่อหลายคน เช่น A, B, C หรือบรรทัดละชื่อ"
      />
      <div className="chip-row">
        <button className="btn btn-primary" onClick={submit} disabled={names.length === 0}>
          เพิ่ม{names.length > 0 ? ` ${names.length} คน` : ""}
        </button>
        {names.length > 0 && <span className="meta">Ctrl+Enter เพื่อเพิ่ม</span>}
      </div>
    </div>
  );
}

function SingleForm({
  onAdd,
  onAddPair,
}: {
  onAdd: (names: string[]) => void;
  onAddPair?: (pair: [string, string]) => void;
}) {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const submit = () => {
    const names = [a.trim(), b.trim()].filter((n) => n.length > 0);
    if (names.length === 0) return;
    if (names.length === 2 && onAddPair) {
      onAddPair([names[0], names[1]]);
    } else {
      onAdd(names);
    }
    setA("");
    setB("");
  };
  return (
    <div className="input-row">
      <input
        className="input"
        aria-label="ชื่อผู้เล่นเดี่ยว"
        value={a}
        onChange={(e) => setA(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
        }}
        placeholder="ชื่อผู้เล่น (เดี่ยว)"
      />
      <input
        className="input"
        aria-label="ชื่อคู่"
        value={b}
        onChange={(e) => setB(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
        }}
        placeholder="ชื่อคู่ (ถ้ามาเป็นคู่)"
      />
      <button className="btn btn-primary" onClick={submit}>
        เพิ่ม
      </button>
    </div>
  );
}

export default function AddBar({ onAdd, onAddPair, variant = "tabs" }: AddBarProps) {
  const [mode, setMode] = useState<Mode>("single");

  if (variant === "bulkOnly") {
    return (
      <div className="stack-tight">
        <label className="sec" htmlFor="bulk-names">
          เพิ่มชื่อ (ทีละหลายคนได้)
        </label>
        <BulkForm onAdd={onAdd} />
      </div>
    );
  }

  return (
    <div className="stack-tight">
      <div className="btn-row" role="tablist" aria-label="วิธีเพิ่มชื่อ">
        <button
          className="btn"
          role="tab"
          aria-selected={mode === "single"}
          aria-pressed={mode === "single"}
          onClick={() => setMode("single")}
        >
          ทีละคน
        </button>
        <button
          className="btn"
          role="tab"
          aria-selected={mode === "bulk"}
          aria-pressed={mode === "bulk"}
          onClick={() => setMode("bulk")}
        >
          หลายคน
        </button>
      </div>
      {mode === "single" ? (
        <SingleForm onAdd={onAdd} onAddPair={onAddPair} />
      ) : (
        <BulkForm onAdd={onAdd} />
      )}
    </div>
  );
}
