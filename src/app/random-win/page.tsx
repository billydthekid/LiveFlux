"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { getBackendUrl } from "@/lib/backend-url";
import { useUploadedFontFaces, type UploadedFontMeta } from "@/lib/fonts";

type RandomWinSettings = {
  poolMax: number;
  title: string;
  subtitle: string;
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing: string;
  textColor: string;
  panelBg: string;
  accentColor: string;
  spinMs: number;
  hideWinnerAfterMs: number;
  showPoolCount: boolean;
};

const defaultRw: RandomWinSettings = {
  poolMax: 400,
  title: "สุ่มผู้ชนะ",
  subtitle: "",
  fontFamily: "Inter, system-ui, sans-serif",
  fontSize: 56,
  lineHeight: 1.12,
  letterSpacing: "0.02em",
  textColor: "#f8fafc",
  panelBg: "rgba(10, 14, 30, 0.65)",
  accentColor: "#22d3ee",
  spinMs: 3200,
  hideWinnerAfterMs: 0,
  showPoolCount: true,
};

function mergeRw(p: Partial<RandomWinSettings> | undefined): RandomWinSettings {
  return { ...defaultRw, ...p };
}

type SpinPayload =
  | { empty: true; message?: string }
  | { empty: false; sequence: string[]; winner: string; spinMs: number };

