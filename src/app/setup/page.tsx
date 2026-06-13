"use client";

import { useState } from "react";
import { Activity, AtSign, Gift, Heart, Link2, MessageCircle, Play, Power, UserPlus } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { useI18n } from "@/lib/i18n";
import { useLiveState } from "@/lib/live-state";

export default function SetupPage() {
  const { t } = useI18n();
  const { backendUrl, status, statusText, savedUsername } = useLiveState();
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);

  const connectLive = async () => {
    const selected = (username || savedUsername).trim();
    if (!selected) return;
    setBusy(true);
    try {
      await fetch(`${backendUrl}/api/live/connect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: selected }),
      });
    } finally {
      setBusy(false);
    }
  };

  const disconnectLive = async () => {
    await fetch(`${backendUrl}/api/live/disconnect`, { method: "POST" });
  };

  const quickSimulate = async (type: string) => {
    await fetch(`${backendUrl}/api/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    });
  };

  return (
    <DashboardShell
      statusText={statusText}
      isConnected={status.connected}
      onConnectClick={status.connected ? disconnectLive : connectLive}
    >
      <section className="mx-auto max-w-3xl">
        {/* Hero */}
        <div className="lf-glass rounded-3xl p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-300 ring-1 ring-cyan-400/30">
            <Activity className="size-3.5" />
            {t("setup_title")}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Connect your TikTok LIVE
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
            Enter your TikTok username (no <code className="text-cyan-300">@</code>). LiveFlux opens
            a tiny bridge to your live room so overlays and events come through automatically.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <AtSign className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-cyan-400/80" />
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/^@/, ""))}
                placeholder={savedUsername || t("setup_placeholder")}
                className="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-10 py-3 text-base text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/40"
              />
            </div>
            {status.connected ? (
              <button
                type="button"
                onClick={() => void disconnectLive()}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-5 py-3 text-sm font-bold text-rose-200 hover:bg-rose-500/20"
              >
                <Power className="size-4" />
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void connectLive()}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 px-5 py-3 text-sm font-bold text-white shadow-[0_10px_30px_-10px_rgba(34,211,238,0.7)] hover:from-cyan-400 hover:to-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Link2 className="size-4" />
                {busy ? "Connecting…" : t("setup_connect")}
              </button>
            )}
          </div>

          <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-3 text-xs text-slate-400">
            {t("setup_user")}:{" "}
            <span className="font-mono text-cyan-300">{savedUsername || "—"}</span>
          </div>
        </div>

        {/* Simulator */}
        <div className="lf-glass mt-6 rounded-3xl p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-amber-200">
            Simulate live events
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            No real live? Fire test events to make sure your Events &amp; overlays react.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { type: "gift", label: "Gift", icon: Gift, color: "#f472b6" },
              { type: "like", label: "Like", icon: Heart, color: "#fb7185" },
              { type: "follow", label: "Follow", icon: UserPlus, color: "#22d3ee" },
              { type: "comment", label: "Comment", icon: MessageCircle, color: "#38bdf8" },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.type}
                  type="button"
                  onClick={() => quickSimulate(s.type)}
                  className="group flex flex-col items-start gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-white/20 hover:bg-white/5"
                >
                  <div
                    className="flex size-9 items-center justify-center rounded-xl"
                    style={{
                      background: `linear-gradient(135deg, ${s.color}33, ${s.color}14)`,
                      border: `1px solid ${s.color}55`,
                    }}
                  >
                    <Icon className="size-4" style={{ color: s.color }} />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{s.label}</div>
                    <div className="text-[11px] text-slate-500">Simulate one event</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Network */}
        <div className="lf-glass mt-6 rounded-3xl p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            {t("setup_network")}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            The local backend bridge address. OBS, your phone on the same Wi-Fi, etc. can all reach here.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 font-mono text-sm text-slate-200">
            <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5">127.0.0.1</div>
            <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5">4567</div>
          </div>
        </div>

        <div className="mt-4 inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Play className="size-3.5" />
          Pro tip: keep an OBS Browser Source open on{" "}
          <code className="rounded bg-white/5 px-1.5 py-0.5 text-cyan-300">/overlay</code> while you build events.
        </div>
      </section>
    </DashboardShell>
  );
}
