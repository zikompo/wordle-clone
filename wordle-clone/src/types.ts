export type LetterResult = 'correct' | 'present' | 'absent';

export interface GuessResult {
  guess: string;
  result: LetterResult[];
}

export type GameStatus = 'in_progress' | 'won' | 'lost';

export type LetterState = 'correct' | 'present' | 'absent' | 'unused';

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

// --- Multiplayer Types ---

export type LobbyStatus = 'waiting' | 'in_progress' | 'round_complete';
export type PlayerRoundStatus = 'playing' | 'won' | 'lost';

export interface LobbyPlayer {
  id: string;
  displayName: string;
  connected: boolean;
  roundStatus?: PlayerRoundStatus;
  colorHistory?: LetterResult[][];
  guessCount?: number;
}

export interface LobbyState {
  code: string;
  hostPlayerId: string;
  status: LobbyStatus;
  roundNumber: number;
  players: LobbyPlayer[];
  scores?: PlayerScore[];
  timerConfig?: TimerConfig;
  roundStartedAt?: number | null;
}
