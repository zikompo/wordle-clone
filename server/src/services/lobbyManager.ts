import { v4 as uuidv4 } from 'uuid';
import {
  Lobby,
  LobbyPlayer,
  LobbyStateResponse,
  PlayerRound,
  PlayerUpdateEvent,
  PlayerScore,
  TimerConfig,
  GuessResult,
  LetterResult,
} from '../types.js';
import { evaluateGuess } from './gameLogic.js';
import { getRandomSolution, isValidGuess } from './wordBank.js';

const lobbies = new Map<string, Lobby>();
const playerToLobby = new Map<string, string>();
const socketToPlayer = new Map<string, string>();

const AMBIGUITY_SAFE_CHARSET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const LOBBY_CODE_LENGTH = 6;
const MAX_LOBBY_PLAYERS = 7;
const MAX_GUESSES = 6;
const LOBBY_TTL_MS = 15 * 60 * 1000;
const DISCONNECT_GRACE_MS = 60 * 1000;

const disconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();

// Map<spectatorPlayerId, targetPlayerId>
const spectators = new Map<string, string>();

function generateLobbyCode(): string {
  let code: string;
  do {
    code = '';
    for (let i = 0; i < LOBBY_CODE_LENGTH; i++) {
      code += AMBIGUITY_SAFE_CHARSET[Math.floor(Math.random() * AMBIGUITY_SAFE_CHARSET.length)];
    }
  } while (lobbies.has(code));
  return code;
}

export function createLobby(
  displayName: string,
  socketId: string
): { lobby: Lobby; playerId: string } {
  const code = generateLobbyCode();
  const playerId = uuidv4();
  const player: LobbyPlayer = { id: playerId, displayName, socketId, connected: true };
  const now = Date.now();

  const lobby: Lobby = {
    id: uuidv4(),
    code,
    hostPlayerId: playerId,
    players: new Map([[playerId, player]]),
    status: 'waiting',
    currentAnswer: null,
    rounds: new Map(),
    roundNumber: 0,
    createdAt: now,
    lastActivityAt: now,
    scores: new Map(),
    timerConfig: { enabled: false, durationMs: 120000 },
    roundStartedAt: null,
    roundTimerId: null,
  };

  lobbies.set(code, lobby);
  playerToLobby.set(playerId, code);
  socketToPlayer.set(socketId, playerId);

  return { lobby, playerId };
}

export function joinLobby(
  code: string,
  displayName: string,
  socketId: string
): { lobby: Lobby; playerId: string; error?: undefined } | { error: string; lobby?: undefined; playerId?: undefined } {
  const lobby = lobbies.get(code.toUpperCase());
  if (!lobby) return { error: 'Lobby not found' };
  if (lobby.status !== 'waiting') return { error: 'Game already in progress' };
  if (lobby.players.size >= MAX_LOBBY_PLAYERS) return { error: 'Lobby is full' };

  const playerId = uuidv4();
  const player: LobbyPlayer = { id: playerId, displayName, socketId, connected: true };

  lobby.players.set(playerId, player);
  lobby.lastActivityAt = Date.now();
  playerToLobby.set(playerId, code);
  socketToPlayer.set(socketId, playerId);

  return { lobby, playerId };
}

export function startRound(
  code: string,
  playerId: string
): { error?: string; answer?: string; roundNumber?: number; timerConfig?: TimerConfig } {
  const lobby = lobbies.get(code);
  if (!lobby) return { error: 'Lobby not found' };
  if (lobby.hostPlayerId !== playerId) return { error: 'Only the host can start rounds' };
  if (lobby.status === 'in_progress') return { error: 'Round already in progress' };
  if (lobby.players.size < 2) return { error: 'Need at least 2 players' };

  const answer = getRandomSolution();
  lobby.currentAnswer = answer;
  lobby.status = 'in_progress';
  lobby.roundNumber++;
  lobby.lastActivityAt = Date.now();
  lobby.roundStartedAt = Date.now();

  clearSpectating(code);
  lobby.rounds.clear();
  const now = Date.now();
  for (const [pid] of lobby.players) {
    const round: PlayerRound = {
      playerId: pid,
      guesses: [],
      colorHistory: [],
      status: 'playing',
      solveTimeMs: null,
      startTime: now,
    };
    lobby.rounds.set(pid, round);
  }

  return { answer, roundNumber: lobby.roundNumber, timerConfig: lobby.timerConfig };
}

