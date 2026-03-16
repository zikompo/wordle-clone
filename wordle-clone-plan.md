# Multiplayer Wordle Clone — Planning Document

## Overview

A Wordle-style word guessing game with unlimited play and real-time multiplayer lobbies. Players guess five-letter words with color-coded feedback. Friends can join a shared lobby via a code and race to solve the same word.

---

## Core Gameplay

- Player has **6 attempts** to guess a hidden 5-letter word.
- After each guess, each letter is marked:
  - **Green**: correct letter, correct position.
  - **Yellow**: correct letter, wrong position.
  - **Gray**: letter not in the word.
- The on-screen keyboard reflects letter states across all guesses.
- Unlimited rounds: after completing (win or lose), the player can start a new word immediately.

---

## Multiplayer

### Lobby System

- A player creates a lobby and receives a **short alphanumeric code** (e.g., `ABCD12`).
- Other players enter the code to join the lobby.
- All players in a lobby solve the **same word** simultaneously.
- The lobby creator can start a new round once all players finish (or via a "next word" action).

### Player Name Entry (Kahoot-Style)

- When joining a lobby, the player is prompted to enter a **display name** (free text, 1-16 chars).
- Name is shown in the sidebar and results screen.
- No accounts or sign-up required. Name is session-scoped.
- Optional: basic profanity filter on names.

### Real-Time Sidebar (Mini Guess Grids)

Inspired by NYT Wordle's multiplayer view. A left-hand sidebar shows all players' progress in real time:

- Each player has a row: **display name** + a **mini 6x5 tile grid**.
- As a player submits guesses, their mini grid fills in with colored tiles (green/yellow/gray) — but **no letters are shown**. This lets you see opponents' progress without spoiling their strategy.
- When a player wins, their row can show a checkmark or highlight.
- When a player loses (6 guesses used), their row is marked accordingly.
- The local player's own row is visually distinguished (e.g., highlighted border).
- Post-round: optionally expand the mini grids to full letter grids for comparison.

### Lobby Lifecycle

1. **Created** — host generates code, lobby is in waiting state.
2. **In Progress** — a round is active, players are guessing.
3. **Round Complete** — all players finished or timed out; results shown.
4. **Closed** — host leaves or lobby times out after inactivity (e.g., 15 min).

---

## Word Bank

- A curated list of common 5-letter English words (aim for ~2,000-3,000 words).
- Source candidates: filtered subset of the original Wordle word list, or a curated list from a public domain source.
- Separate **solution list** (common, well-known words) from **valid guesses list** (larger set, ~10,000+ words including obscure ones players might try).
- Words are selected randomly per round, not on a daily rotation.

---

## Tech Stack

| Layer        | Technology                        | Notes                                      |
|--------------|-----------------------------------|--------------------------------------------|
| Frontend     | React + TypeScript                | Vite for bundling                          |
| Styling      | Tailwind CSS                      | Responsive, mobile-first                   |
| Backend      | Node.js + Express (or Fastify)    | REST endpoints + WebSocket server          |
| Real-Time    | Socket.IO                         | Lobby state sync, player updates           |
| Database     | SQLite (dev) / PostgreSQL (prod)  | Lobby state, player scores, word bank      |
| Deployment   | Railway, Render, or Fly.io        | Simple container-based deployment          |

### Why These Choices

- **React + TS**: type safety helps with game state logic; large ecosystem.
- **Socket.IO**: handles lobby sync cleanly; fallback to polling built in.
- **SQLite for dev**: zero config, easy to iterate. Swap to Postgres when deploying.

---

## Data Models

### Word

```
id: integer (PK)
word: string (5 chars, unique, indexed)
is_solution: boolean   -- true = can be selected as the answer
```

### Lobby

```
id: string (PK, the lobby code)
host_player_id: string (FK)
current_word_id: integer (FK)
status: enum [waiting, in_progress, complete]
created_at: timestamp
updated_at: timestamp
```

### Player (session-based, no auth required for MVP)

```
id: string (PK, generated client-side or on connect)
display_name: string
lobby_id: string (FK, nullable)
```

### PlayerRound

