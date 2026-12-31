# Wordle Royale

A real-time **multiplayer Wordle** web app where up to **7 players** share a lobby code and race through the same 5-letter puzzle simultaneously—complete with live color-coded opponent grids, optional timed rounds, post-solve spectating, and cumulative session leaderboards.

**Live app:** [wordle.zikorachinedu.com](https://wordle.zikorachinedu.com)

---

## Features

- **Solo & Multiplayer modes:** Play classic unlimited Wordle solo or create/join real-time lobbies with up to 7 players solving the same word head-to-head.
- **Ambiguity-safe lobby codes:** 6-character codes (excluding lookalike characters like `I/O/L/0`) with one-click copy, host controls, automatic host handoff on leave, and 15-minute idle cleanup.
- **Live opponent grids (spoiler-free):** Watch every opponent's 5×6 mini-grid fill with greens, yellows, and grays in real time as guesses land—without revealing their letters until the round finishes.
- **Post-solve spectating:** Once you finish, spectate remaining players live until the round wraps up.
- **Server-synced timed rounds:** Hosts can optionally enable 1-, 2-, 3-, or 5-minute countdowns synchronized from the server, with yellow (<30s) and pulsing red (<10s) urgency cues.
- **Multi-round scoring & comparison:** Points scale with guesses remaining (`7 - guesses` for wins, `0` on loss), tracking wins, total points, average guesses, and solve time across **Round**, **Session**, and side-by-side **Compare** modal tabs.
- **Resilient reconnection:** 60-second disconnect grace period backed by `sessionStorage` so refreshing or briefly dropping connection restores your full board, guesses, and timer seamlessly.
- **Polished UX:** Staggered tile-flip reveals, pop-in typing, invalid-guess row shakes, physical + on-screen keyboard state tracking, dark/light theme toggle, and responsive desktop/mobile layouts.

For the exhaustive feature specification, see [FEATURES.md](FEATURES.md).

---

## Architecture

```text
wordle-clone/ (React 19 + TypeScript + Vite 7 + Tailwind CSS 4)  ──► Vercel
        │  REST (/api) + WebSocket (/socket.io)
        ▼
server/       (Express 5 + Socket.IO 4 + TypeScript)             ──► Railway
        ├─ services/lobbyManager.ts   In-memory rooms, timers, scoring, reconnect grace
        ├─ services/gameLogic.ts      Server-authoritative Wordle tile evaluation
        ├─ services/wordBank.ts       Solution & valid-guess dictionary validation
        └─ socket/handlers.ts         Real-time lobby, guess, spectate & round events
```

- **Server-authoritative gameplay:** The target word never leaves the server until a round concludes. Every guess is validated against `valid-guesses.txt` and scored server-side before broadcasting only tile color evaluations (`correct` / `present` / `absent`) to opponents.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite 7, Tailwind CSS v4 |
| Backend | Node.js, Express 5, Socket.IO 4, TypeScript |
| Realtime | WebSockets (Socket.IO with polling fallback) |
| Deployment | Vercel (Frontend) + Railway (WebSocket Server) |

---

## Project Layout

```text
wordle-clone/              Frontend SPA
  src/components/          GameScreen, GuessGrid, PlayerSidebar, MiniGuessGrid,
                           SpectateModal, ResultModal, ComparisonGrid, CountdownTimer,
                           Keyboard, LobbyWaitingScreen, ThemeToggle
  src/hooks/               Countdown timer & socket/game hooks

server/                    Real-time game server
  data/                    solutions.txt & valid-guesses.txt dictionaries
  src/routes/              REST endpoints for lobby/game state
  src/services/            lobbyManager.ts, gameLogic.ts, wordBank.ts
  src/socket/              Socket.IO event handlers
```

---

## Local Development

Run the backend and frontend in separate terminals (Vite automatically proxies `/api` and `/socket.io` to the local Express server):

```bash
# 1. Start the Express + Socket.IO backend
cd server
npm install
npm run dev

# 2. Start the Vite React frontend
cd wordle-clone
npm install
npm run dev
```

### Production Builds

```bash
# Frontend
cd wordle-clone && npm run build

# Backend
cd server && npm run build && npm start
```

---

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for full Vercel (frontend), Railway (backend), CORS, and environment-variable configuration.
