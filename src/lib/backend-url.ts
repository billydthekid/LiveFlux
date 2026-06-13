/**
 * URL ของ backend (Socket.IO + REST).
 *
 * Architecture: frontend deploy บน Vercel (HTTPS) แต่ backend อยู่ในเครื่อง user
 * ผ่าน LiveFlux.exe → localhost:4567 เสมอ
 *
 * - Override ด้วย `NEXT_PUBLIC_BACKEND_URL` ได้ (dev / LAN test)
 * - Override ด้วย `?backend=http://...` ใน URL ได้ (debug)
 * - Override ด้วย localStorage key `lf-backend-url` ได้ (advanced users)
 */
const STORAGE_KEY = "lf-backend-url";
const DEFAULT_BACKEND = "http://localhost:4567";

export function getBackendUrl(): string {
  if (typeof window !== "undefined") {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromQuery = params.get("backend")?.trim();
      if (fromQuery) {
        localStorage.setItem(STORAGE_KEY, fromQuery);
        return fromQuery.replace(/\/$/, "");
      }
      const fromStorage = localStorage.getItem(STORAGE_KEY)?.trim();
      if (fromStorage) return fromStorage.replace(/\/$/, "");
    } catch {
      /* ignore */
    }
  }

  if (typeof process !== "undefined" && process.env.NEXT_PUBLIC_BACKEND_URL?.trim()) {
    return process.env.NEXT_PUBLIC_BACKEND_URL.trim().replace(/\/$/, "");
  }

  return DEFAULT_BACKEND;
}