```
id: integer (PK)
player_id: string (FK)
lobby_id: string (FK)
guesses: JSON array of strings
result: enum [in_progress, won, lost]
solve_time_ms: integer (nullable)
created_at: timestamp
```

---

## API Endpoints (REST)

| Method | Route                  | Description                          |
|--------|------------------------|--------------------------------------|
| POST   | `/api/lobby`           | Create a new lobby, return code      |
| GET    | `/api/lobby/:code`     | Get lobby info (status, players)     |
| POST   | `/api/lobby/:code/join`| Join a lobby with a display name (required) |
| POST   | `/api/lobby/:code/start`| Host starts a new round             |

## WebSocket Events

### Client to Server

| Event            | Payload                      | Description                        |
|------------------|------------------------------|------------------------------------|
| `submit_guess`   | `{ lobbyCode, guess }`       | Player submits a guess             |
| `request_new_round` | `{ lobbyCode }`           | Host requests next word            |

### Server to Client

| Event            | Payload                              | Description                              |
|------------------|--------------------------------------|------------------------------------------|
| `guess_result`   | `{ guess, colors[], roundResult }`   | Feedback for the submitting player       |
| `player_update`  | `{ playerId, guessNumber, colors[], status }` | Broadcast: a player guessed; includes color row for their mini grid |
| `round_started`  | `{ roundId }`                        | New round begins                         |
| `round_ended`    | `{ results[] }`                      | All players done; full results           |
| `player_joined`  | `{ playerId, displayName }`          | Someone joined the lobby                 |
| `player_left`    | `{ playerId }`                       | Someone left                             |

---

## Frontend Components

```
App
├── HomeScreen
│   ├── CreateLobbyButton
│   ├── JoinLobbyInput (code entry)
│   └── SoloPlayButton
├── NameEntryScreen (Kahoot-style: enter display name before joining/creating)
├── GameScreen
│   ├── PlayerSidebar (left side, visible in multiplayer)
│   │   ├── LobbyCode (copyable, with invite link)
│   │   └── PlayerCard[] (one per player)
│   │       ├── PlayerName
│   │       └── MiniGuessGrid (6x5 color-only tiles, no letters)
│   ├── GuessGrid (6 rows x 5 cols, the local player's board)
│   ├── Keyboard (on-screen, color-coded)
│   └── ResultModal (win/loss, stats, play again / next round)
└── Header
    ├── LobbyInfo
    └── HowToPlayModal
```

### MiniGuessGrid Spec

The mini guess grid is a compact 6-row x 5-column grid of small colored squares displayed in the sidebar for each player:

- Each cell is a small square (~12-16px).
- **Before a guess is made**: cells are empty/border-only.
- **After a guess**: cells fill with green, yellow, or gray matching that guess's evaluation.
- **No letters are ever shown** in the mini grid during the round. This prevents opponents from reverse-engineering each other's guesses.
- The grid updates in real time via the `player_update` WebSocket event, which includes the `colors[]` array for the latest guess row.
- The local player's mini grid in the sidebar should stay in sync with their main board.

### Multiplayer UX Flow

1. Player lands on **HomeScreen** and taps "Create Lobby" or "Join Lobby".
2. **NameEntryScreen** appears: player types a display name (1-16 chars) and confirms.
3. If creating: lobby code is generated and shown. Player waits in a lobby waiting room.
4. If joining: player enters the lobby code. On success, they enter the waiting room.
5. Host presses "Start Round". Server picks a word. All players see the game board.
6. During play: the **PlayerSidebar** on the left shows all players' mini grids updating live.
7. When all players finish (or host ends round): **ResultModal** shows, and optionally the full letter grids are revealed for comparison.
8. Host can start the next round from the result screen.

---

## Game Logic (Important Details)

### Guess Validation

1. Must be exactly 5 letters.
2. Must be in the valid guesses word list (reject nonsense).
3. Normalize to uppercase.

### Color Assignment Algorithm

This needs to handle duplicate letters correctly:

