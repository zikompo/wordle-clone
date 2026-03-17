import { useState, useCallback, useEffect, useRef } from 'react';
import { WORD_LENGTH } from '../lib/constants';
import * as api from '../lib/api';
import { useSocket } from './useSocket';
import type {
  GuessResult,
  LetterResult,
  LetterState,
  LobbyPlayer,
  LobbyStatus,
  PlayerRoundStatus,
  PlayerScore,
  TimerConfig,
  LobbyState,
} from '../types';

interface LobbyGameState {
  playerId: string | null;
  displayName: string;
  lobbyCode: string | null;
  lobbyStatus: LobbyStatus;
  isHost: boolean;
  players: LobbyPlayer[];
  guesses: GuessResult[];
  currentGuess: string;
  status: PlayerRoundStatus | 'idle';
  answer: string | null;
  roundNumber: number;
  error: string | null;
  isLoading: boolean;
  shaking: boolean;
  revealingRow: number | null;
  roundResults: {
    playerId: string;
    displayName: string;
    status: PlayerRoundStatus;
    guessCount: number;
    solveTimeMs: number | null;
    guesses: GuessResult[];
  }[] | null;
  cumulativeScores: PlayerScore[] | null;
  timerConfig: TimerConfig;
  timerStartedAt: number | null;
  serverTimeDelta: number;
  spectating: {
    targetPlayerId: string;
    targetDisplayName: string;
    guesses: GuessResult[];
    status: PlayerRoundStatus;
  } | null;
  spectateRevealingRow: number | null;
}

const initialLobbyState: LobbyGameState = {
  playerId: null,
  displayName: '',
  lobbyCode: null,
  lobbyStatus: 'waiting',
  isHost: false,
  players: [],
  guesses: [],
  currentGuess: '',
  status: 'idle',
  answer: null,
  roundNumber: 0,
  error: null,
  isLoading: false,
  shaking: false,
  revealingRow: null,
  roundResults: null,
  cumulativeScores: null,
  timerConfig: { enabled: false, durationMs: 120000 },
  timerStartedAt: null,
  serverTimeDelta: 0,
  spectating: null,
  spectateRevealingRow: null,
};

const SESSION_KEY = 'wordle_lobby_session';

function saveSession(playerId: string, lobbyCode: string, displayName: string) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ playerId, lobbyCode, displayName }));
}

