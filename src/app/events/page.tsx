"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ChevronDown,
  CircleAlert,
  FlaskConical,
  Gift,
  Heart,
  Keyboard,
  MessageCircle,
  Minus,
  MoreHorizontal,
  Pencil,
  Plus,
  Repeat2,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  UserPlus,
  Users,
  Volume2,
  Webhook,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  ActionItem,
  ActionType,
  EventSignal,
  RuleItem,
  SoundItem,
  useLiveState,
} from "@/lib/live-state";

/* -------------------------------------------------------------------------- */
/* Static metadata                                                            */
/* -------------------------------------------------------------------------- */

type EventMeta = {
  label: string;
  hint: string;
  icon: LucideIcon;
  color: string;
  thresholdLabel?: string;
  defaultThreshold?: number;
};

const EVENT_META: Record<EventSignal, EventMeta> = {
  gift: {
    label: "Gift",
    hint: "Viewer sends a gift",
    icon: Gift,
    color: "#f472b6",
  },
  like: {
    label: "Like",
    hint: "Likes hit a threshold",
    icon: Heart,
    color: "#fb7185",
    thresholdLabel: "Likes ≥",
    defaultThreshold: 10,
  },
  follow: {
    label: "Follow",
    hint: "Someone follows you",
    icon: UserPlus,
    color: "#22d3ee",
  },
  comment: {
    label: "Comment",
    hint: "Any chat message",
    icon: MessageCircle,
    color: "#38bdf8",
  },
  share: {
    label: "Share",
    hint: "Viewer shares the stream",
    icon: Repeat2,
    color: "#a855f7",
  },
  member: {
    label: "Joined",
    hint: "Viewer enters the room",
    icon: Users,
    color: "#34d399",
    thresholdLabel: "Member # ≥",
    defaultThreshold: 1,
  },
  viewer: {
    label: "Viewer count",
    hint: "Concurrent viewers reach…",
    icon: Activity,
    color: "#fbbf24",
    thresholdLabel: "Viewers ≥",
    defaultThreshold: 50,
  },
};

const EVENT_LIST: EventSignal[] = ["gift", "like", "follow", "comment", "share", "member", "viewer"];

type ActionMeta = {
  label: string;
  hint: string;
  icon: LucideIcon;
  color: string;
};

const ACTION_META: Partial<Record<ActionType, ActionMeta>> = {
  time_add: { label: "Add win", hint: "Increase the win counter", icon: Plus, color: "#22d3ee" },
  time_remove: { label: "Remove win", hint: "Decrease the win counter", icon: Minus, color: "#f43f5e" },
  sound: { label: "Play sound", hint: "Plays an uploaded clip", icon: Volume2, color: "#f59e0b" },
  overlay_text: { label: "Show overlay text", hint: "Banner text on the overlay", icon: Sparkles, color: "#a855f7" },
  animation: { label: "Trigger animation", hint: "Pulse / confetti / shake / glow", icon: Zap, color: "#fbbf24" },
  random_win_spin: { label: "Run random action", hint: "Randomly execute one of selected events", icon: Shuffle, color: "#34d399" },
  keyboard: { label: "Press a hotkey", hint: "Send keystroke to a window", icon: Keyboard, color: "#94a3b8" },
  webhook: { label: "Call webhook", hint: "HTTP POST to a URL", icon: Webhook, color: "#7c3aed" },
  win_increment: { label: "Add win (legacy)", hint: "Old action — please re-create", icon: Plus, color: "#475569" },
  command: { label: "Shell command (legacy)", hint: "Deprecated — please remove", icon: MoreHorizontal, color: "#475569" },
};

const ACTION_CHOICES: ActionType[] = [
  "time_add",
  "time_remove",
  "sound",
  "overlay_text",
  "animation",
  "random_win_spin",
  "keyboard",
  "webhook",
];

