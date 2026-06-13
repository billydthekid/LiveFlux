"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ChevronDown,
  CircleHelp,
  Gift,
  Home,
  LayoutPanelTop,
  Link2,
  Power,
  ScrollText,
  Search,
} from "lucide-react";
import { LIVE_FLUX_LOGO_SRC } from "@/lib/branding";
import type { I18nKey } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n";
import { LanguageToggle } from "@/components/language-toggle";
import { BackendHealthBanner } from "@/components/backend-health-banner";

const authGate = process.env.NEXT_PUBLIC_AUTH_GATE === "1";

const OVERLAY_SUB = [
  { hash: "obs" as const, labelKey: "overlay_sub_obs" as const },
  { hash: "feed" as const, labelKey: "overlay_sub_feed" as const },
  { hash: "win" as const, labelKey: "overlay_sub_win" as const },
  { hash: "random" as const, labelKey: "overlay_sub_random" as const },
];

const primaryNav = [
  { href: "/setup", icon: Home, labelKey: "nav_dashboard" as const, shortKey: "nav_dashboard_short" as const },
  { href: "/overlay-settings", icon: LayoutPanelTop, labelKey: "nav_overlays" as const, shortKey: "nav_overlays_short" as const },
  { href: "/events", icon: Activity, labelKey: "nav_actions" as const, shortKey: "nav_actions_short" as const },
  { href: "/gifts", icon: Gift, labelKey: "nav_gifts" as const, shortKey: "nav_gifts_short" as const },
  { href: "/logs", icon: ScrollText, labelKey: "nav_logs" as const, shortKey: "nav_logs_short" as const },
  { href: "/howto", icon: CircleHelp, labelKey: "nav_howto" as const, shortKey: "nav_howto_short" as const },
] as const;

function breadcrumbFor(path: string, hash: string, t: (k: I18nKey) => string): { main: string; sub?: string } {
  if (path.startsWith("/setup")) return { main: t("crumb_setup_main"), sub: t("crumb_setup_sub") };
  if (path.startsWith("/overlay-settings")) {
    const h = (hash || "obs").toLowerCase();
    const subKey =
      h === "feed"
        ? ("crumb_overlay_feed" as const)
        : h === "win"
          ? ("crumb_overlay_win" as const)
          : h === "random"
            ? ("crumb_overlay_random" as const)
            : ("crumb_overlay_obs" as const);
    return { main: t("crumb_overlays"), sub: t(subKey) };
  }
  if (path.startsWith("/events")) return { main: t("crumb_events_main"), sub: t("crumb_events_sub") };
  if (path.startsWith("/gifts")) return { main: t("crumb_gifts_main"), sub: t("crumb_gifts_sub") };
  if (path.startsWith("/logs")) return { main: t("crumb_logs_main"), sub: t("crumb_logs_sub") };
  if (path.startsWith("/howto")) return { main: t("crumb_howto_main"), sub: t("crumb_howto_sub") };
  if (path.startsWith("/login")) return { main: t("crumb_login") };
  return { main: "LiveFlux" };
}

function navActive(pathname: string, itemHref: string): boolean {
  if (itemHref === "/setup") return pathname === "/setup" || pathname === "/";
  return pathname === itemHref || pathname.startsWith(`${itemHref}/`);
}

