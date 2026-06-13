"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Loader2, Search, Trash2, Upload } from "lucide-react";
import { getBackendUrl } from "@/lib/backend-url";

/* -------------------------------------------------------------------------- */
/* Shared font types                                                          */
/* -------------------------------------------------------------------------- */

export type UploadedFontMeta = {
  id: string;
  name: string;
  ext: string;
  format: string;
  sizeBytes?: number;
  url?: string;
};

/** Hand-picked safe families that are basically guaranteed to render. */
export const WEB_SAFE_FONTS = [
  "Inter, system-ui, sans-serif",
  "system-ui, sans-serif",
  "Sarabun, system-ui, sans-serif",
  "Roboto, system-ui, sans-serif",
  "Arial, sans-serif",
  "Helvetica, Arial, sans-serif",
  "Verdana, sans-serif",
  "Tahoma, sans-serif",
  "Trebuchet MS, sans-serif",
  "Georgia, serif",
  "Times New Roman, Times, serif",
  "Courier New, monospace",
  "Consolas, monospace",
  "Impact, sans-serif",
] as const;

/* -------------------------------------------------------------------------- */
/* @font-face injector                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Auto-injects a single <style> tag containing one @font-face per uploaded
 * font.  Safe to call from every overlay page — it reuses the same node and
 * updates the contents when the font list changes.
 */
export function useUploadedFontFaces(fonts: UploadedFontMeta[]) {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const id = "lf-uploaded-fonts";
    let el = document.getElementById(id) as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement("style");
      el.id = id;
      document.head.appendChild(el);
    }
    const backend = getBackendUrl();
    el.textContent = fonts
      .map((f) => {
        const url = f.url || `${backend}/api/fonts/${f.id}`;
        const safeFamily = f.name.replace(/"/g, "");
        const format = f.format || "truetype";
        return `@font-face{font-family:"${safeFamily}";src:url("${url}") format("${format}");font-display:swap;}`;
      })
      .join("\n");
  }, [fonts]);
}

/* -------------------------------------------------------------------------- */
/* Local Font Access API                                                      */
/* -------------------------------------------------------------------------- */

type LocalFontInfo = {
  family: string;
  fullName?: string;
  style?: string;
};

type LocalFontsState = {
  status: "idle" | "loading" | "ready" | "denied" | "unsupported";
  fonts: LocalFontInfo[];
  /** Trigger the permission prompt + load fonts. */
  load: () => Promise<void>;
  error?: string;
};

type QueryLocalFontsFn = () => Promise<LocalFontInfo[]>;

export function useLocalSystemFonts(): LocalFontsState {
  const [status, setStatus] = useState<LocalFontsState["status"]>("idle");
  const [fonts, setFonts] = useState<LocalFontInfo[]>([]);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const fn = (window as unknown as { queryLocalFonts?: QueryLocalFontsFn }).queryLocalFonts;
    if (typeof fn !== "function") setStatus("unsupported");
  }, []);

  const load = useCallback(async () => {
    if (typeof window === "undefined") return;
    const fn = (window as unknown as { queryLocalFonts?: QueryLocalFontsFn }).queryLocalFonts;
    if (typeof fn !== "function") {
      setStatus("unsupported");
      return;
    }
    setStatus("loading");
    setError(undefined);
    try {
      const list = await fn();
      // Deduplicate by family — we don't need every weight/style separately.
      const seen = new Set<string>();
      const dedup: LocalFontInfo[] = [];
      for (const item of list) {
        if (!item?.family || seen.has(item.family)) continue;
        seen.add(item.family);
        dedup.push({
          family: item.family,
          fullName: item.fullName,
          style: item.style,
        });
      }
      dedup.sort((a, b) => a.family.localeCompare(b.family));
      setFonts(dedup);
      setStatus("ready");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
      setStatus(/denied|not allowed/i.test(message) ? "denied" : "unsupported");
    }
  }, []);

  return { status, fonts, load, error };
}

/* -------------------------------------------------------------------------- */
/* FontPicker                                                                 */
/* -------------------------------------------------------------------------- */

export type FontPickerProps = {
  value: string;
  onChange: (next: string) => void;
  uploadedFonts: UploadedFontMeta[];
  onUpload?: (file: File) => Promise<void> | void;
  onDeleteUploaded?: (id: string) => Promise<void> | void;
  className?: string;
  /** Optional label rendered above the trigger button. */
  label?: string;
};

/**
 * Quote a family name only if it contains spaces or special chars so the
 * CSS font-family string round-trips cleanly.
 */
function familyToken(name: string): string {
  if (!name) return "";
  if (/^[A-Za-z][A-Za-z0-9-]*$/.test(name)) return name;
  return `"${name.replace(/"/g, "")}"`;
}

/** Pretty-print the current font stack for the button label. */
function summarize(value: string): string {
  if (!value) return "Pick a font…";
  const first = value.split(",")[0].trim().replace(/^"|"$/g, "");
  return first || value;
}

