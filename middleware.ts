import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { isAuthGateEnabled } from "@/lib/auth-gate";

export async function middleware(req: NextRequest) {
  const gate = isAuthGateEnabled();
  if (!gate) {
    return NextResponse.next();
  }
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) {
    const url = new URL("/login", req.url);
    const returnTo = `${req.nextUrl.pathname}${req.nextUrl.search}` || "/setup";
    if (!returnTo.startsWith("/login")) {
      url.searchParams.set("callbackUrl", returnTo);
    }
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

/** ต้องระบุพาธตรงๆ — รูปแบบ `/setup/:path*` มักไม่ match `/setup` เปล่า (เลยไม่บังคับล็อกอิน) */
export const config = {
  matcher: ["/", "/setup", "/events", "/gifts", "/logs", "/howto", "/overlay-settings"],
};
