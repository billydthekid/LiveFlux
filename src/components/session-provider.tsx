"use client";

import { SessionProvider, signOut } from "next-auth/react";
import { useEffect, useRef } from "react";
import { LanguageProvider } from "@/lib/i18n";

/** Drop stale session cookies (e.g. encrypted with Vercel secret while local dev uses another). */
function StaleSessionGuard() {
  const cleared = useRef(false);
  useEffect(() => {
    if (cleared.current || typeof window === "undefined") return;
    const key = "lf-auth-stale-cleared";
    if (sessionStorage.getItem(key)) return;

    const onError = (event: PromiseRejectionEvent) => {
      const msg = String(event.reason?.message || event.reason || "");
      if (!/decryption operation failed|JWEDecryptionFailed/i.test(msg)) return;
      cleared.current = true;
      sessionStorage.setItem(key, "1");
      void signOut({ redirect: false }).then(() => {
        window.location.href = "/login?error=SessionExpired";
      });
    };
    window.addEventListener("unhandledrejection", onError);
    return () => window.removeEventListener("unhandledrejection", onError);
  }, []);
  return null;
}

export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider refetchOnWindowFocus={false} refetchWhenOffline={false}>
      <StaleSessionGuard />
      <LanguageProvider>{children}</LanguageProvider>
    </SessionProvider>
  );
}