export function FontPicker({
  value,
  onChange,
  uploadedFonts,
  onUpload,
  onDeleteUploaded,
  className,
  label,
}: FontPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const { status: localStatus, fonts: localFonts, load: loadLocal } = useLocalSystemFonts();

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!popoverRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [open]);

  const onPick = (family: string) => {
    onChange(`${familyToken(family)}, system-ui, sans-serif`);
    setOpen(false);
    setQuery("");
  };

  const filteredLocal = useMemo(() => {
    const q = query.toLowerCase();
    if (!q) return localFonts.slice(0, 250);
    return localFonts.filter((f) => f.family.toLowerCase().includes(q)).slice(0, 250);
  }, [localFonts, query]);

  const filteredUploaded = useMemo(() => {
    const q = query.toLowerCase();
    if (!q) return uploadedFonts;
    return uploadedFonts.filter((f) => f.name.toLowerCase().includes(q));
  }, [uploadedFonts, query]);

  const filteredSafe = useMemo(() => {
    const q = query.toLowerCase();
    if (!q) return WEB_SAFE_FONTS;
    return WEB_SAFE_FONTS.filter((f) => f.toLowerCase().includes(q));
  }, [query]);

  const handleFile = async (file: File | undefined | null) => {
    if (!file || !onUpload) return;
    setUploading(true);
    try {
      await onUpload(file);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={className}>
      {label && (
        <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
          {label}
        </div>
      )}
      <div ref={popoverRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-left text-sm text-white transition hover:border-white/20"
        >
          <span className="truncate" style={{ fontFamily: value || undefined }}>
            {summarize(value)}
          </span>
          <ChevronDown className={`size-4 shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
        </button>
        {open && (
          <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-[#0e1428]/98 shadow-2xl ring-1 ring-black/30 backdrop-blur-xl">
            <div className="flex items-center gap-2 border-b border-white/5 px-3 py-2">
              <Search className="size-4 text-slate-500" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search fonts…"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>
            <div className="lf-no-scrollbar max-h-[440px] overflow-y-auto p-2">
              {/* Uploaded */}
              {filteredUploaded.length > 0 && (
                <Section title={`Uploaded (${uploadedFonts.length})`}>
                  {filteredUploaded.map((f) => (
                    <FontRow
                      key={f.id}
                      family={f.name}
                      onPick={() => onPick(f.name)}
                      onDelete={onDeleteUploaded ? () => onDeleteUploaded(f.id) : undefined}
                      badge={f.ext.toUpperCase()}
                    />
                  ))}
                </Section>
              )}

              {/* System fonts */}
              <Section
                title={
                  localStatus === "ready"
                    ? `System fonts (${localFonts.length})`
                    : "System fonts"
                }
              >
                {localStatus === "ready" && filteredLocal.length > 0 ? (
                  filteredLocal.map((f) => (
                    <FontRow
                      key={f.family}
                      family={f.family}
                      onPick={() => onPick(f.family)}
                    />
                  ))
                ) : localStatus === "ready" ? (
                  <Empty>No matching system fonts</Empty>
                ) : localStatus === "loading" ? (
                  <Empty>
                    <Loader2 className="mr-1.5 inline size-3.5 animate-spin" />
                    Reading fonts from your computer…
                  </Empty>
                ) : localStatus === "denied" ? (
                  <Empty>
                    Permission denied. Allow font access for this page in your browser settings to
                    pick installed fonts.
                  </Empty>
                ) : localStatus === "unsupported" ? (
                  <Empty>
                    This browser can&apos;t list installed fonts. OBS Browser Source (Chromium) and
                    desktop Chrome / Edge support it.
                  </Empty>
                ) : (
                  <button
                    type="button"
                    onClick={loadLocal}
                    className="m-1 w-[calc(100%-8px)] rounded-lg bg-cyan-500/15 px-3 py-2 text-left text-sm font-semibold text-cyan-100 ring-1 ring-cyan-400/30 hover:bg-cyan-500/25"
                  >
                    Use fonts from this computer
                    <span className="ml-1 text-[11px] font-normal text-cyan-200/70">
                      (one-time permission)
                    </span>
                  </button>
                )}
              </Section>

              {/* Web safe */}
              <Section title="Web safe">
                {filteredSafe.map((f) => {
                  const first = f.split(",")[0].trim();
                  return (
                    <FontRow key={f} family={first} stack={f} onPick={() => onChange(f)} />
                  );
                })}
              </Section>

              {/* Upload */}
              {onUpload && (
                <div className="sticky bottom-0 -mx-2 -mb-2 border-t border-white/10 bg-[#0e1428]/95 p-2 backdrop-blur">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".ttf,.otf,.woff,.woff2,font/*"
                    hidden
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFile(file);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-100 ring-1 ring-amber-400/30 hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {uploading ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Upload className="size-3.5" />
                    )}
                    {uploading ? "Uploading…" : "Upload TTF / OTF / WOFF"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-2 last:mb-0">
      <div className="px-2 pb-1 pt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
        {title}
      </div>
      <div>{children}</div>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-3 py-3 text-center text-xs text-slate-500">{children}</div>
  );
}

function FontRow({
  family,
  stack,
  badge,
  onPick,
  onDelete,
}: {
  family: string;
  stack?: string;
  badge?: string;
  onPick: () => void;
  onDelete?: () => void;
}) {
  return (
    <div className="group flex items-center gap-1">
      <button
        type="button"
        onClick={onPick}
        className="flex flex-1 items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm text-slate-200 transition hover:bg-white/10"
        style={{ fontFamily: stack || familyToken(family) }}
      >
        <span className="truncate">{family}</span>
        <span className="hidden truncate text-[11px] text-slate-500 group-hover:inline">
          Aa Bb 1234
        </span>
      </button>
      {badge && (
        <span className="mr-1 rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
          {badge}
        </span>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void onDelete();
          }}
          className="mr-1 rounded-md p-1 text-rose-300 opacity-0 transition hover:bg-rose-500/15 group-hover:opacity-100"
          title="Delete font"
        >
          <Trash2 className="size-3.5" />
        </button>
      )}
    </div>
  );
}
