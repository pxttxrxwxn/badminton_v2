"use client";

import { useStore } from "@/lib/store";
import PlayScreen from "@/components/PlayScreen";

export default function PlayPage() {
  const { state } = useStore();
  return <PlayScreen sessionId={state.sessionId || null} />;
}
