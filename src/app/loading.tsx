import { LIVE_FLUX_LOGO_SRC } from "@/lib/branding";

export default function Loading() {
  return (
    <div className="fixed inset-0 z-[100] flex min-h-screen flex-col items-center justify-center overflow-hidden bg-lf-canvas text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(59,130,246,0.14),transparent_55%),radial-gradient(ellipse_60%_40%_at_100%_50%,rgba(59,130,246,0.08),transparent_50%),radial-gradient(ellipse_50%_40%_at_0%_80%,rgba(59,130,246,0.06),transparent_45%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:radial-gradient(circle_at_20%_30%,rgba(34,211,238,0.15)_0,transparent_2px),radial-gradient(circle_at_80%_20%,rgba(168,85,247,0.12)_0,transparent_2px),radial-gradient(circle_at_60%_70%,rgba(34,211,238,0.1)_0,transparent_2px)] [background-size:120px_120px]" />

      <div className="relative z-10 flex flex-col items-center px-6">
        <div className="relative mb-8 rounded-2xl border border-blue-500/25 bg-lf-panel/80 p-6 shadow-[0_0_40px_-8px_rgba(59,130,246,0.35)] backdrop-blur-xl">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500/10 via-transparent to-blue-600/10" />
          <img
            src={LIVE_FLUX_LOGO_SRC}
            alt="LiveFlux"
            width={72}
            height={72}
            decoding="async"
            fetchPriority="high"
            className="relative mx-auto h-16 w-auto max-w-[200px] object-contain drop-shadow-[0_0_18px_rgba(59,130,246,0.45)] animate-pulse"
          />
        </div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.35em] text-blue-300/90">LiveFlux</p>
        <p className="mb-8 text-sm text-slate-500">Loading…</p>
        <div className="h-1 w-64 overflow-hidden rounded-full bg-slate-800/90 ring-1 ring-blue-500/20">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 via-blue-400 to-blue-500 opacity-90"
            style={{ animation: "lf-bar 2.2s ease-in-out infinite" }}
          />
        </div>
        <div className="relative mt-3 h-3 w-64 overflow-hidden rounded-md bg-slate-900/80">
          <div
            className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-blue-400/25 to-transparent"
            style={{ animation: "lf-shimmer 2.4s ease-in-out infinite" }}
          />
        </div>
        <p className="mt-10 text-xs text-slate-600">Syncing…</p>
      </div>
    </div>
  );
}
