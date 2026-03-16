import type { LetterResult, GameStatus, LobbyState } from '../types';

const API_URL = import.meta.env.VITE_API_URL || '';

interface CreateGameResponse {
  gameId: string;
}

interface GameStateResponse {
  id: string;
  guesses: { guess: string; result: LetterResult[] }[];
  status: GameStatus;
  answer?: string;
  maxGuesses: number;
}

interface SubmitGuessResponse {
  guess: string;
  result: LetterResult[];
  status: GameStatus;
  answer?: string;
}

export async function createGame(): Promise<CreateGameResponse> {
  const res = await fetch(`${API_URL}/api/game`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to create game');
  return res.json();
}

export async function getGameState(gameId: string): Promise<GameStateResponse> {
  const res = await fetch(`${API_URL}/api/game/${gameId}`);
  if (!res.ok) throw new Error('Failed to get game state');
  return res.json();
}

export async function submitGuess(
  gameId: string,
  guess: string
): Promise<SubmitGuessResponse> {
  const res = await fetch(`${API_URL}/api/game/${gameId}/guess`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ guess }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to submit guess');
  return data;
}

// --- Lobby API ---

interface CreateLobbyResponse {
  lobbyCode: string;
  playerId: string;
}

interface JoinLobbyResponse {
  playerId: string;
  lobby: LobbyState;
}

export async function createLobby(displayName: string): Promise<CreateLobbyResponse> {
  const res = await fetch(`${API_URL}/api/lobby`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ displayName }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create lobby');
  return data;
}

export async function joinLobby(code: string, displayName: string): Promise<JoinLobbyResponse> {
  const res = await fetch(`${API_URL}/api/lobby/${code}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ displayName }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to join lobby');
  return data;
}

export async function getLobbyState(code: string): Promise<LobbyState> {
  const res = await fetch(`${API_URL}/api/lobby/${code}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to get lobby state');
  return data;
}

export async function startRound(code: string, playerId: string): Promise<{ roundNumber: number }> {
  const res = await fetch(`${API_URL}/api/lobby/${code}/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to start round');
  return data;
}
