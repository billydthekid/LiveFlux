import Link from "next/link";

export default function AuthErrorPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#050508] px-6 text-[#e2e8f0]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(244,63,94,0.12),transparent_50%)]" />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-rose-500/25 bg-[#0c0f14]/85 p-8 shadow-[0_0_40px_-10px_rgba(244,63,94,0.2)] backdrop-blur-xl">
        <h1 className="text-lg font-bold text-white">Discord · สิทธิ์ไม่พอ</h1>
        <p className="mt-1 text-sm font-medium text-rose-200/90">Required Discord Role Missing</p>
        <p className="mt-4 text-sm leading-relaxed text-slate-400">
          บัญชี Discord ของคุณไม่มี role ที่ระบบกำหนด หรือบอทยังไม่ได้อยู่ในเซิร์ฟ / ตั้งค่า env ไม่ครบ
        </p>
        <Link
          href="/login"
          className="mt-8 block w-full rounded-xl border border-purple-500/35 bg-purple-500/10 py-3 text-center text-sm font-semibold text-purple-100 transition hover:border-purple-400/50 hover:bg-purple-500/15"
        >
          กลับไปล็อกอิน
        </Link>
      </div>
    </div>
  );
}
