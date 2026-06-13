"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type Lang = "th" | "en";

const STORAGE_KEY = "lf-lang";

const TH = {
  nav_dashboard: "แดชบอร์ด",
  nav_dashboard_short: "แรก",
  nav_overlays: "Overlays",
  nav_overlays_short: "OBS",
  nav_actions: "Actions / Events",
  nav_actions_short: "Act",
  nav_gifts: "ของขวัญ",
  nav_gifts_short: "Gift",
  nav_logs: "Logs",
  nav_logs_short: "Log",
  nav_howto: "How to",
  nav_howto_short: "Help",
  overlay_sub_obs: "ลิงก์ OBS",
  overlay_sub_feed: "ฟีด",
  overlay_sub_win: "วิน",
  overlay_sub_random: "สุ่ม Win",
  crumb_setup_main: "Setup",
  crumb_setup_sub: "เชื่อมต่อ",
  crumb_overlays: "Overlays",
  crumb_overlay_obs: "ลิงก์ OBS",
  crumb_overlay_feed: "ฟีดอีเวนต์",
  crumb_overlay_win: "ตัวนับวิน",
  crumb_overlay_random: "สุ่ม Win",
  crumb_events_main: "Actions & Events",
  crumb_events_sub: "ทริกเกอร์",
  crumb_gifts_main: "ของขวัญ",
  crumb_gifts_sub: "แคตตาล็อก",
  crumb_logs_main: "Logs",
  crumb_logs_sub: "บันทึก",
  crumb_howto_main: "How to",
  crumb_howto_sub: "คู่มือใช้งาน",
  crumb_login: "เข้าสู่ระบบ",
  shell_search: "ค้นหา…",
  shell_connect: "เชื่อม TikTok LIVE",
  shell_disconnect: "ตัดการเชื่อมต่อ",
  shell_connect_short: "Connect",
  shell_disconnect_short: "ตัด",
  shell_live_on: "LIVE เชื่อมอยู่",
  shell_live_off: "ยังไม่เชื่อม LIVE",
  shell_sign_out: "ออกจากระบบ",
  shell_user: "ผู้ใช้",
  shell_checking_auth: "กำลังตรวจสอบการล็อกอิน…",
  shell_checking_auth_hint: "รอสักครู่",
  shell_redirect_login: "กำลังไปหน้าเข้าสู่ระบบ…",
  shell_redirect_login_hint: "ถ้าค้าง ลองรีเฟรช",
  lang_th: "ไทย",
  lang_en: "EN",
  login_title: "เข้าสู่แดชบอร์ด",
  login_discord: "ล็อกอินด้วย Discord ของเรา",
  login_dev: "โหมดพัฒนา: เข้าได้ทันที",
  login_wait: "รอสักครู่หลังล็อกอิน — ไม่ต้องรีเฟรชซ้ำ",
  login_access_denied: "เข้าไม่ได้ — ลองใหม่หรือติดต่อแอดมิน",
  login_signing: "กำลังเปิด Discord…",
  login_btn_discord: "Discord",
  login_btn_continue: "Continue",
  login_err: "เข้าไม่สำเร็จ — ลองอีกครั้ง",
  oauth_Configuration: "ระบบล็อกอินยังตั้งค่าไม่ครบ — แจ้งแอดมิน",
  oauth_Verification: "ลิงก์หมดอายุ — ลองใหม่",
  oauth_OAuthSignin: "เริ่มล็อกอิน Discord ไม่ได้ — ลองใหม่",
  oauth_OAuthCallback: "Discord ตอบไม่สมบูรณ์ — ลองใหม่",
  oauth_Callback: "ล็อกอินขัดจังหวะ — ลองใหม่",
  oauth_OAuthCreateAccount: "สร้างบัญชีไม่สำเร็จ — ลองใหม่",
  oauth_OAuthAccountNotLinked: "บัญชีเชื่อมวิธีอื่นอยู่ — แจ้งแอดมิน",
  oauth_EmailCreateAccount: "สร้างบัญชีไม่สำเร็จ",
  oauth_SessionRequired: "ต้องล็อกอินก่อน",
  oauth_Default: "ล็อกอินไม่สำเร็จ — ลองใหม่",
  oauth_unknown: "ล็อกอินไม่สำเร็จ — ลองใหม่หรือติดต่อแอดมิน",
  setup_title: "Setup",
  setup_user: "ชื่อผู้ใช้ปัจจุบัน",
  setup_placeholder: "TikTok username",
  setup_connect: "Connect",
  setup_network: "เครือข่าย (HTTP)",
  overlay_hero_title: "โอเวอร์เลย์ OBS / Live",
  overlay_hero_p: "เลือกแท็บ → คัดลอก URL ไป Browser Source ใน OBS",
  overlay_step1: "คัดลอก URL จากแท็บลิงก์",
  overlay_step2: "กด Connect ให้มีอีเวนต์",
  overlay_step3: "บันทึกการตั้งค่าแต่ละแท็บ",
  tab_obs_title: "ลิงก์ OBS",
  tab_obs_hint: "คัดลอก URL",
  tab_feed_title: "ฟีดอีเวนต์",
  tab_feed_hint: "คิว · พื้นหลัง",
  tab_win_title: "ตัวนับวิน",
  tab_win_hint: "ตัวเลข · คีย์ลัด",
  tab_random_title: "สุ่ม Win",
  tab_random_hint: "คลัง · สปิน",
  url_rank_title: "Ranking / ฟีด",
  url_rank_hint: "เหตุการณ์จากไลฟ์ — ปรับคิวในแท็บฟีด",
  url_alert_title: "Alert",
  url_alert_hint: "การ์ดแจ้งเตือนสั้นๆ",
  url_win_title: "ตัวนับวิน",
  url_win_hint: "ตัวเลขบนสตรีม — ปรับในแท็บวิน",
  url_rw_title: "สุ่ม Win",
  url_rw_hint: "สุ่มจากคลังผู้ชม",
  url_alt: "ลิงก์ .html",
  url_copy: "คัดลอก URL",
  url_copy_short: "คัดลอก",
  url_copied: "คัดลอกแล้ว",
  url_open: "เปิดดู",
  overlay_obs_tip: "OBS: Browser Source ~400×720 — ต้อง Connect แล้ว",
  feed_title: "ฟีดอีเวนต์",
  feed_hint: "ใช้กับ URL Ranking",
  feed_queue: "จำนวนในคิว",
  feed_bg: "พื้นหลัง",
  feed_bg_on: "ทึบ — กดเป็นโปร่ง",
  feed_bg_off: "โปร่ง — กดเปิดทึบ",
  feed_color: "สีพื้นหลัง (hex)",
  feed_opacity: "ความทึบ (%)",
  feed_save: "บันทึก",
  win_control: "ควบคุมวิน",
  win_control_hint: "ปรับตัวเลขหรือใช้คีย์ลัดบนโอเวอร์เลย์",
  howto_page_title: "วิธีใช้ LiveFlux",
  howto_lead: "สรุปเส้นทางตั้งแต่ Setup จนถึงสตรีมจริง — เปิดทีละขั้นแล้วทำตามได้เลย",
  howto_lang_title: "ภาษา (ไทย / EN)",
  howto_lang_body:
    "แอปตั้งค่าเริ่มต้นเป็นภาษาอังกฤษเพื่อผู้ใช้ทั่วโลก\nถ้าต้องการไทย ให้กดปุ่ม «ไทย» ที่มุมขวาบน (ข้าง EN) — การเลือกจะจำไว้ในเครื่องนี้",
  howto_sign_title: "1) เข้าสู่ระบบ",
  howto_sign_body:
    "ถ้าเปิดใช้ Discord login ให้ล็อกอินผ่าน Discord ตามที่แอดมินกำหนด\nถ้าเป็นโหมดพัฒนา อาจเข้าได้ทันทีโดยไม่ต้องล็อกอิน",
  howto_setup_title: "2) Setup — เชื่อม TikTok LIVE",
  howto_setup_body:
    "ไปที่ Setup (ไอคอนบ้าน)\nใส่ TikTok username (ไม่ต้องมี @) แล้วกด Connect — สถานะ LIVE จะขึ้นที่แถบด้านบนเมื่อเชื่อมสำเร็จ\nปุ่ม Sim (gift / like / follow / comment) ใช้ทดสอบอีเวนต์เมื่อยังไม่มีไลฟ์จริง\nส่วน Network แสดงพอร์ต HTTP ของเครื่องที่รันแบ็กเอนด์ — ใช้เมื่อต้องการให้ OBS หรือเครื่องอื่นในวง LAN ชี้มาที่เครื่องนี้",
  howto_overlay_title: "3) Overlays — ใส่ใน OBS",
  howto_overlay_body:
    "เปิดเมนู Overlays แล้วเลือกแท็บ OBS links / Feed / Wins / Random win\nคัดลอก URL แต่ละแบบไปวางเป็น Browser Source ใน OBS (ขนาดประมาณ 400×720 เป็นจุดเริ่ม)\nแท็บ Feed: ปรับคิว สีพื้นหลัง และความโปร่ง — กดบันทึกหลังแก้\nแท็บ Wins: ปรับฟอนต์ ตัวเลข คีย์ลัด และลิงก์ควบคุมจากแดชบอร์ด\nแท็บ Random win: ตั้งข้อความ สี ฟอนต์ ระยะสุ่ม และบันทึก — กด «สุ่มตอนนี้» หรือใช้ Action จากหน้า Actions",
  howto_actions_title: "4) Actions & Events",
  howto_actions_body:
    "สร้าง Action (เช่น เล่นเสียง เปิดไฟล์ หรือ random_win_spin) แล้วผูกกับ Event ตามประเภทอีเวนต์จากไลฟ์\nเมื่อเงื่อนไขตรง ระบบจะรัน Action — ดูผลได้ที่หน้า Logs",
  howto_random_title: "5) สุ่มผู้ชนะ (Random Win)",
  howto_random_body:
    "ชื่อผู้ชมจะถูกเก็บในคลังจากแชท ไลก์ ฟอลโลว์ ของขวัญ แชร์ หรือเข้าห้อง (ตามที่แบ็กเอนด์รองรับ)\nใน Overlays → Random win หรือสร้าง Action ประเภท random_win_spin เพื่อสปินจากสตรีมเดค\nโอเวอร์เลย์แสดงชื่อที่ชนะ — ปรับธีมและเวลาซ่อนชื่อได้ในหน้าตั้งค่าเดียวกัน",
  howto_gifts_logs_title: "6) ของขวัญ & Logs",
  howto_gifts_logs_body:
    "Gifts: นำเข้า/ดูแคตตาล็อกของขวัญเพื่อใช้กับทริกเกอร์หรืออ้างอิง\nLogs: ดูอีเวนต์ดิบและ Action ที่ถูกยิง — ช่วยเช็กว่าทุกอย่างทำงานตามที่คาด",
} as const;

