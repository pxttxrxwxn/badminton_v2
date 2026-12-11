"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";

export default function ShareModal({
  sessionId,
  onClose,
}: {
  sessionId: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const url =
    typeof window !== "undefined"
      ? `${window.location.origin}/join/${sessionId}`
      : `/join/${sessionId}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="modal-backdrop" role="dialog" aria-label="แชร์ห้อง">
      <div className="modal">
        <h2>แชร์ห้อง {sessionId}</h2>
        <QRCodeSVG value={url} size={200} />
        <p>{url}</p>
        <div className="btn-row">
          <button className="btn btn-primary" onClick={copy}>
            {copied ? "คัดลอกแล้ว" : "คัดลอกลิงก์"}
          </button>
          <button className="btn" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
