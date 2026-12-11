"use client";

import type { Rule } from "@/lib/types";

const OPTS: { v: Rule; title: string; desc: string }[] = [
  { v: "busy", title: "คนเยอะ (ออก 4)", desc: "จบเซตออกทั้ง 4 เรียก 4 ใหม่ (1 เซต)" },
  { v: "pair", title: "คู่ประจำ (ออก 2)", desc: "เกมแรกแพ้ออก ถัดไปคู่ครบ 2 เซตออก อยู่ต่อเสมอไม่สนผล" },
];

export default function RuleCard({
  rule,
  onChange,
}: {
  rule: Rule;
  onChange: (r: Rule) => void;
}) {
  return (
    <div className="rule-opts">
      {OPTS.map((o) => (
        <button
          key={o.v}
          className="btn btn-block"
          aria-pressed={rule === o.v}
          onClick={() => onChange(o.v)}
        >
          <strong>{o.title}</strong>
          <span className="meta">{o.desc}</span>
        </button>
      ))}
    </div>
  );
}
