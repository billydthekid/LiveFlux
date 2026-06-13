"use client";

import { useI18n } from "@/lib/i18n";

export function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div
      className={`inline-flex rounded-lg border border-blue-500/25 bg-[#0a1020]/90 p-0.5 shadow-[0_0_12px_-4px_rgba(59,130,246,0.4)] ${className}`}
      role="group"
      aria-label="Language"
    >
      <button
        type="button"
        onClick={() => setLang("th")}
        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition sm:px-2.5 sm:text-xs ${
          lang === "th" ? "bg-blue-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
        }`}
      >
        {t("lang_th")}
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition sm:px-2.5 sm:text-xs ${
          lang === "en" ? "bg-blue-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
        }`}
      >
        {t("lang_en")}
      </button>
    </div>
  );
}
