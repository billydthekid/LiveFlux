export const dynamic = "force-dynamic";

import { isDiscordLoginMode } from "@/lib/auth-gate";
import { LoginClientSuspense } from "./login-client";

export default function LoginPage() {
  const mode = isDiscordLoginMode() ? "discord" : "local";
  return <LoginClientSuspense mode={mode} />;
}
