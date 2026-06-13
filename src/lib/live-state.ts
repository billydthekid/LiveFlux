"use client";

import { useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import { getBackendUrl } from "@/lib/backend-url";

const backendUrl = getBackendUrl();
const socket = io(backendUrl, { autoConnect: true });

export type LiveEvent = {
  type: string;
  user: string;
  count?: number;
  repeatCount?: number;
  giftName?: string;
  iconUrl?: string;
  comment?: string;
  viewerCount?: number;
  memberCount?: number;
  diamonds?: number;
  total?: number;
  ts: number;
};

/**
 * Modern action catalogue.  Older configs may still contain
 * `win_increment` or `command` — the backend keeps running them
 * but the UI does not let users create them anymore.
 */
export type ActionType =
  | "time_add"
  | "time_remove"
  | "sound"
  | "overlay_text"
  | "animation"
  | "random_win_spin"
  | "keyboard"
  | "webhook"
  // legacy:
  | "win_increment"
  | "command";

export type ActionPayload = {
  amount?: number | string;
  soundId?: string;
  volume?: number;
  text?: string;
  durationMs?: number;
  color?: string;
  name?: string;
  keys?: string;
  windowTitle?: string;
  url?: string;
  filePath?: string;
  command?: string;
};

export type ActionItem = {
  id: string;
  name: string;
  type: ActionType;
  enabled: boolean;
  payload: ActionPayload;
};

export type EventSignal =
  | "gift"
  | "like"
  | "follow"
  | "comment"
  | "share"
  | "member"
  | "viewer";

export type RuleItem = {
  id: string;
  name: string;
  enabled: boolean;
  eventType: EventSignal;
  operator: "==" | ">=" | "combo";
  threshold: number;
  giftName?: string;
  actionIds: string[];
  cooldownMs: number;
};

export type SoundItem = {
  id: string;
  name: string;
  sizeBytes: number;
  mime: string;
  createdAt: number;
  url: string;
};

export type FontItem = {
  id: string;
  name: string;
  originalName: string;
  ext: string;
  format: string;
  sizeBytes: number;
  createdAt: number;
  /** Absolute URL the overlay <link>/font-face uses. */
  url: string;
};

export function useLiveState() {
  const [status, setStatus] = useState<{ connected: boolean; username: string }>({
    connected: false,
    username: "",
  });
  const [winCounter, setWinCounter] = useState(0);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [rules, setRules] = useState<RuleItem[]>([]);
  const [sounds, setSounds] = useState<SoundItem[]>([]);
  const [fonts, setFonts] = useState<FontItem[]>([]);
  const [firedActions, setFiredActions] = useState<string[]>([]);
  const [savedUsername, setSavedUsername] = useState("");

  useEffect(() => {
    socket.on("status", setStatus);
    socket.on("winCounter", setWinCounter);
    socket.on("liveEvent", (event: LiveEvent) => {
      setEvents((prev) => [event, ...prev].slice(0, 20));
    });
    socket.on(
      "config",
      (nextConfig: {
        actions?: ActionItem[];
        rules?: RuleItem[];
        sounds?: Array<Omit<SoundItem, "url"> & { url?: string }>;
        fonts?: Array<Partial<FontItem>>;
      }) => {
        setActions(nextConfig.actions || []);
        setRules(nextConfig.rules || []);
        const rawSounds = nextConfig.sounds || [];
        setSounds(
          rawSounds.map((s) => ({
            id: s.id,
            name: s.name,
            sizeBytes: s.sizeBytes || 0,
            mime: s.mime || "",
            createdAt: s.createdAt || 0,
            url: s.url || `${backendUrl}/api/sounds/${s.id}`,
          })),
        );
        const rawFonts = nextConfig.fonts || [];
        setFonts(
          rawFonts
            .filter((f): f is Partial<FontItem> & { id: string; name: string } => Boolean(f?.id && f?.name))
            .map((f) => ({
              id: f.id,
              name: f.name,
              originalName: f.originalName || "",
              ext: f.ext || "ttf",
              format: f.format || "truetype",
              sizeBytes: f.sizeBytes || 0,
              createdAt: f.createdAt || 0,
              url: f.url || `${backendUrl}/api/fonts/${f.id}`,
            })),
        );
      },
    );
    socket.on(
      "actionFired",
      ({
        action,
        ok,
        reason,
      }: {
        action: ActionItem;
        ok: boolean;
        reason?: string;
      }) => {
        const statusText = ok ? "OK" : `FAILED${reason ? ` (${reason})` : ""}`;
        setFiredActions((prev) =>
          [`${new Date().toLocaleTimeString()} - ${action.name} - ${statusText}`, ...prev].slice(0, 20),
        );
      },
    );

    fetch(`${backendUrl}/api/config`)
      .then((res) => res.json())
      .then((cfg) => {
        setActions(cfg.actions || []);
        setRules(cfg.rules || []);
        setSounds(
          (cfg.sounds || []).map(
            (s: { id: string; name: string; sizeBytes?: number; mime?: string; createdAt?: number }) => ({
              id: s.id,
              name: s.name,
              sizeBytes: s.sizeBytes || 0,
              mime: s.mime || "",
              createdAt: s.createdAt || 0,
              url: `${backendUrl}/api/sounds/${s.id}`,
            }),
          ),
        );
        setFonts(
          (cfg.fonts || [])
            .filter(
              (f: { id?: string; name?: string }): f is { id: string; name: string } =>
                Boolean(f?.id && f?.name),
            )
            .map(
              (f: {
                id: string;
                name: string;
                originalName?: string;
                ext?: string;
                format?: string;
                sizeBytes?: number;
                createdAt?: number;
              }) => ({
                id: f.id,
                name: f.name,
                originalName: f.originalName || "",
                ext: f.ext || "ttf",
                format: f.format || "truetype",
                sizeBytes: f.sizeBytes || 0,
                createdAt: f.createdAt || 0,
                url: `${backendUrl}/api/fonts/${f.id}`,
              }),
            ),
        );
        setSavedUsername(cfg.tiktokUsername || "");
      });

    return () => {
      socket.off("status");
      socket.off("winCounter");
      socket.off("liveEvent");
      socket.off("config");
      socket.off("actionFired");
    };
  }, []);

  const statusText = useMemo(() => {
    if (status.connected)
      return `TikTok LIVE เชื่อมอยู่ · @${status.username}`;
    return "TikTok LIVE · ยังไม่เชื่อม";
  }, [status]);

  return {
    backendUrl,
    status,
    statusText,
    winCounter,
    events,
    actions,
    rules,
    sounds,
    fonts,
    firedActions,
    savedUsername,
    setActions,
    setRules,
    setSounds,
    setFonts,
  };
}
