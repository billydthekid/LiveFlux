"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { keyEventMatchesHotkey } from "@/lib/hotkey-match";
import { getBackendUrl } from "@/lib/backend-url";
import { useUploadedFontFaces, type UploadedFontMeta } from "@/lib/fonts";

const backend = getBackendUrl();
const socket = io(backend, { autoConnect: true });

export type WinOverlaySettings = {
  upHotkey?: string;
  downHotkey?: string;
  neutralColor?: string;
  upColor?: string;
  downColor?: string;
  colorZero?: string;
  colorPositive?: string;
  colorNegative?: string;
  colorSeparator?: string;
  colorMax?: string;
  maxWins?: number;
  widthPx?: number;
  fontSizePx?: number;
  gapPx?: number;
  strokeEnabled?: boolean;
  strokeColor?: string;
  strokeWidthPx?: number;
  cardBg?: string;
  fontFamily?: string;
  letterSpacing?: string;
  lineHeight?: number;
  labelWins?: string;
  /** Modern visuals (LiveFlux v2) */
  glowEnabled?: boolean;
  glowColor?: string;
  glowIntensity?: number;
  particlesEnabled?: boolean;
  showFloatingDelta?: boolean;
  borderColor?: string;
};

function mergeWin(s: Partial<WinOverlaySettings>): WinOverlaySettings {
  return {
    upHotkey: s.upHotkey ?? "=",
    downHotkey: s.downHotkey ?? "-",
    neutralColor: s.neutralColor ?? "#FFFFFF",
    upColor: s.upColor ?? "#22d3ee",
    downColor: s.downColor ?? "#f43f5e",
    colorZero: s.colorZero ?? "#94a3b8",
    colorPositive: s.colorPositive ?? "#22d3ee",
    colorNegative: s.colorNegative ?? "#f43f5e",
    colorSeparator: s.colorSeparator ?? "rgba(255,255,255,0.45)",
    colorMax: s.colorMax ?? "#a78bfa",
    maxWins: s.maxWins ?? 10,
    widthPx: s.widthPx ?? 240,
    fontSizePx: s.fontSizePx ?? 140,
    gapPx: s.gapPx ?? 6,
    strokeEnabled: s.strokeEnabled ?? true,
    strokeColor: s.strokeColor ?? "#0b0f1e",
    strokeWidthPx: s.strokeWidthPx ?? 3,
    cardBg: s.cardBg ?? "rgba(10, 14, 30, 0.55)",
    fontFamily: s.fontFamily ?? "Inter, system-ui, sans-serif",
    letterSpacing: s.letterSpacing ?? "0",
    lineHeight: typeof s.lineHeight === "number" && s.lineHeight > 0 ? s.lineHeight : 1.05,
    labelWins: s.labelWins ?? "WINS",
    glowEnabled: s.glowEnabled ?? true,
    glowColor: s.glowColor ?? "#22d3ee",
    glowIntensity: typeof s.glowIntensity === "number" ? s.glowIntensity : 28,
    particlesEnabled: s.particlesEnabled ?? true,
    showFloatingDelta: s.showFloatingDelta ?? true,
    borderColor: s.borderColor ?? "rgba(34, 211, 238, 0.35)",
  };
}

type FloatingDelta = { id: number; value: number; up: boolean };