```
function evaluateGuess(guess, answer):
    result = [gray, gray, gray, gray, gray]
    answerLetters = copy of answer as array

    // First pass: mark greens
    for i in 0..4:
        if guess[i] == answer[i]:
            result[i] = green
            answerLetters[i] = null  // consumed

    // Second pass: mark yellows
    for i in 0..4:
        if result[i] != green:
            j = answerLetters.indexOf(guess[i])
            if j != -1:
                result[i] = yellow
                answerLetters[j] = null  // consumed

    return result
```

This two-pass approach prevents double-counting letters.

### Anti-Cheat (Multiplayer)

- The answer word is **never sent to the client**. Guesses are submitted to the server; the server returns color results.
- The word is only revealed to the client after the round ends (win, loss, or lobby round complete).

---

## Solo Mode

- Same gameplay, but no lobby. Word selected server-side per round.
- Can be played without entering a name.
- Optional: track a local win streak in localStorage.

---

## Build Phases

### Phase 1 — Solo Play (Foundation)

- [ ] Set up project (Vite + React + TS, Express backend)
- [ ] Import and seed the word bank
- [ ] Build the guess grid and keyboard UI
- [ ] Implement guess submission and color evaluation on the server
- [ ] Win/loss detection and result modal
- [ ] "Play Again" flow

### Phase 2 — Multiplayer Lobbies

- [ ] Lobby creation and code generation
- [ ] Name entry screen (Kahoot-style, shown before joining/creating a lobby)
- [ ] Join lobby flow (code entry + display name)
- [ ] Socket.IO integration for real-time updates
- [ ] Shared word per lobby round
- [ ] Player sidebar with mini guess grids (color-only, no letters)
- [ ] Broadcast `player_update` with color row on each guess
- [ ] Host controls (start round, new word)

### Phase 3 — Polish

- [ ] Animations (tile flip on reveal, shake on invalid guess)
- [ ] Mobile-responsive layout
- [ ] Dark mode / light mode toggle
- [ ] Post-round guess grid comparison view
- [ ] Share result as emoji grid (clipboard)
- [ ] Sound effects (optional)

### Phase 4 — Optional Enhancements

- [ ] Timed mode (e.g., 2-minute rounds)
- [ ] Lobby chat
- [ ] Persistent stats per player (requires accounts or cookies)
- [ ] Leaderboard within a lobby across multiple rounds
- [ ] Custom word mode (host picks the word)

---

## Open Questions

- **Auth**: MVP uses ephemeral player IDs (no sign-up). Worth adding lightweight auth (e.g., magic link or guest cookies) for persistent stats?
- **Scaling**: Socket.IO with a single server works for small lobbies. If scaling is needed later, consider Redis adapter for Socket.IO.
- **Word list licensing**: Verify the word list source is public domain or permissively licensed.
- **Hard mode**: Enforce that subsequent guesses must use confirmed green/yellow letters? Add as a toggle?
- **Max lobby size**: Cap at 8-10 players to keep the UI manageable?

---

## File Structure (Suggested)

```
wordle-clone/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── GuessGrid.tsx
│   │   │   ├── MiniGuessGrid.tsx
│   │   │   ├── PlayerSidebar.tsx
│   │   │   ├── PlayerCard.tsx
│   │   │   ├── Keyboard.tsx
│   │   │   ├── NameEntryScreen.tsx
│   │   │   ├── ResultModal.tsx
│   │   │   └── HomeScreen.tsx
│   │   ├── hooks/
│   │   │   ├── useGame.ts
│   │   │   └── useSocket.ts
│   │   ├── lib/
│   │   │   └── constants.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── tailwind.config.ts
│   └── vite.config.ts
├── server/
│   ├── src/
│   │   ├── routes/
│   │   │   └── lobby.ts
│   │   ├── services/
│   │   │   ├── gameLogic.ts
│   │   │   ├── lobbyManager.ts
│   │   │   └── wordBank.ts
│   │   ├── socket/
│   │   │   └── handlers.ts
│   │   ├── db/
│   │   │   ├── schema.sql
│   │   │   └── seed.ts
│   │   └── index.ts
│   └── words/
│       ├── solutions.txt
│       └── valid-guesses.txt
├── package.json
├── tsconfig.json
└── README.md
```
