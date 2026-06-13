"use client";

import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { getBackendUrl } from "@/lib/backend-url";

const backend = getBackendUrl();
const socket = io(backend, { autoConnect: true });

type LiveEvent = {
  type: string;
  user: string;
  giftName?: string;
  iconUrl?: string;
  repeatCount?: number;
  count?: number;
  comment?: string;
  ts: number;
};

type ToastKind = "gift" | "follow" | "like" | "share" | "comment" | "member" | "viewer" | "overlay";

type Toast = {
  id: number;
  kind: ToastKind;
  title: string;
  body?: string;
  iconUrl?: string;
  color: string;
  durationMs: number;
};

const ICONS: Record<ToastKind, string> = {
  gift: "🎁",
  follow: "👤",
  like: "❤️",
  share: "🔁",
  comment: "💬",
  member: "🚪",
  viewer: "👀",
  overlay: "✨",
};

const COLORS: Record<ToastKind, string> = {
  gift: "#f472b6",
  follow: "#22d3ee",
  like: "#fb7185",
  share: "#a855f7",
  comment: "#38bdf8",
  member: "#34d399",
  viewer: "#fbbf24",
  overlay: "#22d3ee",
};

let idSeq = 0;

export default function AlertPage() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const pushToast = (t: Omit<Toast, "id">) => {
    const id = ++idSeq;
    setToasts((prev) => [...prev, { ...t, id }].slice(-5));
    const timer = setTimeout(() => {
      setToasts((prev) => prev.filter((p) => p.id !== id));
      timers.current.delete(id);
    }, t.durationMs);
    timers.current.set(id, timer);
  };

  useEffect(() => {
    const onEvent = (event: LiveEvent) => {
      const kind: ToastKind =
        (event.type as ToastKind) in COLORS ? (event.type as ToastKind) : "overlay";
      let title = event.user || "Someone";
      let body: string | undefined;
      if (event.type === "gift" && event.giftName) {
        body = `${event.giftName} × ${event.repeatCount || 1}`;
      } else if (event.type === "follow") {
        body = "เริ่มติดตาม";
      } else if (event.type === "like") {
        body = `กดไลก์ × ${event.count || 1}`;
      } else if (event.type === "share") {
        body = "แชร์ไลฟ์";
      } else if (event.type === "comment" && event.comment) {
        body = event.comment;
      } else if (event.type === "member") {
        body = "เข้าห้อง";
      } else {
        title = event.user || event.type;
      }
      pushToast({
        kind,
        title,
        body,
        iconUrl: event.iconUrl,
        color: COLORS[kind] || "#22d3ee",
        durationMs: 3200,
      });
    };

    const onOverlayText = ({
      text,
      durationMs,
      color,
    }: {
      text: string;
      durationMs?: number;
      color?: string;
    }) => {
      pushToast({
        kind: "overlay",
        title: text,
        color: color || "#22d3ee",
        durationMs: Math.max(800, Number(durationMs || 2800)),
      });
    };

    socket.on("liveEvent", onEvent);
    socket.on("overlayText", onOverlayText);
    const liveTimers = timers.current;
    return () => {
      socket.off("liveEvent", onEvent);
      socket.off("overlayText", onOverlayText);
      liveTimers.forEach((t) => clearTimeout(t));
      liveTimers.clear();
    };
  }, []);

  // Viewer-count broadcasts spam every few seconds — keep them out.
  const visible = toasts.filter((t) => t.kind !== "viewer");

  return (
    <main className="flex min-h-screen items-end justify-center bg-transparent p-8 sm:p-12">
      <div className="flex w-full max-w-md flex-col-reverse gap-3">
        {visible.map((t) => (
          <div
            key={t.id}
            className="lf-anim-slide-up flex items-center gap-3 rounded-2xl px-4 py-3 text-white shadow-2xl"
            style={{
              background:
                "linear-gradient(135deg, rgba(15,23,42,0.92) 0%, rgba(15,23,42,0.78) 100%)",
              border: `1px solid ${t.color}66`,
              boxShadow: `0 14px 40px -10px ${t.color}66, 0 0 0 1px ${t.color}33 inset`,
              backdropFilter: "blur(14px) saturate(140%)",
              WebkitBackdropFilter: "blur(14px) saturate(140%)",
            }}
          >
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl"
              style={{
                background: `linear-gradient(135deg, ${t.color}44, ${t.color}22)`,
                border: `1px solid ${t.color}55`,
                boxShadow: `0 0 22px -2px ${t.color}aa`,
              }}
            >
              {t.iconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.iconUrl} alt="" className="h-9 w-9 object-contain" />
              ) : (
                <span>{ICONS[t.kind]}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div
                className="text-[10px] font-bold uppercase tracking-[0.18em]"
                style={{ color: t.color }}
              >
                {t.kind === "overlay" ? "ALERT" : t.kind}
              </div>
              <div className="truncate text-base font-bold">{t.title}</div>
              {t.body && (
                <div className="truncate text-sm text-white/80">{t.body}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
