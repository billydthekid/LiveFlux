import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import DiscordProvider from "next-auth/providers/discord";

/** Copy จาก Discord บางทีได้ฟันหนู เว้นวรรค หรือ mention <@&id> — เก็บแต่เลข snowflake */
function normalizeDiscordSnowflake(raw: string | undefined | null): string {
  let s = String(raw ?? "").trim();
  if (!s) return "";
  s = s.replace(/\uFEFF/g, "").replace(/^[\s"'`<]+|[\s"'`>]+$/g, "").trim();
  const mr = s.match(/^<@&(\d{15,22})>$/);
  if (mr) return mr[1];
  const md = s.match(/^(\d{15,22})$/);
  if (md) return md[1];
  const digits = s.match(/\d{15,22}/);
  return digits ? digits[0] : s.replace(/\D/g, "") || "";
}

function memberRolesInclude(roles: string[] | undefined, roleIdNeed: string): boolean {
  const roleSet = new Set((roles || []).map((r) => normalizeDiscordSnowflake(r)).filter(Boolean));
  return roleSet.has(roleIdNeed);
}

/**
 * เช็ค role หลัง OAuth สำเร็จ
 * 1) ใช้ access_token ผู้ใช้ + guilds.members.read (ไม่ต้องผูกบอทก็ได้ ถ้า scope ครบ + ให้ความยินยในดิส)
 * 2) ถ้าไม่ได้ ลองด้วยบอท (ต้องบอทอยากิลด์ + token ถูก)
 */
async function discordUserHasRequiredRole(userId: string, userAccessToken: string | undefined): Promise<boolean> {
  if (process.env.NEXTAUTH_SKIP_ROLE_VERIFY?.trim() === "1") {
    return true;
  }

  const guildId = normalizeDiscordSnowflake(process.env.DISCORD_GUILD_ID);
  const roleIdNeed = normalizeDiscordSnowflake(process.env.DISCORD_REQUIRED_ROLE_ID);
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();

  if (!guildId || !roleIdNeed) {
    return true;
  }

  const uid = normalizeDiscordSnowflake(userId);

  if (userAccessToken) {
    try {
      const res = await fetch(`https://discord.com/api/v10/users/@me/guilds/${guildId}/member`, {
        headers: { Authorization: `Bearer ${userAccessToken}` },
      });
      const bodyText = await res.text();
      if (res.ok) {
        try {
          const member = JSON.parse(bodyText) as { roles?: string[] };
          const ok = memberRolesInclude(member.roles, roleIdNeed);
          if (!ok) {
            console.error("[auth] (OAuth token) missing role:", roleIdNeed, "— check Role ID matches role 'test'");
          }
          return ok;
        } catch {
          console.error("[auth] (OAuth token) parse member JSON failed");
        }
      } else {
        console.error("[auth] (OAuth token) GET @me/guilds/…/member:", res.status, bodyText.slice(0, 240));
      }
    } catch (e) {
      console.error("[auth] (OAuth token) fetch error:", e);
    }
  }

  if (!botToken) {
    console.error(
      "[auth] No bot fallback. Enable scope guilds.members.read on app + re-authorize Discord, OR set DISCORD_BOT_TOKEN + invite bot.",
    );
    return false;
  }

  try {
    const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${uid}`, {
      headers: { Authorization: `Bot ${botToken}` },
    });
    const bodyText = await res.text();
    if (!res.ok) {
      console.error("[auth] (bot) GET guild member:", res.status, guildId, uid, bodyText.slice(0, 280));
      return false;
    }
    const member = JSON.parse(bodyText) as { roles?: string[] };
    const ok = memberRolesInclude(member.roles, roleIdNeed);
    if (!ok) console.error("[auth] (bot) role mismatch:", roleIdNeed);
    return ok;
  } catch (e) {
    console.error("[auth] (bot) fetch error:", e);
    return false;
  }
}

const useDiscord = Boolean(process.env.DISCORD_CLIENT_ID?.trim() && process.env.DISCORD_CLIENT_SECRET?.trim());

export const authOptions: NextAuthOptions = {
  secret:
    process.env.NEXTAUTH_SECRET ||
    (process.env.NODE_ENV === "production" ? "set-NEXTAUTH_SECRET-in-env" : "dev-insecure-secret-change"),
  providers: useDiscord
    ? [
        DiscordProvider({
          clientId: process.env.DISCORD_CLIENT_ID!,
          clientSecret: process.env.DISCORD_CLIENT_SECRET!,
          authorization: {
            params: {
              scope: "identify email guilds guilds.members.read",
            },
          },
        }),
      ]
    : [
        CredentialsProvider({
          id: "local",
          name: "Local",
          credentials: {},
          async authorize() {
            return { id: "local-dashboard", name: "Local" };
          },
        }),
      ],
  pages: {
    signIn: "/login",
    /** signIn callback false (เช่นไม่มี role) → ให้ไปหน้า login พร้อม ?error=AccessDenied แทนหน้าขาวของ NextAuth */
    error: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "credentials") return true;
      if (!user?.id) return false;
      return discordUserHasRequiredRole(user.id, account?.access_token ?? undefined);
    },
  },
};
