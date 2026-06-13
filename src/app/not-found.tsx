import Link from "next/link";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#050508] px-6 text-[#e2e8f0]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_100%,rgba(168,85,247,0.12),transparent_55%)]" />
      <div className="relative z-10 text-center">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.4em] text-purple-300/90">Lost signal</p>
        <h1 className="bg-gradient-to-b from-white via-cyan-100 to-slate-500 bg-clip-text text-7xl font-black tabular-nums tracking-tighter text-transparent drop-shadow-[0_0_24px_rgba(34,211,238,0.35)] sm:text-8xl">
          404
        </h1>
        <p className="mx-auto mt-4 max-w-sm text-sm text-slate-400">ไม่พบหน้าที่ต้องการ — เส้นทางนี้ไม่มีใน LiveFlux</p>
        <Link
          href="/setup"
          className="mt-8 inline-flex rounded-xl border border-cyan-500/35 bg-[#0c0f14]/90 px-8 py-3 text-sm font-semibold text-cyan-200 shadow-[0_0_24px_-6px_rgba(34,211,238,0.3)] backdrop-blur transition hover:border-cyan-400/50 hover:text-white"
        >
          กลับหน้าแรก
        </Link>
      </div>
    </div>
  );
}
