"use client";

import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { LIVE_FLUX_LOGO_SRC } from "@/lib/branding";
import { friendlyOAuthMessage, useI18n } from "@/lib/i18n";
import { LanguageToggle } from "@/components/language-toggle";

export function LoginClient({ mode }: { mode: "discord" | "local" }) {
  const { lang, t } = useI18n();
  const search = useSearchParams();
  const callbackUrl = search.get("callbackUrl") || "/setup";
  const oauthError = search.get("error");
  const [err, setErr] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  const accessDeniedHint =
    oauthError === "AccessDenied" ? (
      <div className="max-w-md rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-center text-sm text-amber-100/95">
        {t("login_access_denied")}
      </div>
    ) : null;

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-5 bg-lf-canvas p-6 text-white">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <LanguageToggle />
      </div>
      <img
        src={LIVE_FLUX_LOGO_SRC}
        alt="LiveFlux"
        width={200}
        height={56}
        decoding="async"
        fetchPriority="high"
        className="h-14 w-auto max-w-[220px] object-contain sm:h-16"
      />
      <h1 className="text-2xl font-semibold">{t("login_title")}</h1>
      <p className="max-w-md text-center text-sm text-slate-400">{mode === "discord" ? t("login_discord") : t("login_dev")}</p>
      <p className="max-w-md text-center text-xs text-slate-600">{t("login_wait")}</p>
      {accessDeniedHint}
      {oauthError && oauthError !== "AccessDenied" && (
        <div className="max-w-md rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-center text-sm text-rose-100/95">
          {friendlyOAuthMessage(lang, oauthError)}
        </div>
      )}
      {err && <div className="rounded border border-rose-400/40 bg-rose-500/10 px-4 py-2 text-sm text-rose-200">{err}</div>}
      <button
        type="button"
        disabled={signingIn}
        onClick={() => {
          if (signingIn) return;
          setSigningIn(true);
          setErr("");
          signIn(mode === "discord" ? "discord" : "local", { callbackUrl })
            .then(() => {})
            .catch(() => {
              setSigningIn(false);
              setErr(t("login_err"));
            });
        }}
        className="rounded-xl bg-blue-600 px-8 py-3 font-semibold text-white shadow-[0_0_24px_-6px_rgba(59,130,246,0.6)] hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-blue-600/55"
      >
        {signingIn ? t("login_signing") : mode === "discord" ? t("login_btn_discord") : t("login_btn_continue")}
      </button>
    </main>
  );
}

export function LoginClientSuspense(props: { mode: "discord" | "local" }) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-lf-canvas text-slate-300">Loading…</main>
      }
    >
      <LoginClient {...props} />
    </Suspense>
  );
}
