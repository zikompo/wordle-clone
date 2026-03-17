export type LetterResult = 'correct' | 'present' | 'absent';

export interface GuessResult {
  guess: string;
  result: LetterResult[];
}

export interface GameSession {
  id: string;
  answer: string;
  guesses: GuessResult[];
  status: 'in_progress' | 'won' | 'lost';
  maxGuesses: number;
}

export interface CreateGameResponse {
  gameId: string;
}

export interface GameStateResponse {
  id: string;
  guesses: GuessResult[];
  status: 'in_progress' | 'won' | 'lost';
  answer?: string; // Only revealed when game is over
  maxGuesses: number;
}

export interface SubmitGuessResponse {
  guess: string;
  result: LetterResult[];
  status: 'in_progress' | 'won' | 'lost';
  answer?: string; // Only revealed when game is over
}

// --- Scoring ---

export interface PlayerScore {
  playerId: string;
  displayName: string;
  wins: number;
  totalPoints: number;
  totalGuesses: number;
  roundsPlayed: number;
}

// --- Timer ---

export interface TimerConfig {
  enabled: boolean;
  durationMs: number;
}

// --- Multiplayer Lobby Types ---

export type LobbyStatus = 'waiting' | 'in_progress' | 'round_complete';
export type PlayerRoundStatus = 'playing' | 'won' | 'lost';

export interface LobbyPlayer {
  id: string;
  displayName: string;
  socketId: string;
  connected: boolean;
}

export interface PlayerRound {
  playerId: string;
  guesses: GuessResult[];
  colorHistory: LetterResult[][];
  status: PlayerRoundStatus;
  solveTimeMs: number | null;
  startTime: number;
}

export interface Lobby {
  id: string;
  code: string;
  hostPlayerId: string;
  players: Map<string, LobbyPlayer>;
  status: LobbyStatus;
  currentAnswer: string | null;
  rounds: Map<string, PlayerRound>;
  roundNumber: number;
  createdAt: number;
  lastActivityAt: number;
  scores: Map<string, PlayerScore>;
  timerConfig: TimerConfig;
  roundStartedAt: number | null;
  roundTimerId: ReturnType<typeof setTimeout> | null;
}

// WebSocket event payloads
export interface SubmitGuessPayload {
  lobbyCode: string;
  guess: string;
}

export interface JoinRoomPayload {
  lobbyCode: string;
  playerId: string;
}

export interface ReconnectPayload {
  playerId: string;
  lobbyCode: string;
}

export interface RequestNewRoundPayload {
  lobbyCode: string;
}

// WebSocket event emissions
export interface GuessResultEvent {
  guess: string;
  result: LetterResult[];
  status: PlayerRoundStatus;
  answer?: string;
  guessCount: number;
}

export interface PlayerUpdateEvent {
  playerId: string;
  displayName: string;
  colorHistory: LetterResult[][];
  status: PlayerRoundStatus;
  guessCount: number;
}

export interface RoundStartedEvent {
  roundNumber: number;
  players: PlayerUpdateEvent[];
  timer?: { durationMs: number; startedAt: number; serverTime: number };
}

export interface RoundEndedEvent {
  answer: string;
  results: {
    playerId: string;
    displayName: string;
    status: PlayerRoundStatus;
    guessCount: number;
    solveTimeMs: number | null;
    guesses: GuessResult[];
  }[];
  scores: PlayerScore[];
}

export interface PlayerJoinedEvent {
  playerId: string;
  displayName: string;
  connected: boolean;
}

export interface PlayerLeftEvent {
  playerId: string;
  newHostId?: string;
}

// REST response types
export interface CreateLobbyResponse {
  lobbyCode: string;
  playerId: string;
}

export interface JoinLobbyResponse {
  playerId: string;
  lobby: LobbyStateResponse;
}

export interface LobbyStateResponse {
  code: string;
  hostPlayerId: string;
  status: LobbyStatus;
  roundNumber: number;
  players: {
    id: string;
    displayName: string;
    connected: boolean;
    roundStatus?: PlayerRoundStatus;
    colorHistory?: LetterResult[][];
    guessCount?: number;
  }[];
  scores?: PlayerScore[];
  timerConfig?: TimerConfig;
  roundStartedAt?: number | null;
}

export interface UpdateTimerConfigPayload {
  lobbyCode: string;
  timerConfig: TimerConfig;
}

// --- Spectating ---

export interface StartSpectatingPayload {
  lobbyCode: string;
  targetPlayerId: string;
}

export interface StopSpectatingPayload {
  lobbyCode: string;
}

export interface SpectateStateEvent {
  targetPlayerId: string;
  targetDisplayName: string;
  guesses: GuessResult[];
  status: PlayerRoundStatus;
}

export interface SpectateGuessEvent {
  targetPlayerId: string;
  guess: string;
  result: LetterResult[];
  status: PlayerRoundStatus;
  guessCount: number;
}

export interface SpectateEndedEvent {
  reason: 'target_finished' | 'target_disconnected' | 'round_ended' | 'stopped';
}
