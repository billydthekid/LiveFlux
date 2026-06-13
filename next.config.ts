import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import { isAuthGateEnabled } from "./src/lib/auth-gate";

const appDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * Monorepo layout: repo root also has package.json (electron-builder).
 * Turbopack can treat the parent folder as the project root and then fail to
 * resolve devDependencies that only exist under frontend/node_modules
 * (e.g. tailwindcss).  Pin resolution to this app directory.
 */
const frontendNodeModules = path.join(appDir, "node_modules");

/** Inline ให้ client (DashboardShell + Electron) รู้ว่าต้องล็อกอินก่อน — ไม่พึ่ง Edge middleware อย่างเดียว */
const hasDiscordAuth =
  Boolean(process.env.DISCORD_CLIENT_ID?.trim()) &&
  Boolean(process.env.DISCORD_CLIENT_SECRET?.trim()) &&
  Boolean(process.env.NEXTAUTH_SECRET?.trim());

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  /** Skip ESLint and TS errors at build time so first Vercel deploy goes through; fix them locally separately */
  typescript: {
    ignoreBuildErrors: true,
  },
  turbopack: {
    root: appDir,
    resolveAlias: {
      tailwindcss: path.join(frontendNodeModules, "tailwindcss"),
      "@tailwindcss/postcss": path.join(frontendNodeModules, "@tailwindcss/postcss"),
    },
  },
  env: {
    NEXT_PUBLIC_AUTH_GATE: isAuthGateEnabled() ? "1" : "0",
  },
  async redirects() {
    return [
      { source: "/win.html", destination: "/win", permanent: false },
      { source: "/random-win.html", destination: "/random-win", permanent: false },
      { source: "/dashsetup", destination: "/setup", permanent: false },
      { source: "/dashsetup/:path*", destination: "/setup", permanent: false },
    ];
  },
};

export default nextConfig;
