# Deployment Guide

## Architecture

```
wordle-clone/          # React + Vite frontend → Vercel
server/                # Express + Socket.IO backend → Railway
```

Frontend and backend are on separate origins. Cross-origin communication is handled via CORS and `withCredentials`.

---

## Environment Variables

### Backend (Railway)

| Variable | Purpose | Example |
|----------|---------|---------|
| `PORT` | Server port (auto-set by Railway) | `8080` |
| `CLIENT_URL` | Allowed frontend origins for CORS (comma-separated) | `https://wordle.zikorachinedu.com,https://*.vercel.app` |

### Frontend (Vercel)

| Variable | Purpose | Example |
|----------|---------|---------|
| `VITE_API_URL` | Backend API base URL | `https://wordle-clone-production-0957.up.railway.app` |

**Important:** `VITE_API_URL` must include `https://` and must NOT have a trailing slash.

`CLIENT_URL` accepts a comma-separated list of allowed origins, so the custom domain, the
`*.vercel.app` URL, and preview deployments can all be permitted at once. An entry may use `*`
as a single-label wildcard — `https://*.vercel.app` matches `https://wordle-clone-abc123.vercel.app`
but not a nested subdomain. Trailing slashes are stripped automatically; the scheme still has to
match exactly (`https://` and `http://` are different origins).

---

## How It Works

### Local Development

- Frontend runs on `http://localhost:5173` (Vite dev server)
- Backend runs on `http://localhost:3001` (Express)
- Vite proxies `/api` and `/socket.io` to the backend (`vite.config.ts`)
- `VITE_API_URL` is empty in `wordle-clone/.env`, so fetches use relative paths → proxy handles routing

### Production

- `VITE_API_URL` is baked into the frontend at build time (Vite replaces `import.meta.env.VITE_API_URL`)
- All `fetch()` calls in `wordle-clone/src/lib/api.ts` are prefixed with `API_URL`
- Socket.IO in `wordle-clone/src/hooks/useSocket.ts` connects to `VITE_API_URL` with `withCredentials: true`
- Backend uses `cors` middleware and Socket.IO CORS config, both reading `CLIENT_URL`

---

## Key Files Changed for Deployment

| File | What changed |
|------|-------------|
| `server/src/index.ts` | Reads `PORT` and `CLIENT_URL` from env; added `cors` middleware with credentials |
| `server/package.json` | Added `cors` + `@types/cors` dependencies |
| `wordle-clone/src/lib/api.ts` | All fetch URLs prefixed with `API_URL` from `import.meta.env.VITE_API_URL` |
| `wordle-clone/src/hooks/useSocket.ts` | Socket connects to `VITE_API_URL`; added `withCredentials: true` |
| `wordle-clone/.env` | Default empty `VITE_API_URL=` for local dev |
| `.gitignore` | Added `.env.local`, `.env.production.local` |
| `wordle-clone/package.json` | Downgraded to Vite 7 + `@vitejs/plugin-react@5` (Vite 8 incompatible with `@tailwindcss/vite@4`) |

---

## Railway Setup

1. Create project → deploy from GitHub
2. Set **Root Directory** to `server`
3. Railway auto-detects Node.js, runs `npm install && npm run build` then `npm start`
4. Add env var: `CLIENT_URL` = `https://<your-app>.vercel.app`
5. Go to **Settings → Networking → Generate Domain** (enter the port shown in deploy logs, e.g. `8080`)
6. Copy the generated `*.up.railway.app` URL

## Vercel Setup

1. Import from GitHub
2. Set **Root Directory** to `wordle-clone`
3. Framework auto-detected as Vite
4. Add env var: `VITE_API_URL` = `https://<your-railway-url>.up.railway.app` (include `https://`, no trailing slash)
5. Deploy

## After Both Are Up

- Update `CLIENT_URL` on Railway with the real Vercel URL (no trailing slash)
- Railway auto-redeploys; Vercel needs a manual redeploy if you change `VITE_API_URL`
- Env var changes on Vercel require a redeploy since they're baked in at build time

---

## Troubleshooting

| Problem | Cause | Fix |
|---------|-------|-----|
| 404 on API calls hitting Vercel URL | `VITE_API_URL` missing or empty | Set it in Vercel env vars, redeploy |
| 404 on API calls hitting Railway URL | Missing `https://` in `VITE_API_URL` | Add `https://` prefix |
| CORS error with mismatched origin | Trailing slash on `CLIENT_URL` | Remove trailing `/` from Railway's `CLIENT_URL` |
| Socket.IO won't connect | `VITE_API_URL` not set or wrong | Verify it matches Railway domain exactly |
| Build fails: peer dependency conflict | `@tailwindcss/vite` doesn't support Vite 8 | Use Vite 7 + `@vitejs/plugin-react@5` |
| Build fails: unused variable TS error | Strict TypeScript in CI | Fix the error locally, push again |

---

## Build & Start Commands

### Frontend (`wordle-clone/`)
```bash
npm run dev      # Vite dev server with proxy
npm run build    # tsc -b && vite build
npm run preview  # Preview production build
```

### Backend (`server/`)
```bash
npm run dev      # tsx watch (hot reload)
npm run build    # tsc → dist/
npm start        # node dist/index.js
```
