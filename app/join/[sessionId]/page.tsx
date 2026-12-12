"use client";

import { use, useEffect, useState } from "react";
import { hasEnv } from "@/lib/supabase";
import { fetchSnapshot, isRoomClosedError } from "@/lib/sync";
import type { RemoteSnap } from "@/lib/store";
import PlayScreen from "@/components/PlayScreen";

export default function JoinPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const [snap, setSnap] = useState<RemoteSnap | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!hasEnv()) {
      setErr("เครื่องนี้ยังไม่ได้ตั้งค่า Supabase");
      return;
    }
    fetchSnapshot(sessionId)
      .then((s) => {
        if (s) setSnap(s);
        else setErr(`ไม่พบห้อง ${sessionId} ตรวจลิงก์อีกครั้ง`);
      })
      .catch((e) => {
        if (isRoomClosedError(e)) setErr("ห้องนี้ปิดแล้ว เข้าไม่ได้");
        else setErr("ดึงข้อมูลห้องไม่สำเร็จ ตรวจเน็ตอีกครั้ง");
      });
  }, [sessionId]);

  if (entered) return <PlayScreen sessionId={sessionId} />;
  return (
    <main className="page">
      <h1 className="page-title">เข้าห้อง {sessionId}</h1>
      {err && <p>{err}</p>}
      {!err && !snap && <p className="meta">กำลังโหลดข้อมูลห้อง…</p>}
      {snap && (
        <div className="card stack">
          <p className="head-stats">
            ผู้เล่น {snap.players.length} คน · สนาม {snap.courts.length} · โหมด{" "}
            {snap.cfg.rule === "busy" ? "คนเยอะ (ออก 4)" : "คู่ประจำ (ออก 2)"}
          </p>
          <button className="btn btn-primary" onClick={() => setEntered(true)}>
            เข้าห้อง
          </button>
        </div>
      )}
    </main>
  );
}