export function submitGuess(
  code: string,
  playerId: string,
  guess: string
): {
  error?: string;
  result?: GuessResult;
  playerRound?: PlayerRound;
  roundComplete?: boolean;
  allResults?: PlayerRound[];
  answer?: string;
  scores?: PlayerScore[];
} {
  const lobby = lobbies.get(code);
  if (!lobby) return { error: 'Lobby not found' };
  if (lobby.status !== 'in_progress') return { error: 'No round in progress' };

  const playerRound = lobby.rounds.get(playerId);
  if (!playerRound) return { error: 'Player not in round' };
  if (playerRound.status !== 'playing') return { error: 'Already finished this round' };

  const normalizedGuess = guess.toLowerCase();
  if (normalizedGuess.length !== 5) return { error: 'Guess must be 5 letters' };
  if (!isValidGuess(normalizedGuess)) return { error: 'Not a valid word' };

  const letterResults = evaluateGuess(normalizedGuess, lobby.currentAnswer!);
  const guessResult: GuessResult = { guess: normalizedGuess, result: letterResults };

  playerRound.guesses.push(guessResult);
  playerRound.colorHistory.push(letterResults);
  lobby.lastActivityAt = Date.now();

  if (normalizedGuess === lobby.currentAnswer) {
    playerRound.status = 'won';
    playerRound.solveTimeMs = Date.now() - playerRound.startTime;
  } else if (playerRound.guesses.length >= MAX_GUESSES) {
    playerRound.status = 'lost';
  }

  const roundComplete = checkRoundComplete(lobby);
  let scores: PlayerScore[] | undefined;
  if (roundComplete) {
    lobby.status = 'round_complete';
    updateScores(lobby);
    scores = [...lobby.scores.values()];
    // Cancel timer if active
    if (lobby.roundTimerId) {
      clearTimeout(lobby.roundTimerId);
      lobby.roundTimerId = null;
    }
  }

  return {
    result: guessResult,
    playerRound,
    roundComplete,
    allResults: roundComplete ? [...lobby.rounds.values()] : undefined,
    answer: playerRound.status !== 'playing' ? lobby.currentAnswer! : undefined,
    scores,
  };
}

function checkRoundComplete(lobby: Lobby): boolean {
  for (const [, round] of lobby.rounds) {
    const player = lobby.players.get(round.playerId);
    if (player?.connected && round.status === 'playing') return false;
  }
  return true;
}

function updateScores(lobby: Lobby): void {
  // Reset scores from scratch each time based on all completed round history
  // But since rounds map is cleared each round, we accumulate incrementally
  for (const [, round] of lobby.rounds) {
    const player = lobby.players.get(round.playerId);
    const displayName = player?.displayName ?? 'Unknown';
    let score = lobby.scores.get(round.playerId);
    if (!score) {
      score = {
        playerId: round.playerId,
        displayName,
        wins: 0,
        totalPoints: 0,
        totalGuesses: 0,
        roundsPlayed: 0,
      };
      lobby.scores.set(round.playerId, score);
    }
    score.displayName = displayName;
    score.roundsPlayed++;
    if (round.status === 'won') {
      score.wins++;
      const points = 7 - round.guesses.length;
      score.totalPoints += points;
    }
    // For both won and lost, count guesses used
    score.totalGuesses += round.guesses.length;
  }
}

export function forceEndRound(lobby: Lobby): {
  allResults: PlayerRound[];
  scores: PlayerScore[];
} {
  // Mark all still-playing players as lost
  for (const [, round] of lobby.rounds) {
    if (round.status === 'playing') {
      round.status = 'lost';
    }
  }
  lobby.status = 'round_complete';
  if (lobby.roundTimerId) {
    clearTimeout(lobby.roundTimerId);
    lobby.roundTimerId = null;
  }
  updateScores(lobby);
  return {
    allResults: [...lobby.rounds.values()],
    scores: [...lobby.scores.values()],
  };
}

const VALID_DURATIONS = [60000, 120000, 180000, 300000];

export function updateTimerConfig(
  code: string,
  playerId: string,
  config: TimerConfig
): { error?: string } {
  const lobby = lobbies.get(code);
  if (!lobby) return { error: 'Lobby not found' };
  if (lobby.hostPlayerId !== playerId) return { error: 'Only the host can change timer settings' };
  if (lobby.status === 'in_progress') return { error: 'Cannot change timer during a round' };
  if (config.enabled && !VALID_DURATIONS.includes(config.durationMs)) {
    return { error: 'Invalid timer duration' };
  }
  lobby.timerConfig = { enabled: config.enabled, durationMs: config.durationMs };
  return {};
}