const ANIMATION_OPTIONS = [
  { id: "pulse", label: "Pulse" },
  { id: "confetti", label: "Confetti" },
  { id: "shake", label: "Shake" },
  { id: "glow", label: "Glow" },
];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function actionSummary(action: ActionItem, sounds: SoundItem[]): string {
  switch (action.type) {
    case "time_add":
      return `+${action.payload?.amount ?? 1}`;
    case "time_remove":
      return `-${action.payload?.amount ?? 1}`;
    case "sound": {
      const sound = sounds.find((s) => s.id === action.payload?.soundId);
      return sound ? `🔊 ${sound.name}` : action.payload?.filePath ? `🔊 file` : "🔊 (no sound)";
    }
    case "overlay_text":
      return `"${String(action.payload?.text || "").slice(0, 28)}"`;
    case "animation":
      return action.payload?.name || "pulse";
    case "random_win_spin": {
      try {
        const ids = JSON.parse(String(action.payload?.ruleIds || "[]"));
        if (Array.isArray(ids) && ids.length > 0) return `random (${ids.length} events)`;
      } catch (_e) { /* ignore */ }
      return "spin pool";
    }
    case "keyboard":
      return action.payload?.keys || "—";
    case "webhook":
      return action.payload?.url || "—";
    default:
      return "—";
  }
}

function defaultPayloadFor(type: ActionType): PayloadMap {
  switch (type) {
    case "time_add":
    case "time_remove":
    case "win_increment":
      return { amount: 1 };
    case "overlay_text":
      return { text: "Thanks!", durationMs: 2800, color: "#22d3ee" };
    case "animation":
      return { name: "pulse" };
    case "sound":
      return { soundId: "" };
    case "keyboard":
      return { keys: "", windowTitle: "" };
    case "webhook":
      return { url: "" };
    default:
      return {};
  }
}

function shortName(type: ActionType): string {
  return ACTION_META[type]?.label || type;
}

/* -------------------------------------------------------------------------- */
/* GiftPicker — dropdown with search, icon, "Any gift" sentinel               */
/* -------------------------------------------------------------------------- */

type GiftCatalogRow = {
  id: string;
  name: string;
  iconUrl?: string;
  coins?: number;
};

