"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { hasEnv } from "@/lib/supabase";
import { closeRoom, isRoomClosedError } from "@/lib/sync";
import { confirmCloseRoom, showCloseFailed } from "@/lib/alert";
import { MAX_COURTS } from "@/lib/types";
import { SyncProvider, useSend } from "@/components/SyncProvider";
import CourtCard from "@/components/CourtCard";
import NextUp from "@/components/NextUp";
import QueueList from "@/components/QueueList";
import RuleCard from "@/components/RuleCard";
import ShareModal from "@/components/ShareModal";
import TeamTray from "@/components/TeamTray";

function PlayBody({ sessionId }: { sessionId: string | null }) {
  const { state } = useStore();
  const dispatch = useSend();
  const router = useRouter();
  const [share, setShare] = useState(false);
  const playing = state.players.filter((p) => p.st === "p").length;
  const waiting = state.players.filter((p) => p.st === "w").length;

  const reset = async () => {
    if (!(await confirmCloseRoom())) return;
    if (sessionId && hasEnv()) {
      try {
        await closeRoom(sessionId);
      } catch (e) {
        if (!isRoomClosedError(e)) {
          await showCloseFailed();
          return;
        }
      }
    }
    dispatch({ t: "resetAll" });
    router.push("/setup");
  };

  return (
    <main className="page">
      <header className="page-head">
        <p className="head-stats">
          กำลังเล่น {playing} · รอคิว {waiting} · ทั้งหมด {state.players.length} · โหมด{" "}
          {state.cfg.rule === "busy" ? "คนเยอะ (ออก 4)" : "คู่ประจำ (ออก 2)"}
        </p>
        <div className="btn-row">
          <button
            className="btn"
            onClick={() => {
              dispatch({ t: "toSetup" });
              router.push("/setup");
            }}
          >
            แก้ไขรายชื่อ
          </button>
          <button className="btn btn-danger" onClick={reset}>
            ปิดห้อง
          </button>
          {sessionId && hasEnv() && (
            <button className="btn btn-primary" onClick={() => setShare(true)}>
              แชร์ห้อง
            </button>
          )}
        </div>
      </header>
      {share && sessionId && (
        <ShareModal sessionId={sessionId} onClose={() => setShare(false)} />
      )}
      <RuleCard rule={state.cfg.rule} onChange={(rule) => dispatch({ t: "setRule", rule })} />
      <NextUp />
      <div className="grid-courts">
        {state.courts.map((_, i) => (
          <CourtCard key={i} idx={i} />
        ))}
      </div>
      {state.courts.length < MAX_COURTS && (
        <button className="btn" onClick={() => dispatch({ t: "addCourt" })}>
          เพิ่มสนาม
        </button>
      )}
      <TeamTray />
      <QueueList />
    </main>
  );
}

export default function PlayScreen({ sessionId }: { sessionId: string | null }) {
  const { state } = useStore();
  const router = useRouter();
  useEffect(() => {
    if (!sessionId && state.players.length === 0) router.push("/setup");
  }, [sessionId, state.players.length, router]);
  if (!sessionId && state.players.length === 0) {
    return (
      <main className="page">
        <p className="meta">ยังไม่มีรายชื่อ กลับไปหน้าตั้งค่า…</p>
      </main>
    );
  }
  if (sessionId && hasEnv()) {
    return (
      <SyncProvider sessionId={sessionId}>
        <PlayBody sessionId={sessionId} />
      </SyncProvider>
    );
  }
  return <PlayBody sessionId={sessionId} />;
}