function pickRandomConnectedPlayer(lobbyObj: Lobby, excludeId?: string): LobbyPlayer | undefined {
  const connected = [...lobbyObj.players.values()].filter(
    p => p.connected && p.id !== excludeId
  );
  if (connected.length === 0) return undefined;
  return connected[Math.floor(Math.random() * connected.length)];
}

export function removePlayer(playerId: string): {
  lobby?: Lobby;
  newHostId?: string;
  lobbyDeleted?: boolean;
} {
  const code = playerToLobby.get(playerId);
  if (!code) return {};

  const lobby = lobbies.get(code);
  if (!lobby) return {};

  const player = lobby.players.get(playerId);
  if (player) {
    socketToPlayer.delete(player.socketId);
  }
  lobby.players.delete(playerId);
  playerToLobby.delete(playerId);
  lobby.rounds.delete(playerId);

  // Clear spectating: this player as spectator, and anyone spectating this player
  spectators.delete(playerId);
  for (const [sId, tId] of spectators) {
    if (tId === playerId) spectators.delete(sId);
  }

  if (lobby.players.size === 0) {
    lobbies.delete(code);
    return { lobbyDeleted: true };
  }

  let newHostId: string | undefined;
  if (lobby.hostPlayerId === playerId) {
    const newHost = pickRandomConnectedPlayer(lobby);
    if (newHost) {
      lobby.hostPlayerId = newHost.id;
      newHostId = newHost.id;
    } else {
      // No connected players, pick any remaining
      const fallback = lobby.players.values().next().value as LobbyPlayer;
      lobby.hostPlayerId = fallback.id;
      newHostId = fallback.id;
    }
  }

  // Check if round should end due to player leaving
  if (lobby.status === 'in_progress' && checkRoundComplete(lobby)) {
    lobby.status = 'round_complete';
    updateScores(lobby);
    if (lobby.roundTimerId) {
      clearTimeout(lobby.roundTimerId);
      lobby.roundTimerId = null;
    }
  }

  return { lobby, newHostId };
}

export function handleDisconnect(
  socketId: string,
  onExpiry: (playerId: string) => void
): { playerId?: string; lobbyCode?: string; newHostId?: string } {
  const playerId = socketToPlayer.get(socketId);
  if (!playerId) return {};

  const code = playerToLobby.get(playerId);
  if (!code) return {};

  const lobby = lobbies.get(code);
  if (!lobby) return {};

  const player = lobby.players.get(playerId);
  if (!player) return {};

  player.connected = false;
  socketToPlayer.delete(socketId);

  // If the disconnecting player is the host, immediately transfer to a random connected player
  let newHostId: string | undefined;
  if (lobby.hostPlayerId === playerId) {
    const newHost = pickRandomConnectedPlayer(lobby, playerId);
    if (newHost) {
      lobby.hostPlayerId = newHost.id;
      newHostId = newHost.id;
    }
  }

  // Start grace period
  const timer = setTimeout(() => {
    disconnectTimers.delete(playerId);
    onExpiry(playerId);
  }, DISCONNECT_GRACE_MS);
  disconnectTimers.set(playerId, timer);

  return { playerId, lobbyCode: code, newHostId };
}

export function handleReconnect(
  playerId: string,
  socketId: string
): { lobby?: Lobby; playerRound?: PlayerRound; error?: string } {
  // Clear disconnect timer
  const timer = disconnectTimers.get(playerId);
  if (timer) {
    clearTimeout(timer);
    disconnectTimers.delete(playerId);
  }

  const code = playerToLobby.get(playerId);
  if (!code) return { error: 'No lobby found for player' };

  const lobby = lobbies.get(code);
  if (!lobby) return { error: 'Lobby no longer exists' };

  const player = lobby.players.get(playerId);
  if (!player) return { error: 'Player not in lobby' };

  // Update socket mapping
  socketToPlayer.delete(player.socketId);
  player.socketId = socketId;
  player.connected = true;
  socketToPlayer.set(socketId, playerId);

  // Clear any stale spectating for this player
  spectators.delete(playerId);

  const playerRound = lobby.rounds.get(playerId);
  return { lobby, playerRound };
}