function loadSession(): { playerId: string; lobbyCode: string; displayName?: string } | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function useLobby() {
  const [state, setState] = useState<LobbyGameState>(initialLobbyState);
  const stateRef = useRef(state);
  stateRef.current = state;

  const socketEnabled = state.lobbyCode !== null || loadSession() !== null;
  const { socket, isConnected } = useSocket(socketEnabled);

  // Auto-clear error and shake after 2s
  useEffect(() => {
    if (state.error) {
      const timer = setTimeout(() => {
        setState(prev => ({ ...prev, error: null, shaking: false }));
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [state.error]);

  // Clear revealing row after flip animation completes
  useEffect(() => {
    if (state.revealingRow !== null) {
      const timer = setTimeout(() => {
        setState(prev => ({ ...prev, revealingRow: null }));
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [state.revealingRow]);

  // Clear spectate revealing row after flip animation completes
  useEffect(() => {
    if (state.spectateRevealingRow !== null) {
      const timer = setTimeout(() => {
        setState(prev => ({ ...prev, spectateRevealingRow: null }));
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [state.spectateRevealingRow]);

  // Reconnection on mount
  useEffect(() => {
    if (!socket || !isConnected) return;
    const session = loadSession();
    if (session && !stateRef.current.playerId) {
      setState(prev => ({
        ...prev,
        playerId: session.playerId,
        displayName: session.displayName ?? prev.displayName,
      }));
      socket.emit('reconnect_to_lobby', {
        playerId: session.playerId,
        lobbyCode: session.lobbyCode,
      });
    }
  }, [socket, isConnected]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const onGuessResult = (data: {
      guess: string;
      result: LetterResult[];
      status: PlayerRoundStatus;
      answer?: string;
      guessCount: number;
    }) => {
      setState(prev => ({
        ...prev,
        guesses: [...prev.guesses, { guess: data.guess, result: data.result }],
        currentGuess: '',
        status: data.status,
        answer: data.answer ?? prev.answer,
        isLoading: false,
        revealingRow: prev.guesses.length,
      }));
    };

    const onPlayerUpdate = (data: {
      playerId: string;
      displayName: string;
      colorHistory: LetterResult[][];
      status: PlayerRoundStatus;
      guessCount: number;
    }) => {
      setState(prev => ({
        ...prev,
        players: prev.players.map(p =>
          p.id === data.playerId
            ? { ...p, colorHistory: data.colorHistory, roundStatus: data.status, guessCount: data.guessCount }
            : p
        ),
      }));
    };

    const onRoundStarted = (data: {
      roundNumber: number;
      players: {
        playerId: string;
        displayName: string;
        colorHistory: LetterResult[][];
        status: PlayerRoundStatus;
        guessCount: number;
      }[];
      timer?: { durationMs: number; startedAt: number; serverTime: number };
    }) => {
      setState(prev => ({
        ...prev,
        lobbyStatus: 'in_progress',
        roundNumber: data.roundNumber,
        guesses: [],
        currentGuess: '',
        status: 'playing',
        answer: null,
        revealingRow: null,
        roundResults: null,
        spectating: null,
        spectateRevealingRow: null,
        timerStartedAt: data.timer ? data.timer.startedAt : null,
        serverTimeDelta: data.timer ? Date.now() - data.timer.serverTime : 0,
        timerConfig: data.timer
          ? { ...prev.timerConfig, enabled: true, durationMs: data.timer.durationMs }
          : prev.timerConfig,
        players: prev.players.map(p => {
          const pd = data.players.find(dp => dp.playerId === p.id);
          return pd
            ? { ...p, colorHistory: pd.colorHistory, roundStatus: pd.status, guessCount: pd.guessCount }
            : p;
        }),
      }));
    };

    const onRoundEnded = (data: {
      answer: string;
      results: {
        playerId: string;
        displayName: string;
        status: PlayerRoundStatus;
        guessCount: number;
        solveTimeMs: number | null;
        guesses: GuessResult[];
      }[];
      scores?: PlayerScore[];
    }) => {
      setState(prev => ({
        ...prev,
        lobbyStatus: 'round_complete',
        answer: data.answer,
        roundResults: data.results,
        cumulativeScores: data.scores ?? prev.cumulativeScores,
        timerStartedAt: null,
        spectating: null,
        spectateRevealingRow: null,
      }));
    };

    const onPlayerJoined = (data: { playerId: string; displayName: string; connected: boolean }) => {
      setState(prev => {
        if (prev.players.some(p => p.id === data.playerId)) return prev;
        return {
          ...prev,
          players: [...prev.players, { id: data.playerId, displayName: data.displayName, connected: data.connected }],
        };
      });
    };

    const onPlayerLeft = (data: { playerId: string; newHostId?: string }) => {
      setState(prev => ({
        ...prev,
        players: prev.players.filter(p => p.id !== data.playerId),
        isHost: data.newHostId === prev.playerId ? true : prev.isHost,
      }));
    };

    const onPlayerDisconnected = (data: { playerId: string; newHostId?: string }) => {
      setState(prev => ({
        ...prev,
        players: prev.players.map(p =>
          p.id === data.playerId ? { ...p, connected: false } : p
        ),
        isHost: data.newHostId === prev.playerId ? true : prev.isHost,
      }));
    };

    const onPlayerReconnected = (data: { playerId: string }) => {
      setState(prev => ({
        ...prev,
        players: prev.players.map(p =>
          p.id === data.playerId ? { ...p, connected: true } : p
        ),
      }));
    };

    const onLobbyState = (data: LobbyState) => {
      const session = loadSession();
      setState(prev => ({
        ...prev,
        lobbyCode: data.code,
        lobbyStatus: data.status,
        isHost: data.hostPlayerId === (prev.playerId ?? session?.playerId),
        players: data.players,
        roundNumber: data.roundNumber,
        playerId: prev.playerId ?? session?.playerId ?? null,
        cumulativeScores: data.scores ?? prev.cumulativeScores,
        timerConfig: data.timerConfig ?? prev.timerConfig,
      }));
    };

    const onReconnectState = (data: {
      guesses: GuessResult[];
      status: PlayerRoundStatus;
      answer?: string;
      timer?: { durationMs: number; startedAt: number; serverTime: number };
    }) => {
      setState(prev => ({
        ...prev,
        guesses: data.guesses,
        status: data.status,
        answer: data.answer ?? null,
        timerStartedAt: data.timer ? data.timer.startedAt : prev.timerStartedAt,
        serverTimeDelta: data.timer ? Date.now() - data.timer.serverTime : prev.serverTimeDelta,
      }));
    };

    const onTimerConfigUpdated = (data: { timerConfig: TimerConfig }) => {
      setState(prev => ({ ...prev, timerConfig: data.timerConfig }));
    };

    const onSpectateState = (data: {
      targetPlayerId: string;
      targetDisplayName: string;
      guesses: GuessResult[];
      status: PlayerRoundStatus;
    }) => {
      setState(prev => ({
        ...prev,
        spectating: {
          targetPlayerId: data.targetPlayerId,
          targetDisplayName: data.targetDisplayName,
          guesses: data.guesses,
          status: data.status,
        },
      }));
    };

    const onSpectateGuess = (data: {
      targetPlayerId: string;
      guess: string;
      result: LetterResult[];
      status: PlayerRoundStatus;
      guessCount: number;
    }) => {
      setState(prev => {
        if (!prev.spectating || prev.spectating.targetPlayerId !== data.targetPlayerId) return prev;
        return {
          ...prev,
          spectateRevealingRow: prev.spectating.guesses.length,
          spectating: {
            ...prev.spectating,
            guesses: [...prev.spectating.guesses, { guess: data.guess, result: data.result }],
            status: data.status,
          },
        };
      });
    };

    const onSpectateEnded = () => {
      setState(prev => ({ ...prev, spectating: null, spectateRevealingRow: null }));
    };

    const onErrorMessage = (data: { error: string }) => {
      // Clear stale session if reconnect fails (lobby no longer exists)
      const session = loadSession();
      if (session && !stateRef.current.lobbyCode) {
        clearSession();
        setState(prev => ({ ...prev, playerId: null, displayName: '', error: null, isLoading: false }));
        return;
      }
      setState(prev => ({ ...prev, error: data.error, isLoading: false }));
    };

    socket.on('guess_result', onGuessResult);
    socket.on('player_update', onPlayerUpdate);
    socket.on('round_started', onRoundStarted);
    socket.on('round_ended', onRoundEnded);
    socket.on('player_joined', onPlayerJoined);
    socket.on('player_left', onPlayerLeft);
    socket.on('player_disconnected', onPlayerDisconnected);
    socket.on('player_reconnected', onPlayerReconnected);
    socket.on('lobby_state', onLobbyState);
    socket.on('reconnect_state', onReconnectState);
    socket.on('timer_config_updated', onTimerConfigUpdated);
    socket.on('spectate_state', onSpectateState);
    socket.on('spectate_guess', onSpectateGuess);
    socket.on('spectate_ended', onSpectateEnded);
    socket.on('error_message', onErrorMessage);

    return () => {
      socket.off('guess_result', onGuessResult);
      socket.off('player_update', onPlayerUpdate);
      socket.off('round_started', onRoundStarted);
      socket.off('round_ended', onRoundEnded);
      socket.off('player_joined', onPlayerJoined);
      socket.off('player_left', onPlayerLeft);
      socket.off('player_disconnected', onPlayerDisconnected);
      socket.off('player_reconnected', onPlayerReconnected);
      socket.off('lobby_state', onLobbyState);
      socket.off('reconnect_state', onReconnectState);
      socket.off('timer_config_updated', onTimerConfigUpdated);
      socket.off('spectate_state', onSpectateState);
      socket.off('spectate_guess', onSpectateGuess);
      socket.off('spectate_ended', onSpectateEnded);
      socket.off('error_message', onErrorMessage);
    };
  }, [socket]);

  // Join the socket room when socket connects and we have lobby info
  useEffect(() => {
    if (socket && isConnected && state.lobbyCode && state.playerId) {
      socket.emit('join_room', { lobbyCode: state.lobbyCode, playerId: state.playerId });
    }
  }, [socket, isConnected, state.lobbyCode, state.playerId]);

  const createLobby = useCallback(async (displayName: string): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await api.createLobby(displayName);
      saveSession(data.playerId, data.lobbyCode, displayName);
      setState(prev => ({
        ...prev,
        playerId: data.playerId,
        displayName,
        lobbyCode: data.lobbyCode,
        isHost: true,
        lobbyStatus: 'waiting',
        players: [{ id: data.playerId, displayName, connected: true }],
        isLoading: false,
      }));
      return true;
    } catch (err) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to create lobby',
      }));
      return false;
    }
  }, []);

  const joinLobby = useCallback(async (code: string, displayName: string): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await api.joinLobby(code, displayName);
      saveSession(data.playerId, data.lobby.code, displayName);
      setState(prev => ({
        ...prev,
        playerId: data.playerId,
        displayName,
        lobbyCode: data.lobby.code,
        isHost: data.lobby.hostPlayerId === data.playerId,
        lobbyStatus: data.lobby.status,
        players: data.lobby.players,
        roundNumber: data.lobby.roundNumber,
        isLoading: false,
      }));
      return true;
    } catch (err) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to join lobby',
      }));
      return false;
    }
  }, []);

  const startRound = useCallback(async () => {
    const s = stateRef.current;
    if (!s.lobbyCode || !s.playerId || !s.isHost) return;
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      await api.startRound(s.lobbyCode, s.playerId);
      setState(prev => ({ ...prev, isLoading: false }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to start round',
      }));
    }
  }, []);

  const handleKeyPress = useCallback((key: string) => {
    const s = stateRef.current;
    if (s.status !== 'playing' || s.isLoading) return;

    if (key === 'ENTER' || key === 'Enter') {
      // Submit guess via socket
      if (s.currentGuess.length !== WORD_LENGTH) {
        setState(prev => ({ ...prev, error: 'Not enough letters', shaking: true }));
        return;
      }
      if (!socket || !isConnected) {
        setState(prev => ({ ...prev, error: 'Not connected to server', isLoading: false }));
        return;
      }
      setState(prev => ({ ...prev, isLoading: true, error: null }));
      socket.emit('submit_guess', { lobbyCode: s.lobbyCode, guess: s.currentGuess });
    } else if (key === 'BACKSPACE' || key === 'Backspace') {
      setState(prev => {
        if (prev.currentGuess.length === 0) return prev;
        return { ...prev, currentGuess: prev.currentGuess.slice(0, -1) };
      });
    } else if (/^[a-zA-Z]$/.test(key)) {
      setState(prev => {
        if (prev.currentGuess.length >= WORD_LENGTH) return prev;
        return { ...prev, currentGuess: prev.currentGuess + key.toLowerCase() };
      });
    }
  }, [socket, isConnected]);

  const leaveLobby = useCallback(() => {
    clearSession();
    if (socket) {
      socket.disconnect();
    }
    setState(initialLobbyState);
  }, [socket]);

  const updateTimerConfig = useCallback((config: TimerConfig) => {
    const s = stateRef.current;
    if (!socket || !isConnected || !s.lobbyCode) return;
    socket.emit('update_timer_config', { lobbyCode: s.lobbyCode, timerConfig: config });
  }, [socket, isConnected]);

  const startSpectating = useCallback((targetPlayerId: string) => {
    const s = stateRef.current;
    if (!socket || !isConnected || !s.lobbyCode) return;
    socket.emit('start_spectating', { lobbyCode: s.lobbyCode, targetPlayerId });
  }, [socket, isConnected]);

  const stopSpectating = useCallback(() => {
    const s = stateRef.current;
    if (!socket || !isConnected || !s.lobbyCode) return;
    socket.emit('stop_spectating', { lobbyCode: s.lobbyCode });
    setState(prev => ({ ...prev, spectating: null }));
  }, [socket, isConnected]);

  const getLetterStates = useCallback((): Map<string, LetterState> => {
    const map = new Map<string, LetterState>();
    for (const { guess, result } of state.guesses) {
      for (let i = 0; i < guess.length; i++) {
        const letter = guess[i].toUpperCase();
        const current = map.get(letter);
        const newState = result[i];
        if (
          newState === 'correct' ||
          (newState === 'present' && current !== 'correct') ||
          (newState === 'absent' && !current)
        ) {
          map.set(letter, newState);
        }
      }
    }
    return map;
  }, [state.guesses]);

  // Physical keyboard listener
  useEffect(() => {
    if (state.status !== 'playing') return;
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      handleKeyPress(e.key);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleKeyPress, state.status]);

  return {
    ...state,
    isConnected,
    letterStates: getLetterStates(),
    createLobby,
    joinLobby,
    startRound,
    handleKeyPress,
    leaveLobby,
    updateTimerConfig,
    startSpectating,
    stopSpectating,
    showRoundResult: state.lobbyStatus === 'round_complete' && state.revealingRow === null,
  };
}
