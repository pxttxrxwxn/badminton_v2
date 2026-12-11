"use client";

import { useState } from "react";

export default function AddBar({ onAdd }: { onAdd: (names: string[]) => void }) {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const submit = () => {
    const names = [a.trim(), b.trim()].filter((n) => n.length > 0);
    if (names.length === 0) return;
    onAdd(names);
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
