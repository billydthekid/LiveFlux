"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { getBackendUrl } from "@/lib/backend-url";

/**
 * Shown when the cloud-hosted frontend cannot reach the local backend.
 * Users need to download the LiveFlux desktop app (which bundles the backend).
 */
const DOWNLOAD_URL =
  process.env.NEXT_PUBLIC_DESKTOP_DOWNLOAD_URL?.trim() ||
  "https://github.com/your-org/liveflux/releases/latest";

export function BackendHealthBanner() {
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const url = getBackendUrl();
        const res = await fetch(`${url}/api/health`, {
          method: "GET",
          mode: "cors",
          cache: "no-store",
          signal: AbortSignal.timeout?.(2500),
        });
        if (!cancelled) setOk(res.ok);
      } catch {
        if (!cancelled) setOk(false);
      }
    };
    void check();
    const id = window.setInterval(check, 10000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  if (ok !== false) return null;

  return (
    <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-100">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[260px]">
          <div className="font-semibold text-amber-200">LiveFlux Desktop not detected</div>
          <div className="mt-0.5 text-[11px] text-amber-100/80">
            The dashboard talks to a local engine on your PC. Install LiveFlux Desktop to connect to your TikTok LIVE.
          </div>
        </div>
        <a
          href={DOWNLOAD_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
        >
          <Download className="size-3.5" />
          Download desktop app
        </a>
      </div>
    </div>
  );
}
