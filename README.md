# LiveFlux Frontend

Next.js 16 web dashboard for **LiveFlux** — TikTok Live automation & overlay control panel.

## 🚀 Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/billydthekid/LiveFlux)

### Environment Variables (Required for Discord Login)

| Variable | Value |
|----------|-------|
| `NEXTAUTH_URL` | `https://your-domain.vercel.app` |
| `NEXTAUTH_SECRET` | `openssl rand -base64 32` |
| `DISCORD_CLIENT_ID` | Discord OAuth2 Client ID |
| `DISCORD_CLIENT_SECRET` | Discord OAuth2 Client Secret |

### Discord OAuth2 Redirect URI

Add this to your Discord Application → OAuth2 → Redirects:

```
https://your-domain.vercel.app/api/auth/callback/discord
```

## 🛠️ Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Tech Stack

- Next.js 16 + React 19
- TailwindCSS 4
- Socket.IO Client
- NextAuth.js (Discord OAuth2)
- Lucide React Icons