const EN: { [K in keyof typeof TH]: string } = {
  nav_dashboard: "Dashboard",
  nav_dashboard_short: "Home",
  nav_overlays: "Overlays",
  nav_overlays_short: "OBS",
  nav_actions: "Actions / Events",
  nav_actions_short: "Act",
  nav_gifts: "Gifts",
  nav_gifts_short: "Gift",
  nav_logs: "Logs",
  nav_logs_short: "Log",
  nav_howto: "How to",
  nav_howto_short: "Help",
  overlay_sub_obs: "OBS links",
  overlay_sub_feed: "Feed",
  overlay_sub_win: "Wins",
  overlay_sub_random: "Random win",
  crumb_setup_main: "Setup",
  crumb_setup_sub: "Connection",
  crumb_overlays: "Overlays",
  crumb_overlay_obs: "OBS links",
  crumb_overlay_feed: "Event feed",
  crumb_overlay_win: "Win counter",
  crumb_overlay_random: "Random win",
  crumb_events_main: "Actions & Events",
  crumb_events_sub: "Triggers",
  crumb_gifts_main: "Gifts",
  crumb_gifts_sub: "Catalog",
  crumb_logs_main: "Logs",
  crumb_logs_sub: "System log",
  crumb_howto_main: "How to",
  crumb_howto_sub: "User guide",
  crumb_login: "Sign in",
  shell_search: "Search…",
  shell_connect: "Connect TikTok LIVE",
  shell_disconnect: "Disconnect",
  shell_connect_short: "Connect",
  shell_disconnect_short: "Off",
  shell_live_on: "LIVE connected",
  shell_live_off: "LIVE offline",
  shell_sign_out: "Sign out",
  shell_user: "User",
  shell_checking_auth: "Checking sign-in…",
  shell_checking_auth_hint: "Please wait",
  shell_redirect_login: "Redirecting to sign-in…",
  shell_redirect_login_hint: "If stuck, refresh the page",
  lang_th: "ไทย",
  lang_en: "EN",
  login_title: "Sign in to dashboard",
  login_discord: "Sign in with our Discord",
  login_dev: "Dev mode: instant access",
  login_wait: "After sign-in, wait — no need to refresh",
  login_access_denied: "Access denied — try again or contact admin",
  login_signing: "Opening Discord…",
  login_btn_discord: "Discord",
  login_btn_continue: "Continue",
  login_err: "Sign-in failed — try again",
  oauth_Configuration: "Sign-in is misconfigured — contact admin",
  oauth_Verification: "Link expired — try again",
  oauth_OAuthSignin: "Could not start Discord sign-in — try again",
  oauth_OAuthCallback: "Incomplete Discord response — try again",
  oauth_Callback: "Sign-in interrupted — try again",
  oauth_OAuthCreateAccount: "Could not create account — try again",
  oauth_OAuthAccountNotLinked: "Account linked elsewhere — contact admin",
  oauth_EmailCreateAccount: "Could not create account",
  oauth_SessionRequired: "Sign in required",
  oauth_Default: "Sign-in failed — try again",
  oauth_unknown: "Sign-in failed — try again or contact admin",
  setup_title: "Setup",
  setup_user: "Current username",
  setup_placeholder: "TikTok username",
  setup_connect: "Connect",
  setup_network: "Network (HTTP)",
  overlay_hero_title: "OBS / Live overlays",
  overlay_hero_p: "Pick a tab → copy URL into OBS Browser Source",
  overlay_step1: "Copy URL from the OBS tab",
  overlay_step2: "Connect so events flow",
  overlay_step3: "Save settings per tab",
  tab_obs_title: "OBS links",
  tab_obs_hint: "Copy URLs",
  tab_feed_title: "Event feed",
  tab_feed_hint: "Queue · background",
  tab_win_title: "Win counter",
  tab_win_hint: "Digits · hotkeys",
  tab_random_title: "Random win",
  tab_random_hint: "Pool · spin",
  url_rank_title: "Ranking / feed",
  url_rank_hint: "Live events — tune queue in Feed tab",
  url_alert_title: "Alert",
  url_alert_hint: "Short alert cards",
  url_win_title: "Win counter",
  url_win_hint: "On-stream number — style in Wins tab",
  url_rw_title: "Random win",
  url_rw_hint: "Pick from viewer pool",
  url_alt: ".html link",
  url_copy: "Copy URL",
  url_copy_short: "Copy",
  url_copied: "Copied",
  url_open: "Open",
  overlay_obs_tip: "OBS: try ~400×720 Browser Source — stay connected",
  feed_title: "Event feed",
  feed_hint: "Applies to Ranking URL",
  feed_queue: "Queue size",
  feed_bg: "Background",
  feed_bg_on: "Opaque — tap for transparent",
  feed_bg_off: "Transparent — tap for opaque",
  feed_color: "Background color (hex)",
  feed_opacity: "Opacity (%)",
  feed_save: "Save",
  win_control: "Win controls",
  win_control_hint: "Adjust value or hotkeys on overlay focus",
  howto_page_title: "How to use LiveFlux",
  howto_lead: "A straight path from first-time setup to going live — follow the steps in order.",
  howto_lang_title: "Language (ไทย / EN)",
  howto_lang_body:
    "The app defaults to English for a global audience.\nSwitch to Thai anytime with the «ไทย» button in the top bar (next to EN). Your choice is saved in this browser.",
  howto_sign_title: "1) Sign in",
  howto_sign_body:
    "If Discord login is enabled, sign in with Discord as configured by your admin.\nIn development mode you may get instant access without OAuth.",
  howto_setup_title: "2) Setup — connect TikTok LIVE",
  howto_setup_body:
    "Open Setup (home icon).\nEnter the TikTok username (no @) and press Connect — the header shows LIVE status when the bridge is up.\nUse Sim buttons (gift / like / follow / comment) to test events without a real live stream.\nThe Network box shows the backend HTTP host/port — use it when OBS or another PC on your LAN must reach this machine.",
  howto_overlay_title: "3) Overlays — add to OBS",
  howto_overlay_body:
    "Open Overlays and pick OBS links, Feed, Wins, or Random win.\nCopy each URL into an OBS Browser Source (~400×720 is a good starting size).\nFeed tab: queue, background color, opacity — save after changes.\nWins tab: font, digits, hotkeys, and dashboard/API links.\nRandom win tab: title, colors, spin timing — save; spin from here or via Actions.",
  howto_actions_title: "4) Actions & Events",
  howto_actions_body:
    "Create Actions (play sound, open file, random_win_spin, etc.) and attach them to Events for live triggers.\nWhen conditions match, the backend runs the Action — check the Logs page to verify.",
  howto_random_title: "5) Random win",
  howto_random_body:
    "Viewer names are collected into a pool from chat, likes, follows, gifts, shares, or joins (as supported by your backend).\nUse Overlays → Random win or an Action of type random_win_spin to run a spin from your stream deck.\nThe overlay shows the winner — tune theme and hide delay in the same settings tab.",
  howto_gifts_logs_title: "6) Gifts & Logs",
  howto_gifts_logs_body:
    "Gifts: import or browse the gift catalog for triggers and references.\nLogs: raw events and fired actions — useful when debugging your automation.",
};


export type I18nKey = keyof typeof TH;

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: I18nKey) => string;
};

const LanguageContext = createContext<Ctx | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw === "en" || raw === "th") setLangState(raw);
      } catch {
        /* ignore */
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* ignore */
    }
  }, []);

  const t = useCallback(
    (key: I18nKey) => {
      return lang === "en" ? EN[key] : TH[key];
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n(): Ctx {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useI18n must be used inside LanguageProvider");
  return ctx;
}

export function friendlyOAuthMessage(lang: Lang, code: string): string {
  const pack = lang === "en" ? EN : TH;
  const key = `oauth_${code}` as keyof typeof TH;
  if (key in pack && String(key).startsWith("oauth_")) return pack[key];
  return pack.oauth_unknown;
}
