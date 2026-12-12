"use client";

import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { hasEnv } from "@/lib/supabase";
import { fetchSnapshot, isRoomClosedError } from "@/lib/sync";
import { showJoinError, showRoomClosed } from "@/lib/alert";
import type { RemoteSnap } from "@/lib/store";
import { useStore } from "@/lib/store";
import PlayScreen from "@/components/PlayScreen";

export default function JoinPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const router = useRouter();
  const { dispatch } = useStore();
  const [snap, setSnap] = useState<RemoteSnap | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [entered, setEntered] = useState(false);
  const shownRef = useRef<string | null>(null);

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

  useEffect(() => {
    if (!err || shownRef.current === err) return;
    shownRef.current = err;
    if (err === "ห้องนี้ปิดแล้ว เข้าไม่ได้")
      void showRoomClosed(err).then(() => {
        dispatch({ t: "resetAll" });
        router.push("/setup");
      });
    else void showJoinError(err);
  }, [err, dispatch, router]);

  if (entered) return <PlayScreen sessionId={sessionId} />;

  return (
    <main className="page">
      <h1 className="page-title">เข้าห้อง {sessionId}</h1>
      {err && (
        <div className="card stack" role="alert">
          <p className="head-stats">{err}</p>
          <button className="btn btn-primary" onClick={() => router.push("/setup")}>
            กลับไปหน้า setup
          </button>
        </div>
      )}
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
