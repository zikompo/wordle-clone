# Wordle Clone

Full-stack multiplayer Wordle game with real-time lobbies, timed rounds, and session scoring.

## Project Structure

```
wordle-clone/   # React 19 + TypeScript + Vite 7 + Tailwind CSS 4 frontend
server/         # Express 5 + Socket.IO 4 + TypeScript backend
```

- Frontend deploys to Vercel, backend deploys to Railway
- Cross-origin communication via CORS + `withCredentials`
- Real-time multiplayer via WebSocket (Socket.IO)

## Key Documentation

- **DEPLOYMENT.md** — Full deployment guide: environment variables, Railway/Vercel setup, CORS config, troubleshooting
- **FEATURES.md** — Complete feature list: game modes, lobby system, scoring, reconnection, animations, theming

## Development

### Frontend (`wordle-clone/`)
```bash
npm run dev      # Vite dev server with proxy
npm run build    # tsc -b && vite build
```

### Backend (`server/`)
```bash
npm run dev      # tsx watch (hot reload)
npm run build    # tsc → dist/
npm start        # node dist/index.js
```

Local dev uses Vite proxy for `/api` and `/socket.io` — no `VITE_API_URL` needed locally.
