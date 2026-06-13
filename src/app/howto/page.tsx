"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import type { I18nKey } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n";
import { useLiveState } from "@/lib/live-state";

const SECTIONS: Array<{ title: I18nKey; body: I18nKey }> = [
  { title: "howto_lang_title", body: "howto_lang_body" },
  { title: "howto_sign_title", body: "howto_sign_body" },
  { title: "howto_setup_title", body: "howto_setup_body" },
  { title: "howto_overlay_title", body: "howto_overlay_body" },
  { title: "howto_actions_title", body: "howto_actions_body" },
  { title: "howto_random_title", body: "howto_random_body" },
  { title: "howto_gifts_logs_title", body: "howto_gifts_logs_body" },
];

function ProseBlocks({ text }: { text: string }) {
  const blocks = text.split(/\n\n/).filter(Boolean);
  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-300">
      {blocks.map((block, i) => (
        <p key={i} className="whitespace-pre-line">
          {block}
        </p>
      ))}
    </div>
  );
}

export default function HowToPage() {
  const { t } = useI18n();
  const { backendUrl, status, statusText } = useLiveState();

  const connectLive = async () => {
    await fetch(`${backendUrl}/api/live/connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: status.username || "" }),
    });
  };
  const disconnectLive = async () => {
    await fetch(`${backendUrl}/api/live/disconnect`, { method: "POST" });
  };

  return (
    <DashboardShell
      statusText={statusText}
      isConnected={status.connected}
      onConnectClick={status.connected ? disconnectLive : connectLive}
    >
      <section className="mx-auto max-w-3xl space-y-6">
        <header className="rounded-xl border border-blue-500/15 bg-lf-panel p-5 sm:p-6">
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">{t("howto_page_title")}</h1>
          <p className="mt-2 text-sm text-slate-400">{t("howto_lead")}</p>
        </header>

        <div className="space-y-4">
          {SECTIONS.map((s) => (
            <article key={s.title} className="rounded-xl border border-blue-500/10 bg-lf-panel/80 p-4 sm:p-5">
              <h2 className="text-base font-semibold text-blue-200">{t(s.title)}</h2>
              <div className="mt-3 border-t border-blue-500/10 pt-3">
                <ProseBlocks text={t(s.body)} />
              </div>
            </article>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}