export function getLobbyState(code: string): LobbyStateResponse | null {
  const lobby = lobbies.get(code);
  if (!lobby) return null;

  const players = [...lobby.players.values()].map(p => {
    const round = lobby.rounds.get(p.id);
    return {
      id: p.id,
      displayName: p.displayName,
      connected: p.connected,
      roundStatus: round?.status,
      colorHistory: round?.colorHistory,
      guessCount: round?.guesses.length,
    };
  });

  return {
    code: lobby.code,
    hostPlayerId: lobby.hostPlayerId,
    status: lobby.status,
    roundNumber: lobby.roundNumber,
    players,
    scores: lobby.scores.size > 0 ? [...lobby.scores.values()] : undefined,
    timerConfig: lobby.timerConfig,
    roundStartedAt: lobby.status === 'in_progress' ? lobby.roundStartedAt : undefined,
  };
}

export function updateSocketMapping(playerId: string, newSocketId: string): boolean {
  const code = playerToLobby.get(playerId);
  if (!code) return false;

  const lobby = lobbies.get(code);
  if (!lobby) return false;

  const player = lobby.players.get(playerId);
  if (!player) return false;

  socketToPlayer.delete(player.socketId);
  socketToPlayer.set(newSocketId, playerId);
  player.socketId = newSocketId;
  player.connected = true;

  return true;
}

export function getPlayerLobbyCode(playerId: string): string | undefined {
  return playerToLobby.get(playerId);
}

export function getPlayerIdBySocket(socketId: string): string | undefined {
  return socketToPlayer.get(socketId);
}

export function getLobby(code: string): Lobby | undefined {
  return lobbies.get(code);
}

export function getPlayerUpdateEvents(lobby: Lobby): PlayerUpdateEvent[] {
  return [...lobby.players.values()].map(p => {
    const round = lobby.rounds.get(p.id);
    return {
      playerId: p.id,
      displayName: p.displayName,
      colorHistory: round?.colorHistory ?? [],
      status: round?.status ?? 'playing',
      guessCount: round?.guesses.length ?? 0,
    };
  });
}

export function startSpectating(
  code: string,
  spectatorId: string,
  targetId: string
): { error?: string; guesses?: GuessResult[]; status?: import('../types.js').PlayerRoundStatus; targetDisplayName?: string } {
  const lobby = lobbies.get(code);
  if (!lobby) return { error: 'Lobby not found' };
  if (lobby.status !== 'in_progress') return { error: 'No round in progress' };

  const spectatorRound = lobby.rounds.get(spectatorId);
  if (!spectatorRound || (spectatorRound.status !== 'won' && spectatorRound.status !== 'lost')) {
    return { error: 'You must finish the round before spectating' };
  }

  const targetRound = lobby.rounds.get(targetId);
  if (!targetRound || targetRound.status !== 'playing') {
    return { error: 'That player is not currently playing' };
  }

  const targetPlayer = lobby.players.get(targetId);
  if (!targetPlayer) return { error: 'Player not found' };

  spectators.set(spectatorId, targetId);
  return {
    guesses: targetRound.guesses,
    status: targetRound.status,
    targetDisplayName: targetPlayer.displayName,
  };
}

export function stopSpectating(spectatorId: string): void {
  spectators.delete(spectatorId);
}

export function getSpectatorsByTarget(targetId: string): string[] {
  const result: string[] = [];
  for (const [spectatorId, tId] of spectators) {
    if (tId === targetId) result.push(spectatorId);
  }
  return result;
}

export function clearSpectating(code: string): void {
  const lobby = lobbies.get(code);
  if (!lobby) return;
  for (const [spectatorId] of lobby.players) {
    spectators.delete(spectatorId);
  }
}

export function cleanupStaleLobbies(): number {
  const now = Date.now();
  let cleaned = 0;
  for (const [code, lobby] of lobbies) {
    if (now - lobby.lastActivityAt > LOBBY_TTL_MS) {
      if (lobby.roundTimerId) {
        clearTimeout(lobby.roundTimerId);
        lobby.roundTimerId = null;
      }
      for (const [pid, player] of lobby.players) {
        socketToPlayer.delete(player.socketId);
        playerToLobby.delete(pid);
        const timer = disconnectTimers.get(pid);
        if (timer) {
          clearTimeout(timer);
          disconnectTimers.delete(pid);
        }
      }
      lobbies.delete(code);
      cleaned++;
    }
  }
  return cleaned;
}
