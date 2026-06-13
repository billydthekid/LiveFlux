"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="fixed inset-0 z-[100] flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#050508] px-6 text-[#e2e8f0]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(251,113,133,0.1),transparent_50%)]" />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-rose-500/25 bg-[#0c0f14]/85 p-8 shadow-[0_0_48px_-12px_rgba(251,113,133,0.25)] backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-rose-400/30 bg-rose-500/10 text-2xl text-rose-300">
            ⚠
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">สัญญาณขัดข้อง</h1>
            <p className="text-xs text-rose-200/80">LiveFlux · runtime error</p>
          </div>
        </div>
        <p className="mb-4 rounded-lg border border-slate-700/80 bg-black/40 px-3 py-2 font-mono text-xs leading-relaxed text-cyan-100/90 break-words">
          {error.message || "Unknown error"}
        </p>
        {error.digest && (
          <p className="mb-4 font-mono text-[10px] text-slate-600">
            digest: {error.digest}
          </p>
        )}
        <button
          type="button"
          onClick={() => reset()}
          className="w-full rounded-xl border border-cyan-500/40 bg-gradient-to-r from-cyan-600/30 to-purple-600/30 py-3 text-sm font-semibold text-cyan-100 shadow-[0_0_20px_-4px_rgba(34,211,238,0.35)] transition hover:border-cyan-400/60 hover:from-cyan-500/40 hover:to-purple-500/40"
        >
          ลองใหม่
        </button>
      </div>
    </div>
  );
}
