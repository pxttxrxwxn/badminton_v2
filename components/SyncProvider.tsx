"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { reducer as applyAction, useStore, type Action } from "@/lib/store";
import { assign as qAssign } from "@/lib/queue";
import {
  fetchSnapshot,
  isRoomClosedError,
  pushSnapshot,
  rpcAssign,
  rpcFinDone,
  subscribeSession,
} from "@/lib/sync";
import { showRoomClosed, showSyncError } from "@/lib/alert";
import { useRouter } from "next/navigation";

const Ctx = createContext<((a: Action) => void) | null>(null);

// ในห้อง sync: dispatch แล้วดันขึ้น cloud นอกห้อง: dispatch ธรรมดา
export function useSend(): (a: Action) => void {
  const send = useContext(Ctx);
  const { dispatch } = useStore();
  return send ?? dispatch;
}

// toggleSelect/toSetup/resetAll/replaceRemote เป็น local-only ไม่ต้อง push
const MUTATING = new Set<Action["t"]>([
  "addPlayers",
  "addPair",
  "removePlayer",
  "linkPair",
  "unlink",
  "setCourtCount",
  "setRule",
  "startGame",
  "assignSel",
  "autoSel",
  "unassignSlot",
  "startCourt",
  "doneGame",
  "pickWin",
  "togOut",
  "allOut",
  "noneOut",
  "confirmFin",
  "addCourt",
  "delCourt",
]);

export function SyncProvider({
  sessionId,
  children,
}: {
  sessionId: string;
  children: ReactNode;
}) {
  const { state, dispatch } = useStore();
  const router = useRouter();
  const stateRef = useRef(state);
  stateRef.current = state;
  const chainRef = useRef(Promise.resolve());
  const dirtyRef = useRef(false);
  const [toast, setToast] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [closed, setClosed] = useState(false);
  const closedShownRef = useRef(false);

  // ห้องปิด: popup อัตโนมัติครั้งเดียว กดแล้วล้างแล้วไป setup ทันที
  useEffect(() => {
    if (!closed || closedShownRef.current) return;
    closedShownRef.current = true;
    void showRoomClosed("ห้องนี้ปิดแล้ว เข้าไม่ได้").then(() => {
      dispatch({ t: "resetAll" });
      router.push("/setup");
    });
  }, [closed, dispatch, router]);

  // เปิดห้องครั้งแรก: มีข้อมูลแล้วดึง ไม่มีสร้างใหม่ แล้ว subscribe
  useEffect(() => {
    let alive = true;
    let unsub = () => {};
    (async () => {
      try {
        const remote = await fetchSnapshot(sessionId);
        if (!alive) return;
        if (remote) dispatch({ t: "replaceRemote", snap: remote });
        else await pushSnapshot(sessionId, stateRef.current);
      } catch (e) {
        if (!alive) return;
        if (isRoomClosedError(e)) {
          setClosed(true);
          return;
        }
        setToast("เชื่อมต่อห้องไม่สำเร็จ");
        void showSyncError("เชื่อมต่อห้องไม่สำเร็จ");
      }
      if (!alive) return;
      setReady(true);
      unsub = subscribeSession(
        sessionId,
        (snap) => dispatch({ t: "replaceRemote", snap }),
        () => {
          if (alive) setClosed(true);
        },
      );
    })();
    return () => {
      alive = false;
      unsub();
    };
  }, [sessionId, dispatch]);

  // กลับออนไลน์แล้วส่งของที่ค้าง
  useEffect(() => {
    const onOnline = () => {
      if (!dirtyRef.current) return;
      dirtyRef.current = false;
      pushSnapshot(sessionId, stateRef.current).catch(() => {
        dirtyRef.current = true;
      });
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [sessionId]);

  const send = useCallback(
    (a: Action) => {
      if (closed) return;
      const before = stateRef.current;
      const next = applyAction(before, a);
      dispatch(a);
      if (!MUTATING.has(a.t)) return;
      // ต่อคิวกันทีละตัว กัน push สลับลำดับ
      chainRef.current = chainRef.current.then(async () => {
        try {
          if (a.t === "assignSel") {
            const court = before.courts[a.idx];
            if (!court) return;
            const sel = [...before.A, ...before.B];
            const r = qAssign(court, before.players, sel, before.cfg.rule, a.now);
            if (r.court === court) return;
            const res = await rpcAssign(sessionId, a.idx, sel, r.court.p, before.cfg.rule, a.now);
            if (!res.ok) {
              if (res.reason === "room_closed") {
                setClosed(true);
                return;
              }
              throw new Error(res.reason ?? "conflict");
            }
          } else if (a.t === "confirmFin") {
            const court = before.courts[a.idx];
            if (!court) return;
            const res = await rpcFinDone(sessionId, a.idx, court.out, a.now);
            if (!res.ok) {
              if (res.reason === "room_closed") {
                setClosed(true);
                return;
              }
              throw new Error(res.reason ?? "conflict");
            }
          } else {
            await pushSnapshot(sessionId, next);
          }
        } catch (e) {
          if (isRoomClosedError(e)) {
            setClosed(true);
            return;
          }
          if (!navigator.onLine) {
            dirtyRef.current = true;
            setToast("ออฟไลน์ เก็บไว้ส่งตอนต่อเน็ต");
          } else {
            setToast("ข้อมูลเปลี่ยนแล้ว ลองอีกครั้ง");
            void showSyncError("ข้อมูลเปลี่ยนแล้ว ลองอีกครั้ง");
            try {
              const s = await fetchSnapshot(sessionId);
              if (s) dispatch({ t: "replaceRemote", snap: s });
            } catch {
              // toast แสดงแล้ว ไม่ต้องทำเพิ่ม
            }
          }
          setTimeout(() => setToast(null), 3000);
        }
      });
    },
    [sessionId, dispatch, closed],
  );

  if (closed) {
    return (
      <main className="page">
        <div className="card stack" role="alert">
          <p className="head-stats">ห้องนี้ปิดแล้ว เข้าไม่ได้</p>
          <button
            className="btn btn-primary"
            onClick={() => {
              dispatch({ t: "resetAll" });
              router.push("/setup");
            }}
          >
            กลับไปหน้า setup
          </button>
        </div>
      </main>
    );
  }

  return (
    <Ctx.Provider value={send}>
      {!ready && <p>กำลังเชื่อมต่อห้อง…</p>}
      {children}
      {toast && <p role="alert">{toast}</p>}
    </Ctx.Provider>
  );
}
