"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  Check,
  Copy,
  ExternalLink,
  Minus,
  Plus,
  RotateCcw,
  Save,
  Shuffle,
  Sparkles,
  Trash2,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { useI18n } from "@/lib/i18n";
import { useLiveState } from "@/lib/live-state";
import { getBackendUrl } from "@/lib/backend-url";
import { FontPicker, useUploadedFontFaces, type UploadedFontMeta } from "@/lib/fonts";

/** Module-level socket — reused across re-mounts to avoid connection leaks. */
const sharedSocket = io(getBackendUrl(), { autoConnect: true });

type OverlayTab = "obs" | "feed" | "win" | "random";

const HASH_TO_TAB: Record<string, OverlayTab> = {
  obs: "obs",
  feed: "feed",
  win: "win",
  random: "random",
};

function tabFromHash(): OverlayTab {
  if (typeof window === "undefined") return "obs";
  const raw = (window.location.hash || "").replace(/^#/, "").toLowerCase();
  return HASH_TO_TAB[raw] || "obs";
}

function TabButton({
  active,
  onClick,
  title,
  hint,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  hint: string;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex min-w-[160px] flex-1 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition sm:min-w-[180px] ${
        active
          ? "border-cyan-400/50 bg-cyan-500/10 text-white shadow-[0_10px_30px_-12px_rgba(34,211,238,0.5)]"
          : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/20 hover:bg-white/5"
      }`}
    >
      <div
        className={`flex size-9 items-center justify-center rounded-xl ring-1 ${
          active
            ? "bg-cyan-500/20 text-cyan-200 ring-cyan-400/50"
            : "bg-white/5 text-slate-300 ring-white/10"
        }`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold">{title}</div>
        <div className="truncate text-[11px] leading-snug opacity-75">{hint}</div>
      </div>
    </button>
  );
}

function UrlCard({
  title,
  hint,
  url,
  copyKey,
  copiedKey,
  onCopy,
  altUrl,
  altLabel,
  copyLabel,
  copiedLabel,
  openLabel,
  altCopyIdle,
}: {
  title: string;
  hint: string;
  url: string;
  copyKey: string;
  copiedKey: string | null;
  onCopy: (url: string, key: string) => void;
  altUrl?: string;
  altLabel?: string;
  copyLabel?: string;
  copiedLabel?: string;
  openLabel?: string;
  altCopyIdle?: string;
}) {
  const done = copiedKey === copyKey;
  const copy = copyLabel ?? "Copy URL";
  const copied = copiedLabel ?? "Copied";
  const open = openLabel ?? "Open";
  const altIdle = altCopyIdle ?? copy;
  return (
    <div className="lf-glass rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-white">{title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">{hint}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onCopy(url, copyKey)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-100 ring-1 ring-cyan-400/30 hover:bg-cyan-500/25"
          >
            {done ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
            {done ? copied : copy}
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-500/25 hover:bg-emerald-500/25"
          >
            <ExternalLink className="size-3.5" />
            {open}
          </a>
        </div>
      </div>
      <input
        readOnly
        value={url}
        onFocus={(e) => e.target.select()}
        className="mt-3 w-full cursor-text rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 font-mono text-[11px] leading-relaxed text-cyan-200/90 outline-none focus:border-cyan-400/40"
      />
      {altUrl && (
        <div className="mt-3 border-t border-white/5 pt-3">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {altLabel || "Alternative (.html)"}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              readOnly
              value={altUrl}
              onFocus={(e) => e.target.select()}
              className="min-w-0 flex-1 cursor-text rounded-lg border border-white/10 bg-black/20 px-3 py-2 font-mono text-[11px] text-amber-200/80 outline-none"
            />
            <button
              type="button"
              onClick={() => onCopy(altUrl, `${copyKey}-alt`)}
              className="shrink-0 rounded-lg bg-cyan-500/15 px-2.5 py-2 text-[11px] text-cyan-100 ring-1 ring-cyan-400/30 hover:bg-cyan-500/25"
            >
              {copiedKey === `${copyKey}-alt` ? "✓" : altIdle}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

export default function OverlaySettingsPage() {
  const { t } = useI18n();
  const { backendUrl, status, statusText, winCounter, sounds, fonts } = useLiveState();
  // Loading uploaded fonts into the dashboard means the preview, dropdown
  // labels, and font picker rows all render in their real typeface.
  useUploadedFontFaces(fonts as UploadedFontMeta[]);
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:4621";

  const uploadFont = async (file: File) => {
    const reader = new FileReader();
    const dataUrl: string = await new Promise((resolve, reject) => {
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    if (!dataUrl) return;
    const friendly = file.name.replace(/\.[a-z0-9]+$/i, "");
    await fetch(`${backendUrl}/api/fonts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: friendly, originalName: file.name, dataUrl }),
    });
  };

  const deleteFont = async (id: string) => {
    await fetch(`${backendUrl}/api/fonts/${id}`, { method: "DELETE" });
  };

  const [tab, setTab] = useState<OverlayTab>("obs");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const goToTab = (next: OverlayTab) => {
    setTab(next);
    if (typeof window !== "undefined") {
      const nextHash = `#${next}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${nextHash}`);
      }
      window.dispatchEvent(new Event("liveflux-hash"));
    }
  };

  useEffect(() => {
    const syncFromUrl = () => setTab(tabFromHash());
    const id = requestAnimationFrame(() => syncFromUrl());
    window.addEventListener("hashchange", syncFromUrl);
    window.addEventListener("liveflux-hash", syncFromUrl);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("hashchange", syncFromUrl);
      window.removeEventListener("liveflux-hash", syncFromUrl);
    };
  }, []);

  /* Feed settings */
  const [queueSize, setQueueSize] = useState(5);
  const [showBackground, setShowBackground] = useState(false);
  const [backgroundColor, setBackgroundColor] = useState("#0a0e22");
  const [opacity, setOpacity] = useState(80);

  /* Win settings (modern) */
  const [upHotkey, setUpHotkey] = useState("=");
  const [downHotkey, setDownHotkey] = useState("-");
  const [colorZero, setColorZero] = useState("#94a3b8");
  const [colorPositive, setColorPositive] = useState("#22d3ee");
  const [colorNegative, setColorNegative] = useState("#f43f5e");
  const [colorSeparator, setColorSeparator] = useState("rgba(255,255,255,0.45)");
  const [colorMax, setColorMax] = useState("#a78bfa");
  const [upColor, setUpColor] = useState("#22d3ee");
  const [downColor, setDownColor] = useState("#f43f5e");
  const [maxWins, setMaxWins] = useState(10);
  const [fontSizePx, setFontSizePx] = useState(140);
  const [gapPx, setGapPx] = useState(6);
  const [strokeEnabled, setStrokeEnabled] = useState(true);
  const [strokeColor, setStrokeColor] = useState("#0b0f1e");
  const [strokeWidthPx, setStrokeWidthPx] = useState(3);
  const [cardBg, setCardBg] = useState("rgba(10, 14, 30, 0.55)");
  const [fontFamily, setFontFamily] = useState("Inter, system-ui, sans-serif");
  const [letterSpacing, setLetterSpacing] = useState("0");
  const [lineHeight, setLineHeight] = useState(1.05);
  const [labelWins, setLabelWins] = useState("WINS");
  const [glowEnabled, setGlowEnabled] = useState(true);
  const [glowColor, setGlowColor] = useState("#22d3ee");
  const [glowIntensity, setGlowIntensity] = useState(28);
  const [particlesEnabled, setParticlesEnabled] = useState(true);
  const [showFloatingDelta, setShowFloatingDelta] = useState(true);
  const [borderColor, setBorderColor] = useState("rgba(34, 211, 238, 0.35)");

  /* Random win settings */
  const [rwTitle, setRwTitle] = useState("สุ่มผู้ชนะ");
  const [rwSubtitle, setRwSubtitle] = useState("");
  const [rwFontFamily, setRwFontFamily] = useState("Inter, system-ui, sans-serif");
  const [rwFontSize, setRwFontSize] = useState(56);
  const [rwLineHeight, setRwLineHeight] = useState(1.12);
  const [rwLetterSpacing, setRwLetterSpacing] = useState("0.02em");
  const [rwTextColor, setRwTextColor] = useState("#f8fafc");
  const [rwPanelBg, setRwPanelBg] = useState("rgba(10, 14, 30, 0.65)");
  const [rwAccentColor, setRwAccentColor] = useState("#22d3ee");
  const [rwSpinMs, setRwSpinMs] = useState(3200);
  const [rwHideWinnerAfterMs, setRwHideWinnerAfterMs] = useState(0);
  const [rwShowPoolCount, setRwShowPoolCount] = useState(true);
  const [rwPoolMax, setRwPoolMax] = useState(400);
  const [rwPoolCount, setRwPoolCount] = useState(0);

  const [winInput, setWinInput] = useState("");

  const connectLive = async () => {
    await fetch(`${backendUrl}/api/live/connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: status.username || "" }),
    });
  };
  const disconnectLive = async () => {
    await fetch(`${backendUrl}/api/live/disconnect`, { method: "POST" });
  };
  const modifyWin = async (type: "increment" | "decrement") => {
    await fetch(`${backendUrl}/api/win/${type}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
  };

  const applyWinValue = async () => {
    const raw = winInput.trim() === "" ? String(winCounter) : winInput;
    const v = Number(raw);
    if (!Number.isFinite(v)) return;
    await fetch(`${backendUrl}/api/win/set`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value: v }),
    });
    setWinInput("");
  };

  const resetWin = async () => {
    await fetch(`${backendUrl}/api/win/reset`, { method: "POST" });
  };

  const copyUrl = async (url: string, key: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 2200);
  };

  const saveOverlaySettings = async () => {
    setSaving(true);
    try {
      await fetch(`${backendUrl}/api/config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          overlaySettings: {
            queueSize,
            showBackground,
            backgroundColor,
            opacity,
            win: {
              upHotkey,
              downHotkey,
              colorZero,
              colorPositive,
              colorNegative,
              colorSeparator,
              colorMax,
              upColor,
              downColor,
              maxWins,
              fontSizePx,
              gapPx,
              strokeEnabled,
              strokeColor,
              strokeWidthPx,
              cardBg,
              fontFamily,
              letterSpacing,
              lineHeight: Number(lineHeight) > 0 ? Number(lineHeight) : 1.05,
              labelWins,
              glowEnabled,
              glowColor,
              glowIntensity,
              particlesEnabled,
              showFloatingDelta,
              borderColor,
            },
          },
          randomWinSettings: {
            poolMax: rwPoolMax,
            title: rwTitle,
            subtitle: rwSubtitle,
            fontFamily: rwFontFamily,
            fontSize: rwFontSize,
            lineHeight: rwLineHeight,
            letterSpacing: rwLetterSpacing,
            textColor: rwTextColor,
            panelBg: rwPanelBg,
            accentColor: rwAccentColor,
            spinMs: rwSpinMs,
            hideWinnerAfterMs: rwHideWinnerAfterMs,
            showPoolCount: rwShowPoolCount,
          },
        }),
      });
      setSavedAt(Date.now());
      setTimeout(() => setSavedAt(null), 2400);
    } finally {
      setSaving(false);
    }
  };

  const spinRandomWin = async () => {
    const res = await fetch(`${backendUrl}/api/random-win/spin`, { method: "POST" });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      window.alert((j as { reason?: string }).reason || "Pool is empty — wait for live events");
    }
  };

  const clearRandomPool = async () => {
    await fetch(`${backendUrl}/api/random-win/pool/clear`, { method: "POST" });
  };

  useEffect(() => {
    fetch(`${backendUrl}/api/config`)
      .then((res) => res.json())
      .then((cfg) => {
        const s = cfg.overlaySettings || {};
        setQueueSize(Number(s.queueSize || 5));
        setShowBackground(Boolean(s.showBackground ?? false));
        setBackgroundColor(String(s.backgroundColor || "#0a0e22"));
        setOpacity(Number(s.opacity || 80));
        const w = s.win || {};
        setUpHotkey(String(w.upHotkey || "="));
        setDownHotkey(String(w.downHotkey || "-"));
        setColorZero(String(w.colorZero || "#94a3b8"));
        setColorPositive(String(w.colorPositive || "#22d3ee"));
        setColorNegative(String(w.colorNegative || "#f43f5e"));
        setColorSeparator(String(w.colorSeparator || "rgba(255,255,255,0.45)"));
        setColorMax(String(w.colorMax || "#a78bfa"));
        setUpColor(String(w.upColor || "#22d3ee"));
        setDownColor(String(w.downColor || "#f43f5e"));
        setMaxWins(Number(w.maxWins ?? 10));
        setFontSizePx(Number(w.fontSizePx || 140));
        setGapPx(Number(w.gapPx ?? 6));
        setStrokeEnabled(Boolean(w.strokeEnabled ?? true));
        setStrokeColor(String(w.strokeColor || "#0b0f1e"));
        setStrokeWidthPx(Number(w.strokeWidthPx ?? 3));
        setCardBg(String(w.cardBg || "rgba(10, 14, 30, 0.55)"));
        setFontFamily(String(w.fontFamily || "Inter, system-ui, sans-serif"));
        setLetterSpacing(String(w.letterSpacing ?? "0"));
        setLineHeight(Number(w.lineHeight) > 0 ? Number(w.lineHeight) : 1.05);
        setLabelWins(String(w.labelWins || "WINS"));
        setGlowEnabled(Boolean(w.glowEnabled ?? true));
        setGlowColor(String(w.glowColor || "#22d3ee"));
        setGlowIntensity(Number(w.glowIntensity ?? 28));
        setParticlesEnabled(Boolean(w.particlesEnabled ?? true));
        setShowFloatingDelta(Boolean(w.showFloatingDelta ?? true));
        setBorderColor(String(w.borderColor || "rgba(34, 211, 238, 0.35)"));

        const rw = cfg.randomWinSettings || {};
        setRwTitle(String(rw.title ?? "สุ่มผู้ชนะ"));
        setRwSubtitle(String(rw.subtitle ?? ""));
        setRwFontFamily(String(rw.fontFamily || "Inter, system-ui, sans-serif"));
        setRwFontSize(Number(rw.fontSize ?? 56));
        setRwLineHeight(Number(rw.lineHeight) > 0 ? Number(rw.lineHeight) : 1.12);
        setRwLetterSpacing(String(rw.letterSpacing ?? "0.02em"));
        setRwTextColor(String(rw.textColor || "#f8fafc"));
        setRwPanelBg(String(rw.panelBg || "rgba(10, 14, 30, 0.65)"));
        setRwAccentColor(String(rw.accentColor || "#22d3ee"));
        setRwSpinMs(Number(rw.spinMs ?? 3200));
        setRwHideWinnerAfterMs(Number(rw.hideWinnerAfterMs ?? 0));
        setRwShowPoolCount(Boolean(rw.showPoolCount ?? true));
        setRwPoolMax(Number(rw.poolMax ?? 400));
      });
  }, [backendUrl]);

  useEffect(() => {
    const handler = (p: { count?: number }) => {
      setRwPoolCount(Number(p?.count || 0));
    };
    sharedSocket.on("randomWinPool", handler);
    fetch(`${getBackendUrl()}/api/random-win/pool`)
      .then((r) => r.json())
      .then((d) => setRwPoolCount(Number(d?.count || 0)))
      .catch(() => {});
    return () => {
      sharedSocket.off("randomWinPool", handler);
    };
  }, []);

  const removeSound = async (id: string) => {
    await fetch(`${backendUrl}/api/sounds/${id}`, { method: "DELETE" });
  };
  const previewSound = async (id: string) => {
    await fetch(`${backendUrl}/api/sounds/${id}/test`, { method: "POST" });
  };

  const winUrl = `${origin}/win`;
  const winHtmlUrl = `${origin}/win.html`;
  const rankUrl = `${origin}/overlay`;
  const alertUrl = `${origin}/alert`;
  const randomWinUrl = `${origin}/random-win`;
  const randomWinHtmlUrl = `${origin}/random-win.html`;

  /* Live preview values */
  const previewMain = useMemo(() => {
    if (Number(maxWins) > 0 && winCounter >= Number(maxWins)) return colorMax;
    if (winCounter === 0) return colorZero;
    return colorPositive;
  }, [winCounter, maxWins, colorMax, colorZero, colorPositive]);

  const fieldClass =
    "mt-1 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/40";
  const labelClass = "text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400";

  return (
    <DashboardShell
      statusText={statusText}
      isConnected={status.connected}
      onConnectClick={status.connected ? disconnectLive : connectLive}
    >
      {/* Hero */}
      <div className="lf-glass mb-6 rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-300 ring-1 ring-cyan-400/30">
              <Sparkles className="size-3.5" />
              {t("overlay_hero_title")}
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Pick a tab, copy URL, paste in OBS.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{t("overlay_hero_p")}</p>
          </div>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <TabButton
          active={tab === "obs"}
          onClick={() => goToTab("obs")}
          title={t("tab_obs_title")}
          hint={t("tab_obs_hint")}
          icon={<Copy className="size-4" />}
        />
        <TabButton
          active={tab === "feed"}
          onClick={() => goToTab("feed")}
          title={t("tab_feed_title")}
          hint={t("tab_feed_hint")}
          icon={<Sparkles className="size-4" />}
        />
        <TabButton
          active={tab === "win"}
          onClick={() => goToTab("win")}
          title={t("tab_win_title")}
          hint={t("tab_win_hint")}
          icon={<Plus className="size-4" />}
        />
        <TabButton
          active={tab === "random"}
          onClick={() => goToTab("random")}
          title={t("tab_random_title")}
          hint={t("tab_random_hint")}
          icon={<Shuffle className="size-4" />}
        />
      </div>

      {tab === "obs" && (
        <section className="space-y-4">
          <UrlCard
            title={t("url_rank_title")}
            hint={t("url_rank_hint")}
            url={rankUrl}
            copyKey="rank"
            copiedKey={copiedKey}
            onCopy={copyUrl}
            copyLabel={t("url_copy")}
            copiedLabel={t("url_copied")}
            openLabel={t("url_open")}
            altCopyIdle={t("url_copy_short")}
          />
          <UrlCard
            title={t("url_alert_title")}
            hint={t("url_alert_hint")}
            url={alertUrl}
            copyKey="alert"
            copiedKey={copiedKey}
            onCopy={copyUrl}
            copyLabel={t("url_copy")}
            copiedLabel={t("url_copied")}
            openLabel={t("url_open")}
            altCopyIdle={t("url_copy_short")}
          />
          <UrlCard
            title={t("url_win_title")}
            hint={t("url_win_hint")}
            url={winUrl}
            copyKey="win"
            copiedKey={copiedKey}
            onCopy={copyUrl}
            altUrl={winHtmlUrl}
            altLabel={t("url_alt")}
            copyLabel={t("url_copy")}
            copiedLabel={t("url_copied")}
            openLabel={t("url_open")}
            altCopyIdle={t("url_copy_short")}
          />
          <UrlCard
            title={t("url_rw_title")}
            hint={t("url_rw_hint")}
            url={randomWinUrl}
            copyKey="rw"
            copiedKey={copiedKey}
            onCopy={copyUrl}
            altUrl={randomWinHtmlUrl}
            altLabel={t("url_alt")}
            copyLabel={t("url_copy")}
            copiedLabel={t("url_copied")}
            openLabel={t("url_open")}
            altCopyIdle={t("url_copy_short")}
          />
          <div className="rounded-2xl border border-dashed border-cyan-400/25 bg-cyan-500/[0.04] p-4 text-xs text-slate-400">
            {t("overlay_obs_tip")}
          </div>
        </section>
      )}

      {tab === "feed" && (
        <section className="lf-glass rounded-3xl p-6">
          <h2 className="text-lg font-bold text-white">{t("feed_title")}</h2>
          <p className="mt-1 text-xs text-slate-400">{t("feed_hint")}</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className={labelClass}>{t("feed_queue")}</div>
              <input
                type="range"
                min={1}
                max={20}
                value={queueSize}
                onChange={(e) => setQueueSize(Number(e.target.value))}
                className="mt-2 w-full accent-cyan-400"
              />
              <div className="mt-1 text-center text-sm font-bold tabular-nums text-cyan-200">
                {queueSize}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className={labelClass}>{t("feed_bg")}</div>
              <button
                type="button"
                onClick={() => setShowBackground((prev) => !prev)}
                className={`mt-2 w-full rounded-xl py-2.5 text-sm font-semibold transition ${
                  showBackground
                    ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/30"
                    : "bg-white/5 text-slate-400 ring-1 ring-white/10"
                }`}
              >
                {showBackground ? t("feed_bg_on") : t("feed_bg_off")}
              </button>
            </div>
            <label className="md:col-span-2">
              <span className={labelClass}>{t("feed_color")}</span>
              <input
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                className={fieldClass}
              />
            </label>
            <div className="md:col-span-2">
              <div className={labelClass}>{t("feed_opacity")}</div>
              <input
                type="range"
                min={10}
                max={100}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="mt-2 w-full accent-cyan-400"
              />
              <div className="mt-1 text-sm text-slate-300">{opacity}%</div>
            </div>
          </div>
          <SaveBar onSave={saveOverlaySettings} saving={saving} savedAt={savedAt} />
        </section>
      )}

      {tab === "win" && (
        <section className="space-y-5">
          {/* Top row: live preview + quick controls */}
          <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
            <WinLivePreview
              winCounter={winCounter}
              cardBg={cardBg}
              borderColor={borderColor}
              glowEnabled={glowEnabled}
              glowColor={glowColor}
              glowIntensity={glowIntensity}
              labelWins={labelWins}
              fontFamily={fontFamily}
              fontSizePx={fontSizePx}
              mainColor={previewMain}
              maxColor={colorMax}
              sepColor={colorSeparator}
              maxWins={maxWins}
              letterSpacing={letterSpacing}
              gapPx={gapPx}
              strokeEnabled={strokeEnabled}
              strokeColor={strokeColor}
              strokeWidthPx={strokeWidthPx}
            />

            <div className="lf-glass flex flex-col gap-4 rounded-3xl p-5">
              <div>
                <h2 className="text-lg font-bold text-white">Quick controls</h2>
                <p className="mt-1 text-xs text-slate-400">{t("win_control_hint")}</p>
              </div>
              <div className="flex items-center justify-center gap-6">
                <button
                  type="button"
                  onClick={() => modifyWin("decrement")}
                  className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/15 text-3xl text-rose-200 ring-1 ring-rose-500/40 transition hover:bg-rose-500/25"
                >
                  <Minus className="size-7" />
                </button>
                <div className="text-center">
                  <div className="text-6xl font-black tabular-nums tracking-tight text-white">
                    {winCounter}
                  </div>
                  <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
                    {labelWins}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => modifyWin("increment")}
                  className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/15 text-3xl text-cyan-200 ring-1 ring-cyan-500/40 transition hover:bg-cyan-500/25"
                >
                  <Plus className="size-7" />
                </button>
              </div>
              <button
                type="button"
                onClick={resetWin}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                <RotateCcw className="size-3.5" />
                Reset to 0
              </button>
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[140px] flex-1">
                  <span className={labelClass}>Set exact value</span>
                  <input
                    type="number"
                    placeholder={String(winCounter)}
                    value={winInput}
                    onChange={(e) => setWinInput(e.target.value)}
                    className={fieldClass}
                  />
                </div>
                <button
                  type="button"
                  onClick={applyWinValue}
                  className="rounded-xl bg-white/10 px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-white/15 hover:bg-white/15"
                >
                  Apply
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label>
                  <span className={labelClass}>Up hotkey</span>
                  <input value={upHotkey} onChange={(e) => setUpHotkey(e.target.value)} className={fieldClass} placeholder="=" />
                </label>
                <label>
                  <span className={labelClass}>Down hotkey</span>
                  <input value={downHotkey} onChange={(e) => setDownHotkey(e.target.value)} className={fieldClass} placeholder="-" />
                </label>
              </div>
            </div>
          </div>

          {/* Appearance */}
          <div className="lf-glass rounded-3xl p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-200">Modern look</h3>
            <p className="mt-1 text-xs text-slate-400">
              Glassmorphism, neon glow, particles. Drop a Browser Source on a dark scene to see it shine.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label>
                <span className={labelClass}>Header label</span>
                <input value={labelWins} onChange={(e) => setLabelWins(e.target.value)} className={fieldClass} />
              </label>
              <FontPicker
                label="Font"
                value={fontFamily}
                onChange={setFontFamily}
                uploadedFonts={fonts as UploadedFontMeta[]}
                onUpload={uploadFont}
                onDeleteUploaded={deleteFont}
              />
              <label>
                <span className={labelClass}>Card background</span>
                <input value={cardBg} onChange={(e) => setCardBg(e.target.value)} className={fieldClass} />
              </label>
              <label>
                <span className={labelClass}>Border color</span>
                <input value={borderColor} onChange={(e) => setBorderColor(e.target.value)} className={fieldClass} />
              </label>
              <label>
                <span className={labelClass}>Number size (px)</span>
                <input type="number" min={32} value={fontSizePx} onChange={(e) => setFontSizePx(Number(e.target.value || 140))} className={fieldClass} />
              </label>
              <label>
                <span className={labelClass}>Max (x/max)</span>
                <input type="number" min={0} value={maxWins} onChange={(e) => setMaxWins(Number(e.target.value))} className={fieldClass} />
              </label>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <ToggleCard
                title="Glow"
                hint="Outer glow around the card and numbers"
                value={glowEnabled}
                onChange={setGlowEnabled}
              />
              <ToggleCard
                title="Particles"
                hint="Floating dots in the background"
                value={particlesEnabled}
                onChange={setParticlesEnabled}
              />
              <ToggleCard
                title="Floating +N / -N"
                hint="Shows the delta when wins change"
                value={showFloatingDelta}
                onChange={setShowFloatingDelta}
              />
              <ToggleCard
                title="Number stroke"
                hint="Black outline for readability"
                value={strokeEnabled}
                onChange={setStrokeEnabled}
              />
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="text-[10px] text-slate-400">
                Glow color
                <input
                  type="color"
                  value={glowColor.length === 7 ? glowColor : "#22d3ee"}
                  onChange={(e) => setGlowColor(e.target.value)}
                  className="mt-1 h-10 w-full cursor-pointer rounded-xl border border-white/10"
                />
              </label>
              <label className="text-[10px] text-slate-400 sm:col-span-2">
                Glow intensity
                <input
                  type="range"
                  min={0}
                  max={80}
                  value={glowIntensity}
                  onChange={(e) => setGlowIntensity(Number(e.target.value))}
                  className="mt-2 w-full accent-cyan-400"
                />
                <div className="text-cyan-300">{glowIntensity}</div>
              </label>
            </div>

            <div className="mt-5">
              <div className="text-xs font-semibold text-slate-400">Number palette</div>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                <ColorSwatch label="Zero" value={colorZero} onChange={setColorZero} />
                <ColorSwatch label="Normal (+)" value={colorPositive} onChange={setColorPositive} />
                <ColorSwatch label="At max" value={colorMax} onChange={setColorMax} />
                <ColorSwatch label="Flash up" value={upColor} onChange={setUpColor} />
                <ColorSwatch label="Flash down" value={downColor} onChange={setDownColor} />
                <ColorSwatch
                  label="Stroke"
                  value={strokeColor}
                  onChange={setStrokeColor}
                  disabled={!strokeEnabled}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label>
                <span className={labelClass}>Letter spacing</span>
                <input value={letterSpacing} onChange={(e) => setLetterSpacing(e.target.value)} className={fieldClass} />
              </label>
              <label>
                <span className={labelClass}>Line height</span>
                <input
                  type="number"
                  step={0.05}
                  min={0.7}
                  value={lineHeight}
                  onChange={(e) => setLineHeight(Number(e.target.value || 1.05))}
                  className={fieldClass}
                />
              </label>
              <label>
                <span className={labelClass}>Gap (px)</span>
                <input
                  type="number"
                  min={0}
                  value={gapPx}
                  onChange={(e) => setGapPx(Number(e.target.value ?? 6))}
                  className={fieldClass}
                />
              </label>
              <label>
                <span className={labelClass}>Stroke width (px)</span>
                <input
                  type="number"
                  min={0}
                  max={8}
                  value={strokeWidthPx}
                  onChange={(e) => setStrokeWidthPx(Number(e.target.value ?? 3))}
                  className={fieldClass}
                />
              </label>
              <label>
                <span className={labelClass}>Separator color</span>
                <input value={colorSeparator} onChange={(e) => setColorSeparator(e.target.value)} className={fieldClass} />
              </label>
              <label>
                <span className={labelClass}>Down flash color</span>
                <input value={colorNegative} onChange={(e) => setColorNegative(e.target.value)} className={fieldClass} />
              </label>
            </div>
          </div>

          <SaveBar onSave={saveOverlaySettings} saving={saving} savedAt={savedAt} />
        </section>
      )}

      {tab === "random" && (
        <section className="space-y-5">
          <div className="lf-glass rounded-3xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-300 ring-1 ring-cyan-400/30">
                  <Shuffle className="size-3.5" />
                  Random winner
                </div>
                <h2 className="mt-3 text-xl font-bold text-white">Random Win control</h2>
                <p className="mt-1 max-w-2xl text-sm text-slate-400">
                  Names are collected from chat, likes, follows, gifts, shares, and joins. Spin from here or trigger
                  it via an Event with a <code className="rounded bg-white/5 px-1.5 text-cyan-300">Spin random winner</code>{" "}
                  action.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 ring-1 ring-white/10">
                  Pool: <span className="text-cyan-300">{rwPoolCount}</span>
                </span>
                <button
                  type="button"
                  onClick={spinRandomWin}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_24px_-10px_rgba(34,211,238,0.7)] hover:from-cyan-400 hover:to-blue-400"
                >
                  <Shuffle className="size-4" />
                  Spin now
                </button>
                <button
                  type="button"
                  onClick={clearRandomPool}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-slate-300 hover:bg-white/10"
                >
                  Clear pool
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              <label>
                <span className={labelClass}>Title</span>
                <input value={rwTitle} onChange={(e) => setRwTitle(e.target.value)} className={fieldClass} />
              </label>
              <label className="md:col-span-2">
                <span className={labelClass}>Subtitle</span>
                <input value={rwSubtitle} onChange={(e) => setRwSubtitle(e.target.value)} className={fieldClass} />
              </label>
              <div className="md:col-span-2">
                <FontPicker
                  label="Font"
                  value={rwFontFamily}
                  onChange={setRwFontFamily}
                  uploadedFonts={fonts as UploadedFontMeta[]}
                  onUpload={uploadFont}
                  onDeleteUploaded={deleteFont}
                />
              </div>
              <label>
                <span className={labelClass}>Size (px)</span>
                <input type="number" min={20} value={rwFontSize} onChange={(e) => setRwFontSize(Number(e.target.value || 56))} className={fieldClass} />
              </label>
              <label>
                <span className={labelClass}>Accent color</span>
                <input
                  type="color"
                  value={rwAccentColor.length === 7 ? rwAccentColor : "#22d3ee"}
                  onChange={(e) => setRwAccentColor(e.target.value)}
                  className="mt-1 h-11 w-full cursor-pointer rounded-xl border border-white/10"
                />
              </label>
              <label>
                <span className={labelClass}>Text color</span>
                <input value={rwTextColor} onChange={(e) => setRwTextColor(e.target.value)} className={fieldClass} />
              </label>
              <label className="md:col-span-2">
                <span className={labelClass}>Panel background (CSS)</span>
                <input value={rwPanelBg} onChange={(e) => setRwPanelBg(e.target.value)} className={fieldClass} />
              </label>
              <label>
                <span className={labelClass}>Spin time (ms)</span>
                <input type="number" min={600} value={rwSpinMs} onChange={(e) => setRwSpinMs(Number(e.target.value || 3200))} className={fieldClass} />
              </label>
              <label>
                <span className={labelClass}>Hide winner after (ms, 0 = keep)</span>
                <input type="number" min={0} step={500} value={rwHideWinnerAfterMs} onChange={(e) => setRwHideWinnerAfterMs(Number(e.target.value || 0))} className={fieldClass} />
              </label>
              <label>
                <span className={labelClass}>Pool maximum</span>
                <input type="number" min={20} max={2000} value={rwPoolMax} onChange={(e) => setRwPoolMax(Number(e.target.value || 400))} className={fieldClass} />
              </label>
              <label>
                <span className={labelClass}>Line height</span>
                <input type="number" step={0.02} min={0.8} value={rwLineHeight} onChange={(e) => setRwLineHeight(Number(e.target.value || 1.12))} className={fieldClass} />
              </label>
              <label>
                <span className={labelClass}>Letter spacing</span>
                <input value={rwLetterSpacing} onChange={(e) => setRwLetterSpacing(e.target.value)} className={fieldClass} />
              </label>
              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-200">
                  <input type="checkbox" checked={rwShowPoolCount} onChange={(e) => setRwShowPoolCount(e.target.checked)} className="size-4 rounded border-white/20 bg-white/5" />
                  Show pool count on overlay
                </label>
              </div>
            </div>
          </div>

          <SaveBar onSave={saveOverlaySettings} saving={saving} savedAt={savedAt} />
        </section>
      )}

      {/* Sound library — visible on every overlay tab so it's discoverable */}
      <section className="lf-glass mt-6 rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-amber-200">Sound library</h3>
            <p className="mt-1 text-xs text-slate-400">
              Sounds you upload here can be picked from any Event. They play through the OBS overlay tab.
            </p>
          </div>
        </div>
        {sounds.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-slate-400">
            No sounds yet — upload one from the Event Builder (Play sound action).
          </div>
        ) : (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {sounds.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-white">{s.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {Math.round((s.sizeBytes || 0) / 1024)} KB · {s.mime}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => previewSound(s.id)}
                    className="rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/30 hover:bg-emerald-500/25"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSound(s.id)}
                    className="rounded-lg p-1.5 text-rose-300 ring-1 ring-rose-400/30 hover:bg-rose-500/15"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Font library — pull-able list of every uploaded font with an inline uploader. */}
      <FontLibrarySection
        fonts={fonts as UploadedFontMeta[]}
        onUpload={uploadFont}
        onDelete={deleteFont}
      />
    </DashboardShell>
  );
}

function FontLibrarySection({
  fonts,
  onUpload,
  onDelete,
}: {
  fonts: UploadedFontMeta[];
  onUpload: (file: File) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  return (
    <section className="lf-glass mt-6 rounded-3xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-fuchsia-200">
            Font library
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Upload your own .ttf / .otf / .woff(2) here so OBS uses the exact same typeface — even
            on machines that don&apos;t have the font installed.
          </p>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".ttf,.otf,.woff,.woff2,font/*"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setUploading(true);
            try {
              await onUpload(file);
            } finally {
              setUploading(false);
              e.target.value = "";
            }
          }}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-2xl bg-fuchsia-500/15 px-3 py-2 text-xs font-semibold text-fuchsia-100 ring-1 ring-fuchsia-400/30 hover:bg-fuchsia-500/25 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {uploading ? "Uploading…" : "Upload font"}
        </button>
      </div>

      {fonts.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-slate-400">
          No custom fonts yet. Drag a font file or click <b>Upload font</b> above.
        </div>
      ) : (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {fonts.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <div
                  className="truncate text-lg font-medium text-white"
                  style={{ fontFamily: `"${f.name}", system-ui, sans-serif` }}
                >
                  {f.name}
                </div>
                <div className="text-[11px] text-slate-500">
                  {(f.ext || "").toUpperCase()} · {Math.round((f.sizeBytes || 0) / 1024)} KB
                </div>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  onClick={() => void onDelete(f.id)}
                  className="rounded-lg p-1.5 text-rose-300 ring-1 ring-rose-400/30 hover:bg-rose-500/15"
                  title="Delete font"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */

function SaveBar({
  onSave,
  saving,
  savedAt,
}: {
  onSave: () => void;
  saving: boolean;
  savedAt: number | null;
}) {
  return (
    <div className="sticky bottom-2 mt-6 flex flex-wrap items-center justify-end gap-3">
      {savedAt && (
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/30">
          <Check className="size-3.5" />
          Saved
        </div>
      )}
      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 px-6 py-3 text-sm font-bold text-white shadow-[0_10px_30px_-10px_rgba(34,211,238,0.7)] transition hover:from-cyan-400 hover:to-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Save className="size-4" />
        {saving ? "Saving…" : "Save changes"}
      </button>
    </div>
  );
}

function ToggleCard({
  title,
  hint,
  value,
  onChange,
}: {
  title: string;
  hint: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`flex items-start gap-3 rounded-2xl border p-3 text-left transition ${
        value
          ? "border-cyan-400/50 bg-cyan-500/10"
          : "border-white/10 bg-white/[0.02] hover:border-white/20"
      }`}
    >
      <span
        className={`mt-0.5 flex h-5 w-9 items-center rounded-full px-0.5 transition ${
          value ? "bg-cyan-400" : "bg-white/15"
        }`}
      >
        <span
          className={`size-4 rounded-full bg-white shadow transition-transform ${
            value ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </span>
      <div className="min-w-0">
        <div className="text-sm font-semibold text-white">{title}</div>
        <div className="text-[11px] text-slate-400">{hint}</div>
      </div>
    </button>
  );
}

function ColorSwatch({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const hex = value.startsWith("#") && value.length === 7 ? value : "#94a3b8";
  return (
    <label className={`text-[10px] uppercase tracking-wide ${disabled ? "opacity-50" : ""}`}>
      <span className="text-slate-400">{label}</span>
      <input
        type="color"
        value={hex}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 h-10 w-full cursor-pointer rounded-xl border border-white/10 disabled:cursor-not-allowed"
      />
    </label>
  );
}

/* Live preview using the same look as /win */
function WinLivePreview({
  winCounter,
  cardBg,
  borderColor,
  glowEnabled,
  glowColor,
  glowIntensity,
  labelWins,
  fontFamily,
  fontSizePx,
  mainColor,
  maxColor,
  sepColor,
  maxWins,
  letterSpacing,
  gapPx,
  strokeEnabled,
  strokeColor,
  strokeWidthPx,
}: {
  winCounter: number;
  cardBg: string;
  borderColor: string;
  glowEnabled: boolean;
  glowColor: string;
  glowIntensity: number;
  labelWins: string;
  fontFamily: string;
  fontSizePx: number;
  mainColor: string;
  maxColor: string;
  sepColor: string;
  maxWins: number;
  letterSpacing: string;
  gapPx: number;
  strokeEnabled: boolean;
  strokeColor: string;
  strokeWidthPx: number;
}) {
  const fs = Math.max(28, fontSizePx * 0.5); // shrink for preview
  const showFraction = Number(maxWins) > 0;
  return (
    <div className="lf-glass overflow-hidden rounded-3xl p-5">
      <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Live preview</div>
      <div
        className="relative flex min-h-[200px] items-center justify-center rounded-2xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0.65), rgba(0,0,0,0.85)), repeating-conic-gradient(rgba(255,255,255,0.025) 0% 25%, transparent 0% 50%)",
        }}
      >
        <div
          className="rounded-3xl px-10 py-7 text-center"
          style={{
            backgroundColor: cardBg,
            fontFamily,
            border: `1px solid ${borderColor}`,
            boxShadow: glowEnabled
              ? `0 18px 60px -20px ${glowColor}99, 0 0 0 1px ${glowColor}33 inset, 0 0 ${glowIntensity}px -8px ${glowColor}80`
              : "0 18px 60px -20px rgba(0,0,0,0.6)",
            backdropFilter: "blur(14px) saturate(140%)",
            WebkitBackdropFilter: "blur(14px) saturate(140%)",
          }}
        >
          <div
            className="mb-2 text-xs font-bold uppercase"
            style={{
              color: glowColor,
              letterSpacing: letterSpacing || "0.32em",
              textShadow: glowEnabled ? `0 0 12px ${glowColor}99` : undefined,
            }}
          >
            {labelWins}
          </div>
          <div
            className="flex flex-wrap items-baseline justify-center font-black tabular-nums"
            style={{
              fontSize: fs,
              color: mainColor,
              gap: typeof gapPx === "number" ? gapPx : 6,
              fontFamily,
              textShadow: glowEnabled
                ? `0 0 ${Math.max(8, glowIntensity)}px ${glowColor}80`
                : undefined,
              ...(strokeEnabled && strokeWidthPx > 0
                ? {
                    WebkitTextStroke: `${strokeWidthPx}px ${strokeColor}`,
                    paintOrder: "stroke fill",
                  }
                : {}),
            }}
          >
            <span style={{ color: mainColor }}>{winCounter}</span>
            {showFraction && (
              <span className="flex items-baseline gap-1.5">
                <span style={{ color: sepColor, fontSize: fs * 0.5, opacity: 0.8 }}>/</span>
                <span style={{ color: maxColor, fontSize: fs * 0.5 }}>{maxWins}</span>
              </span>
            )}
          </div>
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-400">
        Press the <span className="text-cyan-300">+</span> /{" "}
        <span className="text-rose-300">−</span> buttons (or your hotkeys) and watch the floating delta,
        pulse, and particles on the real overlay URL.
      </p>
    </div>
  );
}