export default function RandomWinPage() {
  const [rw, setRw] = useState<RandomWinSettings>(defaultRw);
  const [uploadedFonts, setUploadedFonts] = useState<UploadedFontMeta[]>([]);
  useUploadedFontFaces(uploadedFonts);
  const rwRef = useRef(mergeRw(rw));

  useEffect(() => {
    rwRef.current = mergeRw(rw);
  }, [rw]);

  const [poolCount, setPoolCount] = useState(0);
  const [line, setLine] = useState("");
  const [phase, setPhase] = useState<"idle" | "spinning" | "winner" | "empty">("idle");
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spinTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearSpin = useCallback(() => {
    if (spinTimer.current) {
      clearInterval(spinTimer.current);
      spinTimer.current = null;
    }
  }, []);

  const clearHide = useCallback(() => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  }, []);

  useEffect(() => {
    const backend = getBackendUrl();
    const socket = io(backend, { autoConnect: true });

    const onConfig = (cfg: {
      randomWinSettings?: Partial<RandomWinSettings>;
      fonts?: UploadedFontMeta[];
    }) => {
      if (cfg?.randomWinSettings) setRw(mergeRw(cfg.randomWinSettings));
      if (Array.isArray(cfg?.fonts)) setUploadedFonts(cfg.fonts);
    };

    const onPool = (p: { count?: number }) => {
      setPoolCount(Number(p?.count || 0));
    };

    const onSpin = (payload: SpinPayload) => {
      clearSpin();
      clearHide();
      if (!payload || (payload as { empty?: boolean }).empty) {
        const msg = (payload as { message?: string })?.message || "คลังว่าง";
        setLine(msg);
        setPhase("empty");
        hideTimer.current = setTimeout(() => {
          setPhase("idle");
          setLine("");
        }, 2800);
        return;
      }
      const { sequence, winner, spinMs } = payload as {
        empty: false;
        sequence: string[];
        winner: string;
        spinMs: number;
      };
      if (!sequence?.length) return;
      setPhase("spinning");
      const step = Math.max(40, Math.floor(spinMs / sequence.length));
      let i = 0;
      spinTimer.current = setInterval(() => {
        setLine(sequence[Math.min(i, sequence.length - 1)] || "");
        i += 1;
        if (i >= sequence.length) {
          clearSpin();
          setLine(winner);
          setPhase("winner");
          const hideMs = Number(rwRef.current.hideWinnerAfterMs);
          if (Number.isFinite(hideMs) && hideMs > 0) {
            hideTimer.current = setTimeout(() => {
              setPhase("idle");
              setLine("");
            }, hideMs);
          }
        }
      }, step);
    };

    socket.on("config", onConfig);
    socket.on("randomWinPool", onPool);
    socket.on("randomWinSpin", onSpin);

    fetch(`${backend}/api/config`)
      .then((r) => r.json())
      .then((cfg) => {
        if (cfg?.randomWinSettings) setRw(mergeRw(cfg.randomWinSettings));
        if (Array.isArray(cfg?.fonts)) setUploadedFonts(cfg.fonts);
      })
      .catch(() => {});
    fetch(`${backend}/api/random-win/pool`)
      .then((r) => r.json())
      .then((d) => setPoolCount(Number(d?.count || 0)))
      .catch(() => {});

    return () => {
      clearSpin();
      clearHide();
      socket.off("config", onConfig);
      socket.off("randomWinPool", onPool);
      socket.off("randomWinSpin", onSpin);
      socket.disconnect();
    };
  }, [clearHide, clearSpin]);

  const s = mergeRw(rw);
  const accent = s.accentColor;

  const winnerActive = phase === "winner";

  return (
    <main className="flex min-h-screen items-center justify-center bg-transparent p-6">
      <div
        className="relative isolate w-full max-w-xl overflow-hidden rounded-3xl px-10 py-9 text-center shadow-2xl transition-all duration-300"
        style={{
          fontFamily: s.fontFamily,
          backgroundColor: s.panelBg,
          color: s.textColor,
          border: `1px solid ${accent}40`,
          boxShadow: `0 22px 60px -22px ${accent}90, 0 0 0 1px ${accent}20 inset`,
          backdropFilter: "blur(16px) saturate(140%)",
          WebkitBackdropFilter: "blur(16px) saturate(140%)",
        }}
      >
        {/* Glow ring during winner phase */}
        {winnerActive && (
          <div
            aria-hidden
            className="lf-anim-pulse pointer-events-none absolute inset-0 rounded-3xl"
            style={{ ["--lf-pulse-color" as string]: `${accent}aa` }}
          />
        )}

        {/* Halo */}
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-px rounded-3xl opacity-60"
          style={{
            background: `radial-gradient(420px 200px at 50% -10%, ${accent}38, transparent 70%), radial-gradient(360px 200px at 50% 110%, ${accent}22, transparent 70%)`,
          }}
        />

        <div
          className="relative z-[1] mb-2 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.32em]"
          style={{
            color: accent,
            background: `${accent}1a`,
            border: `1px solid ${accent}45`,
            textShadow: `0 0 12px ${accent}99`,
          }}
        >
          <span
            className="inline-block size-1.5 rounded-full"
            style={{ background: accent, boxShadow: `0 0 8px ${accent}` }}
          />
          {s.title}
        </div>

        {s.subtitle ? (
          <div
            className="relative z-[1] mt-1 text-xs opacity-80"
            style={{ letterSpacing: s.letterSpacing }}
          >
            {s.subtitle}
          </div>
        ) : null}

        <div
          className={[
            "relative z-[1] mt-5 min-h-[1.2em] font-black tabular-nums transition-colors duration-150",
            winnerActive ? "lf-anim-pop" : "",
          ].join(" ")}
          style={{
            fontSize: s.fontSize,
            lineHeight: s.lineHeight,
            letterSpacing: s.letterSpacing,
            color: winnerActive ? accent : s.textColor,
            textShadow: winnerActive
              ? `0 0 24px ${accent}cc, 0 0 60px ${accent}66`
              : `0 2px 8px rgba(0,0,0,0.45)`,
          }}
        >
          {phase === "idle" && !line ? "—" : line}
        </div>

        {/* Status row */}
        <div className="relative z-[1] mt-6 flex items-center justify-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-white/70">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${
              phase === "spinning" ? "bg-white/10" : "bg-white/5"
            }`}
          >
            <span
              className={[
                "inline-block size-1.5 rounded-full",
                phase === "spinning" ? "animate-pulse" : "",
              ].join(" ")}
              style={{
                background:
                  phase === "spinning"
                    ? accent
                    : phase === "winner"
                      ? "#a7f3d0"
                      : phase === "empty"
                        ? "#fda4af"
                        : "#475569",
              }}
            />
            {phase === "spinning"
              ? "Spinning…"
              : phase === "winner"
                ? "Winner!"
                : phase === "empty"
                  ? "Empty pool"
                  : "Ready"}
          </span>
          {s.showPoolCount && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1">
              <span className="opacity-70">Pool</span>
              <span className="font-mono text-white">{poolCount}</span>
            </span>
          )}
        </div>
      </div>
    </main>
  );
}
