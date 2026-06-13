/**
 * When true, dashboard routes require sign-in (Discord or local dev credentials).
 * - Production (Vercel): Discord env vars from project settings.
 * - Local dev: copy `.env.example` → `.env.local` (Discord and/or NEXTAUTH_DEV_LOGIN=1).
 */
export function isAuthGateEnabled(): boolean {
  const secret = process.env.NEXTAUTH_SECRET?.trim();
  if (!secret) return false;

  const hasDiscord =
    Boolean(process.env.DISCORD_CLIENT_ID?.trim()) &&
    Boolean(process.env.DISCORD_CLIENT_SECRET?.trim());

  const hasDevLogin =
    process.env.NODE_ENV !== "production" && process.env.NEXTAUTH_DEV_LOGIN?.trim() === "1";

  return hasDiscord || hasDevLogin;
}

export function isDiscordLoginMode(): boolean {
  return (
    Boolean(process.env.DISCORD_CLIENT_ID?.trim()) &&
    Boolean(process.env.DISCORD_CLIENT_SECRET?.trim())
  );
}