export function DashboardShell({
  children,
  statusText,
  onConnectClick,
  isConnected,
}: {
  children: React.ReactNode;
  statusText: string;
  onConnectClick?: () => void;
  isConnected: boolean;
}) {
  const { t } = useI18n();
  const pathname = usePathname() || "";
  const router = useRouter();
  const { status, data: session } = useSession();
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [hash, setHash] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [overlayExpanded, setOverlayExpanded] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const syncHash = useCallback(() => {
    if (typeof window === "undefined") return;
    setHash((window.location.hash || "").replace(/^#/, ""));
  }, []);

  useEffect(() => {
    const on = () => syncHash();
    const id = requestAnimationFrame(() => syncHash());
    window.addEventListener("hashchange", on);
    window.addEventListener("liveflux-hash", on);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("hashchange", on);
      window.removeEventListener("liveflux-hash", on);
    };
  }, [pathname, syncHash]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!profileRef.current?.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  useEffect(() => {
    if (!authGate) return;
    if (status === "loading") return;
    if (status !== "unauthenticated") return;

    if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    redirectTimerRef.current = setTimeout(() => {
      redirectTimerRef.current = null;
      const target = `/login?callbackUrl=${encodeURIComponent(pathname || "/setup")}`;
      router.replace(target);
    }, 600);

    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    };
  }, [status, pathname, router]);

  const crumb = useMemo(() => breadcrumbFor(pathname, hash, t), [pathname, hash, t]);
  const onOverlayRoute = pathname.startsWith("/overlay-settings");

  const goOverlaySub = useCallback(
    (subHash: string) => {
      const base = "/overlay-settings";
      const h = subHash.replace(/^#/, "");
      if (!pathname.startsWith(base)) {
        router.push(`${base}#${h}`);
        return;
      }
      if (typeof window === "undefined") return;
      const nextHash = `#${h}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${nextHash}`);
      }
      window.dispatchEvent(new Event("liveflux-hash"));
    },
    [pathname, router],
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (onOverlayRoute) setOverlayExpanded(true);
      else setOverlayExpanded(false);
    });
    return () => cancelAnimationFrame(id);
  }, [onOverlayRoute]);

  if (authGate && status === "loading") {
    return (
      <div className="lf-aurora flex min-h-screen flex-col items-center justify-center gap-2 px-6 text-center text-slate-400">
        <p className="text-sm font-medium text-slate-200">{t("shell_checking_auth")}</p>
        <p className="max-w-sm text-xs text-slate-500">{t("shell_checking_auth_hint")}</p>
      </div>
    );
  }

  if (authGate && status === "unauthenticated") {
    return (
      <div className="lf-aurora flex min-h-screen flex-col items-center justify-center gap-2 px-6 text-center text-slate-400">
        <p className="text-sm font-medium text-slate-200">{t("shell_redirect_login")}</p>
        <p className="max-w-sm text-xs text-slate-500">{t("shell_redirect_login_hint")}</p>
      </div>
    );
  }

  const navActiveCls =
    "bg-gradient-to-r from-cyan-500/20 to-blue-500/10 text-white ring-1 ring-cyan-400/40 shadow-[0_8px_24px_-12px_rgba(34,211,238,0.55)]";
  const navIdleCls = "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100";

  return (
    <div className="lf-aurora min-h-screen text-slate-100">
      <BackendHealthBanner />
      <header className="sticky top-0 z-40 flex h-[56px] shrink-0 items-center gap-2 border-b border-white/5 bg-[#0a0e22]/80 px-3 backdrop-blur-xl sm:gap-3 sm:px-5">
        <Link href="/setup" className="flex shrink-0 items-center gap-2 rounded-xl p-1 transition hover:bg-white/5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={LIVE_FLUX_LOGO_SRC}
            alt="LiveFlux"
            width={32}
            height={32}
            decoding="async"
            className="size-8 rounded-lg object-contain ring-1 ring-cyan-400/30"
          />
          <span className="hidden text-base font-extrabold tracking-tight text-white sm:inline">
            Live<span className="text-cyan-300">Flux</span>
          </span>
        </Link>

        <div className="hidden min-w-0 flex-1 items-center gap-2 text-sm md:flex">
          <span className="text-slate-700">/</span>
          <span className="truncate font-medium text-slate-200">{crumb.main}</span>
          {crumb.sub && (
            <>
              <span className="text-slate-700">/</span>
              <span className="truncate text-slate-500">{crumb.sub}</span>
            </>
          )}
        </div>

        <div className="mx-auto flex min-w-0 max-w-[140px] flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 sm:max-w-[240px] sm:px-3">
          <Search className="size-3.5 shrink-0 text-cyan-400/70" />
          <input
            placeholder={t("shell_search")}
            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-500 sm:text-sm"
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <LanguageToggle />
          <div
            className={`hidden max-w-[200px] truncate rounded-full px-2.5 py-1 text-[10px] font-medium sm:block sm:max-w-[240px] sm:px-3 sm:text-xs ${
              isConnected
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                : "bg-rose-500/15 text-rose-200 ring-1 ring-rose-500/30"
            }`}
            title={statusText}
          >
            <span className={`mr-1.5 inline-block size-1.5 rounded-full ${isConnected ? "bg-emerald-400" : "bg-rose-400"}`} />
            {statusText}
          </div>
          {isConnected ? (
            onConnectClick && (
              <button
                type="button"
                onClick={onConnectClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-[11px] font-bold text-rose-200 ring-1 ring-rose-500/30 hover:bg-rose-500/15 sm:px-4 sm:text-sm"
              >
                <Power className="size-3.5 shrink-0" />
                <span className="hidden sm:inline">{t("shell_disconnect")}</span>
                <span className="sm:hidden">{t("shell_disconnect_short")}</span>
              </button>
            )
          ) : (
            <Link
              href="/setup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 px-3 py-2 text-[11px] font-bold text-white shadow-[0_8px_20px_-8px_rgba(34,211,238,0.7)] hover:from-cyan-400 hover:to-blue-400 sm:px-4 sm:text-sm"
            >
              <Link2 className="size-3.5 shrink-0" />
              <span className="hidden sm:inline">{t("shell_connect")}</span>
              <span className="sm:hidden">{t("shell_connect_short")}</span>
            </Link>
          )}

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] py-1 pl-1 pr-1.5 hover:bg-white/10 sm:pr-2"
            >
              <span className="flex size-7 items-center justify-center rounded-md bg-gradient-to-br from-cyan-500/40 to-blue-500/30 text-[11px] font-bold text-white sm:size-8 sm:text-xs">
                {(session?.user?.name || session?.user?.email || "?").slice(0, 1).toUpperCase()}
              </span>
              <ChevronDown className={`hidden size-4 text-slate-500 transition sm:block ${profileOpen ? "rotate-180" : ""}`} />
            </button>
            {profileOpen && (
              <div className="lf-glass absolute right-0 top-full z-50 mt-1 w-60 rounded-2xl py-2 shadow-2xl">
                <div className="border-b border-white/5 px-3 pb-2 pt-1">
                  <div className="truncate text-sm font-semibold text-white">{session?.user?.name || t("shell_user")}</div>
                  <div className="truncate text-[11px] text-slate-500">{session?.user?.email || "—"}</div>
                  <div
                    className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      isConnected ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-200"
                    }`}
                  >
                    <span className={`size-1.5 rounded-full ${isConnected ? "bg-emerald-400" : "bg-rose-400"}`} />
                    {isConnected ? t("shell_live_on") : t("shell_live_off")}
                  </div>
                </div>
                {status === "authenticated" && (
                  <button
                    type="button"
                    onClick={() => signOut({ callbackUrl: "/login" })}
                    className="mx-2 mt-2 w-[calc(100%-16px)] rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-left text-xs font-semibold text-rose-200 hover:bg-rose-500/10"
                  >
                    {t("shell_sign_out")}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-56px)]">
        <aside className="lf-no-scrollbar flex w-[76px] shrink-0 flex-col border-r border-white/5 bg-[#070a1a]/70 py-3 backdrop-blur-xl sm:w-[212px] sm:px-2.5">
          <nav className="flex flex-1 flex-col gap-1 px-1.5 sm:gap-1">
            {primaryNav.map((item) => {
              const active = navActive(pathname, item.href);
              const isOverlay = item.href === "/overlay-settings";

              if (isOverlay) {
                const rowActive = active;
                return (
                  <div key={item.href} className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (onOverlayRoute) setOverlayExpanded((e) => !e);
                        else router.push("/overlay-settings#obs");
                      }}
                      className={`group flex w-full flex-col items-center gap-0.5 rounded-xl px-1 py-2.5 text-left text-[10px] font-semibold transition sm:flex-row sm:items-center sm:gap-2.5 sm:px-3 sm:text-[13px] ${
                        rowActive ? navActiveCls : navIdleCls
                      }`}
                    >
                      <item.icon className="size-[22px] shrink-0 sm:size-[18px]" />
                      <span className="max-w-[60px] text-center leading-[1.15] sm:hidden">{t(item.shortKey)}</span>
                      <span className="hidden min-w-0 flex-1 truncate sm:inline">{t(item.labelKey)}</span>
                      <ChevronDown
                        className={`size-3 shrink-0 text-slate-500 transition sm:ml-auto sm:size-4 ${
                          overlayExpanded && onOverlayRoute ? "rotate-180" : ""
                        }`}
                        aria-hidden
                      />
                    </button>
                    {overlayExpanded && onOverlayRoute && (
                      <div className="relative z-10 flex flex-col gap-0.5 border-l border-cyan-400/20 py-1 pl-1.5 sm:ml-3 sm:pl-3">
                        {OVERLAY_SUB.map((s) => {
                          const subActive = (hash || "obs") === s.hash;
                          return (
                            <button
                              key={s.hash}
                              type="button"
                              onClick={() => goOverlaySub(s.hash)}
                              className={`w-full cursor-pointer rounded-lg px-2 py-1.5 text-left text-[10px] transition sm:py-2 sm:text-xs ${
                                subActive
                                  ? "bg-white/[0.06] font-semibold text-cyan-200"
                                  : "text-slate-500 hover:bg-white/5 hover:text-slate-200"
                              }`}
                            >
                              <span className="line-clamp-2 sm:line-clamp-none">{t(s.labelKey)}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group flex flex-col items-center gap-0.5 rounded-xl px-1 py-2.5 text-[10px] font-semibold transition sm:flex-row sm:items-center sm:gap-2.5 sm:px-3 sm:text-[13px] ${
                    active ? navActiveCls : navIdleCls
                  }`}
                >
                  <item.icon className="size-[22px] shrink-0 sm:size-[18px]" />
                  <span className="max-w-[60px] text-center leading-[1.15] sm:hidden">{t(item.shortKey)}</span>
                  <span className="hidden max-w-[120px] truncate text-center sm:inline sm:max-w-none sm:text-left">
                    {t(item.labelKey)}
                  </span>
                </Link>
              );
            })}
          </nav>
          <div className="hidden px-2 pt-2 text-[10px] text-slate-600 sm:block">v2 · cleaner UX</div>
        </aside>

        <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6" style={{ pointerEvents: "auto" }}>{children}</main>
      </div>
    </div>
  );
}
