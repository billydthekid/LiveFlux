"use client";

import { Activity, ScrollText, Sparkles } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { useLiveState } from "@/lib/live-state";

export default function LogsPage() {
  const { backendUrl, status, statusText, firedActions, events } = useLiveState();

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

  return (
    <DashboardShell
      statusText={statusText}
      isConnected={status.connected}
      onConnectClick={status.connected ? disconnectLive : connectLive}
    >
      <div className="lf-glass mb-6 rounded-3xl p-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-300 ring-1 ring-cyan-400/30">
          <ScrollText className="size-3.5" />
          System log
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white">Activity feed</h1>
        <p className="mt-1 text-sm text-slate-400">
          See raw events from your live and every action your automation fires.
        </p>
      </div>

      <section className="grid gap-5 lg:grid-cols-2">
        <article className="lf-glass rounded-3xl p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-amber-200">
            <Sparkles className="size-3.5" />
            Action execution log
          </h2>
          <div className="space-y-2 text-sm">
            {firedActions.length === 0 && (
              <div className="rounded-xl border border-dashed border-white/10 p-4 text-center text-slate-500">
                No actions fired yet.
              </div>
            )}
            {firedActions.map((item) => (
              <div
                key={item}
                className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-xs text-slate-200"
              >
                {item}
              </div>
            ))}
          </div>
        </article>

        <article className="lf-glass rounded-3xl p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-cyan-200">
            <Activity className="size-3.5" />
            Live event log
          </h2>
          <div className="space-y-2 text-sm">
            {events.length === 0 && (
              <div className="rounded-xl border border-dashed border-white/10 p-4 text-center text-slate-500">
                No events yet.
              </div>
            )}
            {events.map((event, i) => (
              <div
                key={`${event.ts}-${i}`}
                className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-200"
              >
                <span className="mr-2 inline-block rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  {event.type}
                </span>
                {event.user}
                {event.giftName ? ` · ${event.giftName} × ${event.repeatCount || 1}` : ""}
                {event.viewerCount ? ` · viewers ${event.viewerCount}` : ""}
                {event.memberCount ? ` · members ${event.memberCount}` : ""}
              </div>
            ))}
          </div>
        </article>
      </section>
    </DashboardShell>
  );
}
