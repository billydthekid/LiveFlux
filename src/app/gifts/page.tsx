"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { io as ioClient } from "socket.io-client";
import { FlaskConical, Gift, Loader2, Plus, RefreshCw, Search } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { useLiveState } from "@/lib/live-state";
import { getBackendUrl } from "@/lib/backend-url";

/** Module-level socket — reused across re-mounts to avoid connection leaks. */
const sharedSocket = ioClient(getBackendUrl(), { autoConnect: true });

const sampleGifts = ["Rose", "Heart", "TikTok", "Perfume", "Flowers", "Cat", "Love", "Mic"];
const fallbackIcons: Record<string, string> = {
  Rose: "🌹",
  Heart: "💖",
  TikTok: "🎵",
  Perfume: "🧴",
  Flowers: "💐",
  Cat: "🐱",
  Love: "💝",
  Mic: "🎤",
};

type GiftRow = {
  id: string;
  name: string;
  coins: number;
  count: number;
  iconUrl?: string;
};

export default function GiftsPage() {
  const router = useRouter();
  const { backendUrl, status, statusText } = useLiveState();
  const [query, setQuery] = useState("");
  const [giftCatalog, setGiftCatalog] = useState<GiftRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [lastImportAt, setLastImportAt] = useState<number | null>(null);
  const triedAutoImportRef = useRef(false);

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

  const simulateGift = async (giftName: string, iconUrl?: string) => {
    await fetch(`${backendUrl}/api/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "gift", giftName, repeatCount: 1, iconUrl: iconUrl || "" }),
    });
  };

  const refresh = async () => {
    const response = await fetch(`${backendUrl}/api/gifts`);
    const data = await response.json();
    setGiftCatalog(data.gifts || []);
  };

  const runImport = async () => {
    setImporting(true);
    try {
      await fetch(`${backendUrl}/api/gifts/import-th`, { method: "POST" });
    } catch {
      /* fall through to seed */
    }
    try {
      await fetch(`${backendUrl}/api/gifts/seed`, { method: "POST" });
    } catch {
      /* ignore */
    }
    await refresh();
    setLastImportAt(Date.now());
    setImporting(false);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const response = await fetch(`${backendUrl}/api/gifts`);
      const data = await response.json();
      if (cancelled) return;
      const list: GiftRow[] = data.gifts || [];
      setGiftCatalog(list);
      if (list.length === 0 && !triedAutoImportRef.current) {
        triedAutoImportRef.current = true;
        await runImport();
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backendUrl]);

  useEffect(() => {
    const handler = (cfg: { giftCatalog?: GiftRow[] }) => {
      if (Array.isArray(cfg?.giftCatalog)) {
        setGiftCatalog(
          [...cfg.giftCatalog].sort((a, b) => {
            const ao = Number.isFinite((a as { thOrder?: number }).thOrder)
              ? (a as { thOrder?: number }).thOrder ?? Number.MAX_SAFE_INTEGER
              : Number.MAX_SAFE_INTEGER;
            const bo = Number.isFinite((b as { thOrder?: number }).thOrder)
              ? (b as { thOrder?: number }).thOrder ?? Number.MAX_SAFE_INTEGER
              : Number.MAX_SAFE_INTEGER;
            return ao - bo;
          }),
        );
      }
    };
    sharedSocket.on("config", handler);
    return () => {
      sharedSocket.off("config", handler);
    };
  }, []);

  const goAddEvent = (giftName: string) => {
    router.push(`/events?gift=${encodeURIComponent(giftName)}&open=1`);
  };

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    if (giftCatalog.length > 0) {
      return giftCatalog.filter((gift) => gift.name.toLowerCase().includes(q));
    }
    return sampleGifts
      .filter((gift) => gift.toLowerCase().includes(q))
      .map((name) => ({ id: name, name, coins: 1, count: 0, iconUrl: "" }));
  }, [query, giftCatalog]);

  return (
    <DashboardShell
      statusText={statusText}
      isConnected={status.connected}
      onConnectClick={status.connected ? disconnectLive : connectLive}
    >
      <section className="lf-glass rounded-3xl p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-pink-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-pink-300 ring-1 ring-pink-400/30">
              <Gift className="size-3.5" />
              Gift catalog
            </div>
            <h2 className="mt-3 text-2xl font-bold text-white">All TikTok gifts</h2>
            <p className="mt-1 text-sm text-slate-400">
              Click a gift to test it (or hit <strong className="text-white">Add Event</strong> to set up a trigger).
            </p>
          </div>
          <button
            type="button"
            onClick={runImport}
            disabled={importing}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-2.5 text-xs font-bold text-cyan-100 hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {importing ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            {importing ? "Loading…" : "Refresh from TikTok TH"}
          </button>
        </div>

        {importing && giftCatalog.length === 0 && (
          <div className="mb-4 flex items-center gap-3 rounded-2xl border border-cyan-400/25 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-100">
            <Loader2 className="size-4 animate-spin" />
            <span>Fetching gift catalog…</span>
          </div>
        )}
        {!importing && lastImportAt && giftCatalog.length > 0 && (
          <div className="mb-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
            Updated {giftCatalog.length} gifts.
          </div>
        )}

        <div className="relative mb-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-cyan-400/70" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search gifts…"
            className="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-10 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/40"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filtered.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">
              No gifts match &quot;{query}&quot;
            </div>
          ) : (
            filtered.map((gift) => (
              <div
                key={gift.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:border-cyan-400/30 hover:bg-white/[0.05]"
              >
                <div
                  className="flex h-20 items-center justify-center bg-gradient-to-b from-white/[0.04] to-transparent"
                >
                  {gift.iconUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={gift.iconUrl} alt={gift.name} className="h-14 w-14 object-contain drop-shadow-lg" />
                  ) : (
                    <span className="text-3xl">{fallbackIcons[gift.name] || "🎁"}</span>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-1 px-3 py-2.5">
                  <div className="truncate text-sm font-semibold text-white" title={gift.name}>
                    {gift.name}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    <span className="text-amber-300">{gift.coins}c</span> · seen {gift.count}×
                  </div>
                </div>
                <div className="flex gap-1 border-t border-white/5 p-1.5">
                  <button
                    type="button"
                    onClick={() => simulateGift(gift.name, gift.iconUrl)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-500/10 py-1.5 text-[10px] font-semibold text-emerald-200 ring-1 ring-emerald-400/30 hover:bg-emerald-500/20"
                  >
                    <FlaskConical className="size-3" />
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={() => goAddEvent(gift.name)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-500 py-1.5 text-[10px] font-bold text-white shadow-[0_6px_14px_-6px_rgba(34,211,238,0.7)] hover:from-cyan-400 hover:to-blue-400"
                  >
                    <Plus className="size-3" />
                    Add Event
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </DashboardShell>
  );
}
