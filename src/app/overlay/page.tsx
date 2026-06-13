"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { getBackendUrl } from "@/lib/backend-url";

const backend = getBackendUrl();
const socket = io(backend, { autoConnect: true });

type LiveEvent = {
  type: string;
  user: string;
  ts: number;
  giftName?: string;
  iconUrl?: string;
  repeatCount?: number;
  comment?: string;
};

type OverlaySettings = {
  queueSize?: number;
  showBackground?: boolean;
  backgroundColor?: string;
  opacity?: number;
};

const KIND_META: Record<
  string,
  { icon: string; color: string; label: string }
> = {
  gift: { icon: "🎁", color: "#f472b6", label: "Gift" },
  like: { icon: "❤️", color: "#fb7185", label: "Like" },
  follow: { icon: "👤", color: "#22d3ee", label: "Follow" },
  comment: { icon: "💬", color: "#38bdf8", label: "Comment" },
  share: { icon: "🔁", color: "#a855f7", label: "Share" },
  member: { icon: "🚪", color: "#34d399", label: "Joined" },
  viewer: { icon: "👀", color: "#fbbf24", label: "Viewers" },
};

export default function OverlayPage() {
  const [items, setItems] = useState<LiveEvent[]>([]);
  const [settings, setSettings] = useState<OverlaySettings>({
    queueSize: 5,
    showBackground: false,
    backgroundColor: "#1A1A28",
    opacity: 80,
  });
  const [bannerText, setBannerText] = useState<{ text: string; color: string; until: number } | null>(null);
  const [animationName, setAnimationName] = useState<string | null>(null);
  const queueSizeRef = useRef(5);

  useEffect(() => {
    queueSizeRef.current = Number(settings.queueSize) || 5;
  }, [settings.queueSize]);

  useEffect(() => {
    const onEvent = (event: LiveEvent) => {
      const q = queueSizeRef.current;
      // Skip viewer-room broadcasts (they spam every few seconds).
      if (event.type === "viewer" && event.user === "room") return;
      setItems((prev) => [event, ...prev].slice(0, q));
    };
    const onConfig = (cfg: { overlaySettings?: OverlaySettings }) => {
      const o = cfg?.overlaySettings;
      if (o) setSettings((prev) => ({ ...prev, ...o }));
    };
    const onSound = ({ url, volume }: { url: string; volume?: number }) => {
      try {
        const audio = new Audio(`${backend}${url}`);
        audio.volume = Number.isFinite(volume) ? Math.max(0, Math.min(1, Number(volume))) : 1;
        void audio.play();
      } catch {
        /* autoplay blocked etc. */
      }
    };
    const onText = ({
      text,
      durationMs,
      color,
    }: {
      text: string;
      durationMs?: number;
      color?: string;
    }) => {
      setBannerText({
        text,
        color: color || "#22d3ee",
        until: Date.now() + Math.max(800, Number(durationMs || 2800)),
      });
    };
    const onAnim = ({ name }: { name: string }) => {
      setAnimationName(name);
      setTimeout(() => setAnimationName(null), 1200);
    };

    socket.on("liveEvent", onEvent);
    socket.on("config", onConfig);
    socket.on("playSound", onSound);
    socket.on("overlayText", onText);
    socket.on("overlayAnimation", onAnim);

    fetch(`${backend}/api/config`)
      .then((res) => res.json())
      .then((cfg) => {
        const o = cfg?.overlaySettings;
        if (o) setSettings((prev) => ({ ...prev, ...o }));
      });
    return () => {
      socket.off("liveEvent", onEvent);
      socket.off("config", onConfig);
      socket.off("playSound", onSound);
      socket.off("overlayText", onText);
      socket.off("overlayAnimation", onAnim);
    };
  }, []);

  // Clear banner once expired (deferred so we never setState synchronously
  // inside the effect body).
  useEffect(() => {
    if (!bannerText) return;
    const ms = Math.max(0, bannerText.until - Date.now());
    const id = setTimeout(() => setBannerText(null), ms);
    return () => clearTimeout(id);
  }, [bannerText]);

  const showBg = Boolean(settings.showBackground);
  const opacityPct = Number(settings.opacity ?? 80);
  const bgColor = String(settings.backgroundColor || "#1A1A28");
  const queueLimit = Number(settings.queueSize) || 5;
  const visibleItems = useMemo(() => items.slice(0, queueLimit), [items, queueLimit]);

  return (
    <main
      className={[
        "relative min-h-screen",
        animationName === "shake" ? "lf-anim-shake" : "",
      ].join(" ")}
    >
      {showBg && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            backgroundColor: bgColor,
            opacity: Math.min(100, Math.max(0, opacityPct)) / 100,
          }}
        />
      )}

      <div className="relative p-5">
        <div className="max-w-md space-y-2">
          {visibleItems.map((event, i) => {
            const meta = KIND_META[event.type] || {
              icon: "✨",
              color: "#94a3b8",
              label: event.type,
            };
            return (
              <div
                key={`${event.ts}-${i}`}
                className="lf-anim-slide-up flex items-center gap-3 rounded-2xl px-3 py-2.5 text-white shadow-2xl"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(15,23,42,0.92) 0%, rgba(15,23,42,0.78) 100%)",
                  border: `1px solid ${meta.color}55`,
                  boxShadow: `0 12px 40px -16px ${meta.color}aa, 0 0 0 1px ${meta.color}22 inset`,
                  backdropFilter: "blur(14px) saturate(140%)",
                  WebkitBackdropFilter: "blur(14px) saturate(140%)",
                }}
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl"
                  style={{
                    background: `linear-gradient(135deg, ${meta.color}44, ${meta.color}22)`,
                    border: `1px solid ${meta.color}55`,
                    boxShadow: `0 0 18px -2px ${meta.color}aa`,
                  }}
                >
                  {event.iconUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={event.iconUrl} alt="" className="h-8 w-8 object-contain" />
                  ) : (
                    <span>{meta.icon}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="text-[10px] font-bold uppercase tracking-[0.18em]"
                    style={{ color: meta.color }}
                  >
                    {meta.label}
                  </div>
                  <div className="truncate text-sm font-bold">
                    {event.user}
                    {event.giftName ? (
                      <span className="font-normal text-white/80">
                        {" "}sent <span className="font-bold">{event.giftName}</span> × {event.repeatCount || 1}
                      </span>
                    ) : null}
                    {event.comment ? (
                      <span className="font-normal text-white/80">: {event.comment}</span>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Overlay banner text */}
      {bannerText && (
        <div className="pointer-events-none fixed inset-x-0 top-10 flex justify-center">
          <div
            className="lf-anim-slide-up rounded-2xl px-6 py-3 text-2xl font-black tracking-tight text-white shadow-2xl"
            style={{
              background: "rgba(10,14,30,0.7)",
              border: `1px solid ${bannerText.color}66`,
              boxShadow: `0 0 28px ${bannerText.color}aa, 0 0 0 1px ${bannerText.color}33 inset`,
              backdropFilter: "blur(14px) saturate(140%)",
              WebkitBackdropFilter: "blur(14px) saturate(140%)",
              color: bannerText.color,
              textShadow: `0 0 14px ${bannerText.color}`,
            }}
          >
            {bannerText.text}
          </div>
        </div>
      )}

      {/* Animation effects */}
      {animationName === "confetti" && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          {Array.from({ length: 32 }, (_, i) => {
            const colors = ["#22d3ee", "#a855f7", "#f472b6", "#fbbf24", "#34d399"];
            const c = colors[i % colors.length];
            return (
              <span
                key={i}
                className="lf-anim-confetti absolute top-10 size-2 rounded-sm"
                style={
                  {
                    left: `${(i * 53) % 100}%`,
                    background: c,
                    ["--cx" as string]: `${((i * 17) % 80) - 40}px`,
                    animationDelay: `${(i % 5) * 80}ms`,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>
      )}
      {animationName === "glow" && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(34,211,238,0.25), transparent 60%)",
            animation: "lf-pulse-ring 700ms ease-out",
          }}
        />
      )}
    </main>
  );
}
