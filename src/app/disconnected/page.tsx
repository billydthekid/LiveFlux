import Link from "next/link";

export default function DisconnectedPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#050508] px-6 text-[#e2e8f0]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(34,211,238,0.08),transparent_45%)]" />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-amber-500/20 bg-[#0c0f14]/85 p-8 text-center shadow-[0_0_40px_-10px_rgba(251,191,36,0.2)] backdrop-blur-xl">
        <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/10">
          <span className="relative flex size-3 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)] animate-pulse" />
        </div>
        <h1 className="text-xl font-bold text-white">TikTok LIVE ขาดการเชื่อมต่อ</h1>
        <p className="mt-2 text-sm text-slate-400">สัญญาณห้องไลฟ์หลุด — ตรวจ backend และกด Connect ที่แดชบอร์ด</p>
        <div className="mt-6 h-1 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-amber-400 to-cyan-400 opacity-80 animate-pulse" />
        </div>
        <Link
          href="/setup"
          className="mt-8 inline-block w-full rounded-xl border border-cyan-500/35 py-3 text-sm font-semibold text-cyan-200 transition hover:border-cyan-400/55 hover:bg-cyan-500/10"
        >
          ไปหน้า Setup
        </Link>
      </div>
    </div>
  );
}
