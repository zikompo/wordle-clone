import { Router } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import * as lobbyManager from '../services/lobbyManager.js';
import type { RoundStartedEvent, RoundEndedEvent } from '../types.js';

function startTimerForLobby(
  io: SocketIOServer,
  lobbyCode: string,
  durationMs: number
) {
  const lobbyData = lobbyManager.getLobby(lobbyCode);
  if (!lobbyData) return;

  const timerId = setTimeout(() => {
    const ld = lobbyManager.getLobby(lobbyCode);
    if (!ld || ld.status !== 'in_progress') return;

    const { allResults, scores } = lobbyManager.forceEndRound(ld);
    const roundEndedEvent: RoundEndedEvent = {
      answer: ld.currentAnswer!,
      results: allResults.map(r => {
        const p = ld.players.get(r.playerId);
        return {
          playerId: r.playerId,
          displayName: p?.displayName ?? '',
          status: r.status,
          guessCount: r.guesses.length,
          solveTimeMs: r.solveTimeMs,
          guesses: r.guesses,
        };
      }),
      scores,
    };
    io.to(lobbyCode).emit('round_ended', roundEndedEvent);
  }, durationMs);

  lobbyData.roundTimerId = timerId;
}

export function createLobbyRouter(io: SocketIOServer): Router {
  const router = Router();

  // POST /api/lobby — Create a new lobby
  router.post('/', (req, res) => {
    const { displayName } = req.body;
    if (!displayName || typeof displayName !== 'string' || displayName.trim().length === 0) {
      res.status(400).json({ error: 'Display name is required' });
      return;
    }
    if (displayName.trim().length > 16) {
      res.status(400).json({ error: 'Display name must be 16 characters or fewer' });
      return;
    }

    // Use a placeholder socketId — will be updated when socket connects
    const placeholderSocketId = `pending-${Date.now()}`;
    const { lobby, playerId } = lobbyManager.createLobby(displayName.trim(), placeholderSocketId);

    res.json({ lobbyCode: lobby.code, playerId });
  });

  // GET /api/lobby/:code — Get lobby state
  router.get('/:code', (req, res) => {
    const state = lobbyManager.getLobbyState(req.params.code.toUpperCase());
    if (!state) {
      res.status(404).json({ error: 'Lobby not found' });
      return;
    }
    res.json(state);
  });

  // POST /api/lobby/:code/join — Join a lobby
  router.post('/:code/join', (req, res) => {
    const { displayName } = req.body;
    if (!displayName || typeof displayName !== 'string' || displayName.trim().length === 0) {
      res.status(400).json({ error: 'Display name is required' });
      return;
    }
    if (displayName.trim().length > 16) {
      res.status(400).json({ error: 'Display name must be 16 characters or fewer' });
      return;
    }

    const placeholderSocketId = `pending-${Date.now()}`;
    const result = lobbyManager.joinLobby(req.params.code.toUpperCase(), displayName.trim(), placeholderSocketId);
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }

    const state = lobbyManager.getLobbyState(result.lobby!.code);

    // Notify existing players
    io.to(result.lobby!.code).emit('player_joined', {
      playerId: result.playerId,
      displayName: displayName.trim(),
      connected: true,
    });

    res.json({ playerId: result.playerId, lobby: state });
  });

  // POST /api/lobby/:code/start — Host starts a round
  router.post('/:code/start', (req, res) => {
    const { playerId } = req.body;
    if (!playerId) {
      res.status(400).json({ error: 'Player ID is required' });
      return;
    }

    const code = req.params.code.toUpperCase();
    const result = lobbyManager.startRound(code, playerId);
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }

    const lobby = lobbyManager.getLobby(code);
    if (lobby) {
      const roundStartedEvent: RoundStartedEvent = {
        roundNumber: result.roundNumber!,
        players: lobbyManager.getPlayerUpdateEvents(lobby),
      };

      if (result.timerConfig?.enabled) {
        roundStartedEvent.timer = {
          durationMs: result.timerConfig.durationMs,
          startedAt: lobby.roundStartedAt!,
          serverTime: Date.now(),
        };
        startTimerForLobby(io, code, result.timerConfig.durationMs);
      }

      io.to(code).emit('round_started', roundStartedEvent);
    }

    res.json({ roundNumber: result.roundNumber });
  });

  return router;
}