function GiftPicker({
  value,
  onChange,
  backendUrl,
}: {
  value: string;
  onChange: (next: string) => void;
  backendUrl: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [list, setList] = useState<GiftCatalogRow[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch(`${backendUrl}/api/gifts`)
      .then((r) => r.json())
      .then((d) => setList(d.gifts || []))
      .catch(() => {});
  }, [backendUrl]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    if (!q) return list.slice(0, 80);
    return list.filter((g) => g.name.toLowerCase().includes(q)).slice(0, 80);
  }, [list, query]);

  const selected = list.find((g) => g.name === value);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-left text-sm text-white transition hover:border-white/20"
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.iconUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={selected.iconUrl} alt="" className="h-6 w-6 object-contain" />
          ) : (
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white/10 text-sm">🎁</span>
          )}
          <span className="truncate">{value ? value : <span className="text-slate-400">Any gift</span>}</span>
        </span>
        <ChevronDown className={`size-4 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-hidden rounded-2xl border border-white/10 bg-[#0e1428]/98 shadow-2xl ring-1 ring-black/30 backdrop-blur-xl">
          <div className="flex items-center gap-2 border-b border-white/5 px-3 py-2">
            <Search className="size-4 text-slate-500" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search gifts…"
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            />
          </div>
          <div className="lf-no-scrollbar max-h-72 overflow-y-auto p-1">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
                setQuery("");
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition hover:bg-white/10 ${
                value === "" ? "bg-white/10 text-white" : "text-slate-200"
              }`}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-xs">✨</span>
              <span className="flex-1 text-left">Any gift</span>
              {value === "" && <span className="text-xs text-cyan-300">Selected</span>}
            </button>
            {filtered.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  onChange(g.name);
                  setOpen(false);
                  setQuery("");
                }}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition hover:bg-white/10 ${
                  value === g.name ? "bg-white/10 text-white" : "text-slate-200"
                }`}
              >
                {g.iconUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.iconUrl} alt="" className="h-7 w-7 object-contain" />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-sm">🎁</span>
                )}
                <span className="flex-1 truncate text-left">{g.name}</span>
                {typeof g.coins === "number" && g.coins > 0 && (
                  <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                    {g.coins}c
                  </span>
                )}
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="px-3 py-4 text-center text-xs text-slate-500">No gifts found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ThenStepEditor — inline editor for one action within an Event              */
/* -------------------------------------------------------------------------- */

type PayloadValue = string | number;
type PayloadMap = Record<string, PayloadValue>;

type DraftAction = {
  type: ActionType;
  payload: PayloadMap;
  /** id if persisted, else undefined (will be created on save) */
  id?: string;
  /** internal UI key */
  key: string;
};

function compactPayload(input: Record<string, unknown> | undefined | null): PayloadMap {
  const out: PayloadMap = {};
  if (!input) return out;
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined || v === null) continue;
    if (typeof v === "string" || typeof v === "number") out[k] = v;
    else if (typeof v === "boolean") out[k] = v ? 1 : 0;
    else if (typeof v === "object") out[k] = JSON.stringify(v);
  }
  return out;
}

function ThenStepEditor({
  action,
  sounds,
  rules,
  backendUrl,
  onChange,
  onRemove,
  onUploadSound,
}: {
  action: DraftAction;
  sounds: SoundItem[];
  rules: RuleItem[];
  backendUrl: string;
  onChange: (next: DraftAction) => void;
  onRemove: () => void;
  onUploadSound: (file: File, then: (id: string) => void) => void;
}) {
  const meta = ACTION_META[action.type];
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const update = (patch: Record<string, PayloadValue>) => {
    onChange({ ...action, payload: { ...action.payload, ...patch } });
  };

  const setType = (next: ActionType) => {
    onChange({ ...action, type: next, payload: defaultPayloadFor(next) });
  };

  const accent = meta?.color || "#94a3b8";
  const Icon = meta?.icon || MoreHorizontal;

  return (
    <div
      className="relative rounded-2xl border bg-white/[0.03] p-4 transition"
      style={{ borderColor: `${accent}33` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{
              background: `linear-gradient(135deg, ${accent}33, ${accent}14)`,
              border: `1px solid ${accent}55`,
            }}
          >
            <Icon className="size-4" style={{ color: accent }} />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">{meta?.label || action.type}</div>
            <div className="text-[11px] text-slate-400">{meta?.hint}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-rose-300"
          title="Remove step"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {/* Action type picker (compact pill row) */}
        <div className="flex flex-wrap gap-1.5">
          {ACTION_CHOICES.map((t) => {
            const m = ACTION_META[t];
            if (!m) return null;
            const active = t === action.type;
            const TIcon = m.icon;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-white/10 text-white ring-1"
                    : "bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
                style={active ? { boxShadow: `inset 0 0 0 1px ${m.color}80` } : undefined}
              >
                <TIcon className="size-3.5" style={{ color: m.color }} />
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Payload editor by type */}
        {(action.type === "time_add" || action.type === "time_remove") && (
          <label className="block">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Amount ({action.type === "time_add" ? "add" : "remove"} this many)
            </span>
            <input
              type="number"
              min={1}
              value={Number(action.payload?.amount ?? 1)}
              onChange={(e) => update({ amount: Math.max(1, Number(e.target.value) || 1) })}
              className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400/40"
            />
          </label>
        )}

        {action.type === "overlay_text" && (
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <label>
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Text
              </span>
              <input
                value={String(action.payload?.text || "")}
                onChange={(e) => update({ text: e.target.value })}
                placeholder="e.g. THANK YOU!"
                className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400/40"
              />
            </label>
            <label>
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Show (ms)
              </span>
              <input
                type="number"
                min={500}
                step={100}
                value={Number(action.payload?.durationMs ?? 2800)}
                onChange={(e) => update({ durationMs: Math.max(500, Number(e.target.value) || 2800) })}
                className="mt-1 w-24 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400/40"
              />
            </label>
            <label>
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Color
              </span>
              <input
                type="color"
                value={String(action.payload?.color || "#22d3ee")}
                onChange={(e) => update({ color: e.target.value })}
                className="mt-1 h-[42px] w-16 cursor-pointer rounded-xl border border-white/10 bg-white/5"
              />
            </label>
          </div>
        )}

        {action.type === "animation" && (
          <div className="flex flex-wrap gap-1.5">
            {ANIMATION_OPTIONS.map((opt) => {
              const active = (action.payload?.name || "pulse") === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update({ name: opt.id })}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-cyan-500/20 text-cyan-100 ring-1 ring-cyan-400/40"
                      : "bg-white/[0.04] text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {action.type === "sound" && (
          <div className="space-y-2">
            <label className="block">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Pick uploaded sound
              </span>
              <select
                value={String(action.payload?.soundId || "")}
                onChange={(e) => update({ soundId: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400/40"
              >
                <option value="">— No sound —</option>
                {sounds.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({Math.round((s.sizeBytes || 0) / 1024)} KB)
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  onUploadSound(file, (id) => update({ soundId: id }));
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/30 hover:bg-amber-500/25"
              >
                <Upload className="size-3.5" />
                Upload audio
              </button>
              {action.payload?.soundId && (
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`${backendUrl}/api/sounds/${action.payload.soundId}/test`, {
                      method: "POST",
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/30 hover:bg-emerald-500/25"
                >
                  <FlaskConical className="size-3.5" />
                  Preview
                </button>
              )}
              <span className="text-[11px] text-slate-500">
                MP3 / WAV / OGG · plays through your OBS overlay
              </span>
            </div>
          </div>
        )}

        {action.type === "keyboard" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Keys
              </span>
              <input
                value={String(action.payload?.keys || "")}
                onChange={(e) => update({ keys: e.target.value })}
                placeholder="Ctrl+1"
                className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400/40"
              />
            </label>
            <label>
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Target window (optional)
              </span>
              <input
                value={String(action.payload?.windowTitle || "")}
                onChange={(e) => update({ windowTitle: e.target.value })}
                placeholder="Minecraft / Photoshop / …"
                className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400/40"
              />
            </label>
          </div>
        )}

        {action.type === "webhook" && (
          <label className="block">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              POST URL
            </span>
            <input
              value={String(action.payload?.url || "")}
              onChange={(e) => update({ url: e.target.value })}
              placeholder="https://example.com/hook"
              className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400/40"
            />
          </label>
        )}

        {action.type === "random_win_spin" && (
          <div className="space-y-2">
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-xs text-emerald-100">
              Select events below. When this action runs, one will be picked at random and its THEN steps will execute.
            </div>
            {rules.length === 0 ? (
              <div className="text-xs text-slate-500">No events created yet — create events first, then come back to select them here.</div>
            ) : (
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-white/10 bg-white/[0.02] p-2">
                {rules.map((rule) => {
                  const selectedIds: string[] = (() => {
                    try {
                      const parsed = JSON.parse(String(action.payload?.ruleIds || "[]"));
                      return Array.isArray(parsed) ? parsed : [];
                    } catch (_e) { return []; }
                  })();
                  const checked = selectedIds.includes(rule.id);
                  const evMeta = EVENT_META[rule.eventType];
                  return (
                    <label
                      key={rule.id}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition hover:bg-white/5 ${
                        checked ? "bg-white/[0.06] text-white" : "text-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked
                            ? selectedIds.filter((id) => id !== rule.id)
                            : [...selectedIds, rule.id];
                          onChange({
                            ...action,
                            payload: { ...action.payload, ruleIds: JSON.stringify(next) },
                          });
                        }}
                        className="size-3.5 rounded border-white/20 bg-white/5 accent-emerald-400"
                      />
                      <span
                        className="inline-block size-2 rounded-full"
                        style={{ background: evMeta?.color || "#94a3b8" }}
                      />
                      <span className="flex-1 truncate font-medium">{rule.name}</span>
                      <span className="text-[10px] text-slate-500">{evMeta?.label || rule.eventType}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

type DraftRule = {
  id?: string;
  name: string;
  eventType: EventSignal;
  giftName: string;
  operator: RuleItem["operator"];
  threshold: number;
  cooldownMs: number;
  steps: DraftAction[];
  enabled: boolean;
};

const DEFAULT_DRAFT: DraftRule = {
  name: "",
  eventType: "gift",
  giftName: "",
  operator: ">=",
  threshold: 1,
  cooldownMs: 500,
  steps: [{ key: "k1", type: "time_add", payload: { amount: 1 } }],
  enabled: true,
};

let stepKeySeq = 100;
function newStep(type: ActionType = "time_add"): DraftAction {
  stepKeySeq += 1;
  return { key: `s${stepKeySeq}`, type, payload: defaultPayloadFor(type) };
}

/**
 * Read `?gift=...&open=1` from the current URL (browser only) and return
 * an initial draft.  Called once via useState lazy initializer so we don't
 * have to setState inside an effect.
 */
function readInitialDraftFromUrl(): { draft: DraftRule; open: boolean } {
  if (typeof window === "undefined") return { draft: DEFAULT_DRAFT, open: false };
  const params = new URLSearchParams(window.location.search);
  const giftFromUrl = params.get("gift")?.trim();
  const shouldOpen = params.get("open") === "1";
  if (!giftFromUrl) return { draft: DEFAULT_DRAFT, open: false };
  return {
    draft: {
      ...DEFAULT_DRAFT,
      name: `When ${giftFromUrl}`,
      eventType: "gift",
      giftName: giftFromUrl,
      steps: [newStep("time_add")],
    },
    open: shouldOpen,
  };
}

export default function EventsPage() {
  const { backendUrl, status, statusText, actions, rules, sounds, events } = useLiveState();
  const initial = useMemo(() => readInitialDraftFromUrl(), []);
  const [modalOpen, setModalOpen] = useState(initial.open);
  const [draft, setDraft] = useState<DraftRule>(initial.draft);
  /** Always holds the latest draft so async saveDraft never reads a stale closure. */
  const draftRef = useRef<DraftRule>(initial.draft);
  useEffect(() => { draftRef.current = draft; }, [draft]);

  // Clean the `?gift=` query from the URL bar once we've consumed it.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!initial.open && initial.draft === DEFAULT_DRAFT) return;
    if (typeof window.history.replaceState === "function") {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [initial]);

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

  const openCreate = () => {
    setDraft({ ...DEFAULT_DRAFT, steps: [newStep("time_add")] });
    setModalOpen(true);
  };

  const openEdit = (rule: RuleItem) => {
    const steps: DraftAction[] = rule.actionIds
      .map((id) => actions.find((a) => a.id === id))
      .filter((a): a is ActionItem => Boolean(a))
      .map((a) => {
        stepKeySeq += 1;
        return {
          key: `s${stepKeySeq}`,
          id: a.id,
          type: a.type,
          payload: compactPayload(a.payload as Record<string, unknown>),
        };
      });
    setDraft({
      id: rule.id,
      name: rule.name,
      eventType: rule.eventType,
      giftName: rule.giftName || "",
      operator: rule.operator,
      threshold: rule.threshold,
      cooldownMs: rule.cooldownMs || 500,
      steps: steps.length > 0 ? steps : [newStep("time_add")],
      enabled: rule.enabled,
    });
    setModalOpen(true);
  };

  const removeRule = async (id: string) => {
    await fetch(`${backendUrl}/api/rules/${id}`, { method: "DELETE" });
  };

  const toggleRule = async (rule: RuleItem) => {
    await fetch(`${backendUrl}/api/rules/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: !rule.enabled }),
    });
  };

  const testRule = async (id: string) => {
    await fetch(`${backendUrl}/api/rules/${id}/test`, { method: "POST" });
  };

  const uploadSound = useCallback(
    async (file: File, then: (id: string) => void) => {
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = String(reader.result || "");
        if (!dataUrl) return;
        const res = await fetch(`${backendUrl}/api/sounds`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: file.name.replace(/\.[a-z0-9]+$/i, ""), dataUrl }),
        });
        const json = await res.json();
        if (json?.ok && json.sound?.id) then(json.sound.id);
      };
      reader.readAsDataURL(file);
    },
    [backendUrl],
  );

  const saveDraft = async () => {
    /** Read from ref to always get latest draft (avoids stale closure) */
    const d = draftRef.current;
    if (!d.name.trim()) return;

    /** First create/update each step as an Action, gather the IDs */
    const newIds: string[] = [];
    for (const step of d.steps) {
      if (!step.type) continue;
      const body = {
        name: `${shortName(step.type)} · ${d.name}`.slice(0, 80),
        type: step.type,
        payload: step.payload,
        enabled: true,
      };
      if (step.id) {
        await fetch(`${backendUrl}/api/actions/${step.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        newIds.push(step.id);
      } else {
        const res = await fetch(`${backendUrl}/api/actions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = await res.json();
        if (json?.action?.id) newIds.push(json.action.id);
      }
    }

    const rulePayload = {
      name: d.name.trim(),
      eventType: d.eventType,
      operator: d.operator,
      threshold: Math.max(1, Number(d.threshold) || 1),
      giftName: d.eventType === "gift" ? d.giftName.trim() : "",
      actionIds: newIds,
      cooldownMs: Math.max(0, Number(d.cooldownMs) || 500),
      enabled: d.enabled,
    };

    if (d.id) {
      await fetch(`${backendUrl}/api/rules/${d.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rulePayload),
      });
    } else {
      await fetch(`${backendUrl}/api/rules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rulePayload),
      });
    }
    setModalOpen(false);
  };

  const eventMeta = EVENT_META[draft.eventType];

  return (
    <DashboardShell
      statusText={statusText}
      isConnected={status.connected}
      onConnectClick={status.connected ? disconnectLive : connectLive}
    >
      {/* Hero */}
      <div className="lf-glass mb-6 rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-300 ring-1 ring-cyan-400/30">
              <Sparkles className="size-3.5" />
              Event Builder
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              When this happens, do that.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Build automations in one place — pick the live signal (gift / like / follow…),
              choose what should happen (add time, play sound, animate the overlay…), and save.
              No more jumping between Actions and Events tabs.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 px-5 py-3 text-sm font-bold text-white shadow-[0_10px_30px_-10px_rgba(34,211,238,0.7)] transition hover:from-cyan-400 hover:to-blue-400"
          >
            <Plus className="size-4" />
            New Event
          </button>
        </div>
      </div>

      {/* Rules list */}
      <div className="grid gap-4">
        {rules.length === 0 && (
          <EmptyState onCreate={openCreate} />
        )}
        {rules.map((rule) => {
          const evMeta = EVENT_META[rule.eventType];
          const EvIcon = evMeta?.icon || Activity;
          const stepActions = rule.actionIds
            .map((id) => actions.find((a) => a.id === id))
            .filter((a): a is ActionItem => Boolean(a));
          return (
            <article
              key={rule.id}
              className={`lf-glass overflow-hidden rounded-2xl p-5 transition ${
                rule.enabled ? "" : "opacity-60"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className="flex size-11 items-center justify-center rounded-2xl"
                    style={{
                      background: `linear-gradient(135deg, ${evMeta.color}33, ${evMeta.color}14)`,
                      border: `1px solid ${evMeta.color}55`,
                    }}
                  >
                    <EvIcon className="size-5" style={{ color: evMeta.color }} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-base font-bold text-white">{rule.name}</h3>
                      {!rule.enabled && (
                        <span className="rounded-full bg-slate-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-300">
                          Paused
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      <span className="font-semibold text-slate-200">When</span>{" "}
                      <span style={{ color: evMeta.color }}>{evMeta.label}</span>
                      {rule.eventType === "gift" && rule.giftName ? (
                        <>
                          {" "}is <span className="font-medium text-white">{rule.giftName}</span>
                        </>
                      ) : null}
                      {(rule.eventType === "like" ||
                        rule.eventType === "viewer" ||
                        rule.eventType === "member") && (
                        <>
                          {" "}({rule.operator} {rule.threshold})
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => testRule(rule.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/30 hover:bg-emerald-500/25"
                  >
                    <FlaskConical className="size-3.5" />
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleRule(rule)}
                    className="rounded-lg p-2 text-slate-300 ring-1 ring-white/10 hover:bg-white/5"
                    title={rule.enabled ? "Pause" : "Resume"}
                  >
                    <Activity className={`size-4 ${rule.enabled ? "text-cyan-300" : "text-slate-500"}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(rule)}
                    className="rounded-lg p-2 text-amber-300 ring-1 ring-white/10 hover:bg-white/5"
                    title="Edit"
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRule(rule.id)}
                    className="rounded-lg p-2 text-rose-300 ring-1 ring-white/10 hover:bg-white/5"
                    title="Delete"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>

              {/* Then chain */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  Then
                </span>
                {stepActions.length === 0 ? (
                  <span className="rounded-lg bg-rose-500/10 px-2.5 py-1 text-xs text-rose-200 ring-1 ring-rose-500/30">
                    No actions linked — edit to add one
                  </span>
                ) : (
                  stepActions.map((a, i) => {
                    const am = ACTION_META[a.type];
                    const Icon = am?.icon || MoreHorizontal;
                    const color = am?.color || "#94a3b8";
                    return (
                      <div key={a.id} className="flex items-center gap-1.5">
                        {i > 0 && <span className="text-slate-600">→</span>}
                        <div
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs"
                          style={{
                            background: `${color}15`,
                            border: `1px solid ${color}45`,
                            color: color,
                          }}
                        >
                          <Icon className="size-3.5" />
                          <span className="font-semibold text-white">{shortName(a.type)}</span>
                          <span className="text-white/60">{actionSummary(a, sounds)}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Recent live events */}
      {events.length > 0 && (
        <section className="mt-8 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
          <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
            <Activity className="size-3.5" />
            Recent live events
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {events.slice(0, 8).map((event, i) => {
              const em = EVENT_META[event.type as EventSignal];
              return (
                <div
                  key={`${event.ts}-${i}`}
                  className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-3 py-2 text-xs text-slate-300"
                >
                  <span className="font-mono text-[10px] text-slate-500">
                    {new Date(event.ts).toLocaleTimeString()}
                  </span>
                  <span
                    className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                    style={{
                      background: `${em?.color || "#94a3b8"}1f`,
                      color: em?.color || "#94a3b8",
                    }}
                  >
                    {em?.label || event.type}
                  </span>
                  <span className="truncate text-white">{event.user}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}
          onKeyDown={(e) => { if (e.key === "Escape") setModalOpen(false); }}
          role="dialog"
          tabIndex={-1}
        >
          <div className="lf-glass max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300 ring-1 ring-cyan-400/30">
                  {draft.id ? "Edit event" : "New event"}
                </div>
                <h2 className="mt-2 text-xl font-bold text-white">
                  {draft.name || "Untitled event"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Name */}
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  Name (you&apos;ll see this in the list)
                </span>
                <input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. Rose → add 5 seconds"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-base text-white outline-none focus:border-cyan-400/40"
                />
              </label>

              {/* WHEN */}
              <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <div className="flex items-center gap-2">
                  <CircleAlert className="size-4 text-cyan-300" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-200">When</h3>
                </div>
                <p className="mt-1 text-xs text-slate-400">Choose the signal from your live stream.</p>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {EVENT_LIST.map((sig) => {
                    const m = EVENT_META[sig];
                    const Icon = m.icon;
                    const active = draft.eventType === sig;
                    return (
                      <button
                        key={sig}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            eventType: sig,
                            threshold: m.defaultThreshold ?? draft.threshold,
                          })
                        }
                        className={`group flex flex-col items-start gap-1.5 rounded-2xl border p-3 text-left transition ${
                          active
                            ? "border-cyan-400/50 bg-cyan-500/10"
                            : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/5"
                        }`}
                      >
                        <div
                          className="flex h-8 w-8 items-center justify-center rounded-lg"
                          style={{
                            background: `linear-gradient(135deg, ${m.color}33, ${m.color}14)`,
                            border: `1px solid ${m.color}55`,
                          }}
                        >
                          <Icon className="size-4" style={{ color: m.color }} />
                        </div>
                        <div className="text-sm font-semibold text-white">{m.label}</div>
                        <div className="text-[11px] leading-tight text-slate-400">{m.hint}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {draft.eventType === "gift" && (
                    <div className="sm:col-span-2">
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        Which gift?
                      </span>
                      <div className="mt-1">
                        <GiftPicker
                          value={draft.giftName}
                          onChange={(v) => setDraft({ ...draft, giftName: v })}
                          backendUrl={backendUrl}
                        />
                      </div>
                    </div>
                  )}
                  {eventMeta.thresholdLabel && (
                    <label>
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        {eventMeta.thresholdLabel}
                      </span>
                      <div className="mt-1 flex items-center gap-2">
                        <select
                          value={draft.operator}
                          onChange={(e) =>
                            setDraft({ ...draft, operator: e.target.value as RuleItem["operator"] })
                          }
                          className="rounded-xl border border-white/10 bg-white/5 px-2 py-2.5 text-sm text-white outline-none focus:border-cyan-400/40"
                        >
                          <option value=">=">≥</option>
                          <option value="==">=</option>
                          {draft.eventType === "gift" && <option value="combo">combo ≥</option>}
                        </select>
                        <input
                          type="number"
                          min={1}
                          value={draft.threshold}
                          onChange={(e) =>
                            setDraft({ ...draft, threshold: Math.max(1, Number(e.target.value) || 1) })
                          }
                          className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400/40"
                        />
                      </div>
                    </label>
                  )}
                </div>
              </section>

              {/* THEN */}
              <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Zap className="size-4 text-amber-300" />
                      <h3 className="text-sm font-bold uppercase tracking-wider text-amber-200">Then</h3>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Add one or more actions. They run top → bottom.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, steps: [...draft.steps, newStep("time_add")] })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-400/30 hover:bg-cyan-500/25"
                  >
                    <Plus className="size-3.5" />
                    Add step
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {draft.steps.map((step, i) => (
                    <ThenStepEditor
                      key={step.key}
                      action={step}
                      sounds={sounds}
                      rules={rules}
                      backendUrl={backendUrl}
                      onChange={(next) => {
                        const copy = [...draft.steps];
                        copy[i] = next;
                        setDraft({ ...draft, steps: copy });
                      }}
                      onRemove={() => {
                        setDraft({
                          ...draft,
                          steps: draft.steps.filter((_, idx) => idx !== i),
                        });
                      }}
                      onUploadSound={uploadSound}
                    />
                  ))}
                  {draft.steps.length === 0 && (
                    <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-slate-400">
                      No steps yet. Press <span className="text-white">Add step</span> to choose one.
                    </div>
                  )}
                </div>
              </section>

              {/* Advanced */}
              <details className="rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Advanced
                </summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label>
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      Cooldown (ms)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={draft.cooldownMs}
                      onChange={(e) =>
                        setDraft({ ...draft, cooldownMs: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400/40"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Minimum delay before the same event can fire again.
                    </p>
                  </label>
                  <label className="flex items-center gap-2 self-end">
                    <input
                      type="checkbox"
                      checked={draft.enabled}
                      onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                      className="size-4 rounded border-white/20 bg-white/5"
                    />
                    <span className="text-sm text-white">Enabled</span>
                  </label>
                </div>
              </details>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex-1 rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveDraft}
                disabled={!draft.name.trim() || draft.steps.length === 0}
                className="flex-1 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 px-4 py-3 text-sm font-bold text-white shadow-[0_10px_30px_-10px_rgba(34,211,238,0.7)] hover:from-cyan-400 hover:to-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {draft.id ? "Save changes" : "Create event"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="lf-glass rounded-3xl p-10 text-center">
      <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500/30 to-blue-500/20 ring-1 ring-cyan-400/40">
        <Shuffle className="size-7 text-cyan-300" />
      </div>
      <h2 className="mt-4 text-xl font-bold text-white">No events yet</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
        Set up your first automation in under a minute. Pick a signal (e.g. <em>Rose gift</em>) and
        decide what should happen (<em>add 10 seconds</em>, <em>play a sound</em>).
      </p>
      <button
        type="button"
        onClick={onCreate}
        className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 px-5 py-3 text-sm font-bold text-white shadow-[0_10px_30px_-10px_rgba(34,211,238,0.7)] hover:from-cyan-400 hover:to-blue-400"
      >
        <Plus className="size-4" />
        Create your first event
      </button>
      <div className="mt-6 grid gap-2 text-left sm:grid-cols-2">
        <ExampleCard title="🎁 Rose gift" subtitle="→ Add 10 seconds" color="#f472b6" />
        <ExampleCard title="❤️ 1000 likes" subtitle="→ Spin random winner" color="#fb7185" />
        <ExampleCard title="👤 New follow" subtitle="→ Play 'follow' sound" color="#22d3ee" />
        <ExampleCard title="🎁 Galaxy" subtitle="→ Confetti + overlay text" color="#a855f7" />
      </div>
    </div>
  );
}

function ExampleCard({ title, subtitle, color }: { title: string; subtitle: string; color: string }) {
  return (
    <div
      className="rounded-2xl border bg-white/[0.02] p-3 text-sm"
      style={{ borderColor: `${color}33` }}
    >
      <div className="font-semibold text-white">{title}</div>
      <div className="text-xs" style={{ color }}>
        {subtitle}
      </div>
    </div>
  );
}
