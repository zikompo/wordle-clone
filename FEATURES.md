# Wordle Clone - Features

A full-stack multiplayer Wordle game with real-time lobbies, timed rounds, and session scoring.

---

## Game Modes

### Solo Play
- Classic Wordle: guess a 5-letter word in 6 tries
- Color-coded feedback after each guess:
  - **Green** - correct letter, correct position
  - **Yellow** - correct letter, wrong position
  - **Gray** - letter not in the word
- Answer revealed on win or loss
- Instant replay with "Play Again"

### Multiplayer
- Create or join lobbies with up to 7 players
- All players solve the same word simultaneously
- Host controls round flow (start, next round)
- Real-time visibility into other players' progress (color-only, no letters leaked)
- Sequential rounds with cumulative scoring

---

## Lobby System

- **6-character lobby codes** using an ambiguity-safe charset (no I/O/L/0 confusion)
- **Copy-to-clipboard** with "Copied!" feedback
- **Host privileges**: start rounds, configure timer, auto-transferred if host leaves
- **Player cap**: 7 players per lobby
- **Auto-cleanup**: lobbies expire after 15 minutes of inactivity
- **Join validation**: can't join mid-round, can't join full lobbies

---

## Real-Time Multiplayer

- **Live player sidebar** showing all opponents:
  - Mini color grids (5x6) update in real-time as others guess
  - Connection status indicator (green pulsing dot)
  - Guess count and completion status ("Solved" / "Failed")
- **Desktop**: vertical sidebar on the left
- **Mobile**: horizontal scrollable bar at the top
- **Privacy**: opponents only see color patterns, never actual letters (until round ends)

---

## Timed Rounds

- Host can enable a countdown timer during the lobby waiting phase
- **Duration options**: 1 minute, 2 minutes, 3 minutes, 5 minutes
- Timer is server-synced across all clients
- Visual urgency cues:
  - Normal color above 30 seconds
  - **Yellow** below 30 seconds
  - **Red with pulse** below 10 seconds
- When time runs out, all remaining players are marked as lost and the round ends

---

## Scoring

### Per-Round Points
- Points awarded = 7 minus guesses used (solve in 1 = 6 pts, solve in 6 = 1 pt)
- Loss = 0 points
- Solve time tracked in milliseconds

### Session Leaderboard
- Persists across all rounds in a lobby session
- Sorted by: wins (desc) > total points (desc) > total guesses (asc)
- Tracks: wins, total points, average guesses, rounds played

### Result Modal (Multiplayer)
Three tabs after each round:
- **Round**: leaderboard for the current round with solve times
- **Session**: cumulative standings (appears after round 2+)
- **Compare**: side-by-side full guess grids for all players

---

## Reconnection

- **60-second grace period** if a player disconnects
- On reconnect: full game state is restored (guesses, grid, timer position)
- Session stored in `sessionStorage` — survives page refresh
- Other players see disconnect/reconnect status in real-time
- If grace period expires, player is removed from the lobby

---

## Keyboard & Input

### Physical Keyboard
- A-Z keys to type letters
- Enter to submit guess
- Backspace to delete
- Modifier keys (Ctrl, Cmd, Alt) are ignored

### On-Screen Keyboard
- Full QWERTY layout in 3 rows
- Keys update color after each guess (green/yellow/gray)
- Enter and Backspace as wide keys
- Tap feedback with scale animation

---

## Animations

- **Flip-reveal**: tiles flip to show color result (500ms, staggered 200ms per tile)
- **Pop-in**: tile scales up briefly when a letter is typed (100ms)
- **Shake**: row shakes side-to-side on invalid guess (500ms)
- **Fade-in-up**: modal entrance (400ms)
- **Toast slide-down**: error messages slide in from top (200ms, auto-dismiss after 2s)
- **Pulse dot**: connection indicator pulses on active players

---

## Theming

- **Dark mode** (default) and **Light mode**
- Toggle via sun/moon icon in the top-right corner
- Persists across sessions via `localStorage`
- Defaults to system preference (`prefers-color-scheme`)
- Full color palette for both modes (backgrounds, text, borders, feedback colors)

---

## Responsive Design

- **Mobile-first** layout with breakpoints at 640px, 768px, 1024px
- Tiles: 52px on mobile, 60px on desktop
- Keyboard keys scale with viewport
- Player sidebar switches between horizontal (mobile) and vertical (desktop)
- Result modal adapts width for comparison grids

---

## Error Handling

- Toast notifications for all errors (top-center, auto-dismiss)
- Client-side validation:
  - Guess must be exactly 5 letters
  - Display name: 1-16 characters
  - Lobby code: 6 characters
- Server-side validation:
  - Word must exist in dictionary
  - Player must be in lobby
  - Only host can start rounds
  - Need at least 2 players to start
- Examples: "Not a valid word", "Lobby is full", "Only the host can start rounds"

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite 7, Tailwind CSS 4 |
| Backend | Express 5, Socket.IO 4, TypeScript |
| Real-time | WebSocket (with polling fallback) |
| State | In-memory (Maps) on server, React hooks on client |
| Deployment | Vercel (frontend) + Railway (backend) |