export default function WinPage() {
  const [winCounter, setWinCounter] = useState(0);
  const [settings, setSettings] = useState<WinOverlaySettings>(() => mergeWin({}));
  const [uploadedFonts, setUploadedFonts] = useState<UploadedFontMeta[]>([]);
  useUploadedFontFaces(uploadedFonts);
  const [flash, setFlash] = useState<"up" | "down" | null>(null);
  const [pop, setPop] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [shake, setShake] = useState(false);
  const [floats, setFloats] = useState<FloatingDelta[]>([]);
  const prevCounter = useRef<number | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const popTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const floatId = useRef(0);

  useEffect(() => {
    socket.on("winCounter", setWinCounter);
    socket.on(
      "winDelta",
      (payload: { delta?: number; value?: number }) => {
        const delta = Number(payload?.delta || 0);
        if (!delta) return;
        if (settings.showFloatingDelta !== false) {
          const id = ++floatId.current;
          setFloats((prev) => [...prev, { id, value: delta, up: delta > 0 }]);
          setTimeout(() => {
            setFloats((prev) => prev.filter((f) => f.id !== id));
          }, 1200);
        }
      },
    );
    socket.on(
      "config",
      (cfg: {
        overlaySettings?: { win?: Partial<WinOverlaySettings> };
        fonts?: UploadedFontMeta[];
      }) => {
        const win = cfg?.overlaySettings?.win;
        if (win) setSettings(mergeWin(win));
        if (Array.isArray(cfg?.fonts)) setUploadedFonts(cfg.fonts);
      },
    );
    fetch(`${backend}/api/config`)
      .then((res) => res.json())
      .then((cfg) => {
        const win = cfg?.overlaySettings?.win;
        if (win) setSettings(mergeWin(win));
        if (Array.isArray(cfg?.fonts)) setUploadedFonts(cfg.fonts);
      });
    return () => {
      socket.off("winCounter");
      socket.off("winDelta");
      socket.off("config");
    };
    // settings.showFloatingDelta is read inside; safe enough — listener re-registers when it changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (prevCounter.current === null) {
      prevCounter.current = winCounter;
      return;
    }
    const went = winCounter > prevCounter.current ? "up" : winCounter < prevCounter.current ? "down" : null;
    prevCounter.current = winCounter;
    if (!went) return;
    setFlash(went);
    setPop(true);
    if (went === "up") setPulse(true);
    if (went === "down") setShake(true);

    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 450);
    if (popTimer.current) clearTimeout(popTimer.current);
    popTimer.current = setTimeout(() => setPop(false), 360);
    if (pulseTimer.current) clearTimeout(pulseTimer.current);
    pulseTimer.current = setTimeout(() => setPulse(false), 700);
    if (shakeTimer.current) clearTimeout(shakeTimer.current);
    shakeTimer.current = setTimeout(() => setShake(false), 400);
  }, [winCounter]);

  useEffect(() => {
    const up = settings.upHotkey ?? "=";
    const down = settings.downHotkey ?? "-";
    const onKey = (e: KeyboardEvent) => {
      if (keyEventMatchesHotkey(e, up)) {
        e.preventDefault();
        void fetch(`${backend}/api/win/increment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
      }
      if (keyEventMatchesHotkey(e, down)) {
        e.preventDefault();
        void fetch(`${backend}/api/win/decrement`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settings.upHotkey, settings.downHotkey]);

  const m = mergeWin(settings);
  const maxCap = Number(m.maxWins) > 0 ? Number(m.maxWins) : 0;
  const showFraction = maxCap > 0;

  const steadyMainColor = (): string => {
    if (maxCap > 0 && winCounter >= maxCap) return m.colorMax ?? "#a78bfa";
    if (winCounter === 0) return m.colorZero ?? "#94a3b8";
    return m.colorPositive ?? "#22d3ee";
  };

  const mainDisplayColor =
    flash === "up"
      ? (m.upColor ?? "#22d3ee")
      : flash === "down"
        ? (m.downColor ?? m.colorNegative ?? "#f43f5e")
        : steadyMainColor();

  const fs = Math.max(24, Number(m.fontSizePx) > 0 ? Number(m.fontSizePx) : 140);
  const sepColor = m.colorSeparator ?? "rgba(255,255,255,0.45)";
  const maxColor = m.colorMax ?? "#a78bfa";
  const strokeOn = Boolean(m.strokeEnabled);

  const strokeW = Math.max(0, Number(m.strokeWidthPx) || 2);
  const strokeStyle: React.CSSProperties =
    strokeOn && strokeW > 0
      ? {
          WebkitTextStroke: `${strokeW}px ${m.strokeColor ?? "#000"}`,
          paintOrder: "stroke fill",
        }
      : {};

  const glowEnabled = m.glowEnabled !== false;
  const glowColor = m.glowColor ?? "#22d3ee";
  const glowIntensity = Math.max(0, Math.min(80, Number(m.glowIntensity ?? 28)));
  const textGlow = glowEnabled
    ? `0 0 ${Math.max(8, glowIntensity)}px ${glowColor}80, 0 0 ${Math.max(20, glowIntensity * 1.6)}px ${glowColor}55`
    : "none";

  const particlesEnabled = settings.particlesEnabled !== false;
  const particles = useMemo(() => {
    if (!particlesEnabled) return [] as Array<{ left: number; delay: number; dur: number; drift: number; size: number }>;
    return Array.from({ length: 14 }, (_, i) => ({
      left: (i * 73) % 100,
      delay: (i * 0.7) % 5.5,
      dur: 5.5 + ((i * 0.43) % 4),
      drift: ((i * 31) % 40) - 20,
      size: 2 + ((i * 13) % 4),
    }));
  }, [particlesEnabled]);

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-transparent p-4">
      <div
        className={[
          "relative isolate rounded-3xl px-10 py-7 text-center transition-colors duration-200",
          shake ? "lf-anim-shake" : "",
        ].join(" ")}
        style={
          {
            minWidth: fs * 2 + (Number(m.gapPx) || 6) * 4,
            backgroundColor: m.cardBg ?? "rgba(10, 14, 30, 0.55)",
            fontFamily: m.fontFamily,
            border: `1px solid ${m.borderColor ?? "rgba(34, 211, 238, 0.35)"}`,
            boxShadow: glowEnabled
              ? `0 18px 60px -20px ${glowColor}99, 0 0 0 1px ${glowColor}33 inset, 0 0 ${glowIntensity}px -8px ${glowColor}80`
              : "0 18px 60px -20px rgba(0,0,0,0.6)",
            backdropFilter: "blur(14px) saturate(140%)",
            WebkitBackdropFilter: "blur(14px) saturate(140%)",
            ["--lf-pulse-color" as string]: `${glowColor}80`,
          } as React.CSSProperties
        }
      >
        {/* Pulse ring on +win */}
        {pulse && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-3xl lf-anim-pulse"
            style={{ ["--lf-pulse-color" as string]: `${glowColor}99` }}
          />
        )}

        {/* Particles */}
        {particles.length > 0 && (
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
            {particles.map((p, i) => (
              <span
                key={i}
                className="lf-anim-rise absolute bottom-0 rounded-full"
                style={
                  {
                    left: `${p.left}%`,
                    width: p.size,
                    height: p.size,
                    background: glowColor,
                    opacity: 0.5,
                    filter: `blur(0.5px) drop-shadow(0 0 6px ${glowColor})`,
                    ["--rise-duration" as string]: `${p.dur}s`,
                    ["--rise-delay" as string]: `${p.delay}s`,
                    ["--drift" as string]: `${p.drift}px`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        {/* Floating +N / -N */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-2 z-10 flex justify-center">
          <div className="relative h-0 w-0">
            {floats.map((f) => (
              <span
                key={f.id}
                className="lf-anim-float absolute left-0 top-0 -translate-x-1/2 whitespace-nowrap text-2xl font-extrabold sm:text-3xl"
                style={{
                  color: f.up ? (m.upColor ?? "#22d3ee") : (m.downColor ?? "#f43f5e"),
                  textShadow: glowEnabled
                    ? `0 0 18px ${f.up ? m.upColor : m.downColor}, 0 2px 6px rgba(0,0,0,0.6)`
                    : "0 2px 6px rgba(0,0,0,0.6)",
                }}
              >
                {f.up ? "+" : ""}{f.value}
              </span>
            ))}
          </div>
        </div>

        <div
          className="relative z-[1] mb-2 text-xs font-bold uppercase"
          style={{
            color: glowColor,
            letterSpacing: m.letterSpacing || "0.32em",
            fontFamily: m.fontFamily,
            textShadow: glowEnabled ? `0 0 12px ${glowColor}99` : undefined,
          }}
        >
          {m.labelWins ?? "WINS"}
        </div>

        <div
          className={[
            "relative z-[1] flex flex-wrap items-baseline justify-center font-black tabular-nums",
            pop ? "lf-anim-pop" : "",
          ].join(" ")}
          style={{
            fontSize: fs,
            lineHeight: m.lineHeight ?? 1.05,
            letterSpacing: m.letterSpacing ?? "0",
            color: mainDisplayColor,
            gap: typeof m.gapPx === "number" ? m.gapPx : 6,
            fontFamily: m.fontFamily,
            textShadow: textGlow,
            ...strokeStyle,
          }}
        >
          <span style={{ color: mainDisplayColor }}>{winCounter}</span>
          {showFraction && (
            <span className="flex items-baseline gap-1.5" style={{ fontSize: fs }}>
              <span style={{ color: sepColor, fontSize: fs * 0.5, lineHeight: 1, opacity: 0.8 }}>/</span>
              <span
                style={{
                  color: maxColor,
                  fontSize: fs * 0.5,
                  lineHeight: 1,
                  textShadow: glowEnabled ? `0 0 14px ${maxColor}80` : undefined,
                }}
              >
                {maxCap}
              </span>
            </span>
          )}
        </div>

        {/* Progress bar towards max */}
        {showFraction && (
          <div className="relative z-[1] mx-auto mt-4 h-1.5 w-3/4 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, (winCounter / maxCap) * 100)}%`,
                background: `linear-gradient(90deg, ${glowColor}, ${maxColor})`,
                boxShadow: glowEnabled ? `0 0 14px ${glowColor}aa` : undefined,
              }}
            />
          </div>
        )}
      </div>
    </main>
  );
}
