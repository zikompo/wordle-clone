import { Server, Socket } from 'socket.io';
import {
  SubmitGuessPayload,
  JoinRoomPayload,
  ReconnectPayload,
  RequestNewRoundPayload,
  UpdateTimerConfigPayload,
  StartSpectatingPayload,
  StopSpectatingPayload,
  GuessResultEvent,
  PlayerUpdateEvent,
  RoundEndedEvent,
  RoundStartedEvent,
  SpectateStateEvent,
  SpectateGuessEvent,
  SpectateEndedEvent,
} from '../types.js';
import * as lobby from '../services/lobbyManager.js';

function startTimerForLobby(
  io: Server,
  lobbyCode: string,
  durationMs: number
) {
  const lobbyData = lobby.getLobby(lobbyCode);
  if (!lobbyData) return;

  const timerId = setTimeout(() => {
    const ld = lobby.getLobby(lobbyCode);
    if (!ld || ld.status !== 'in_progress') return;

    lobby.clearSpectating(lobbyCode);
    const { allResults, scores } = lobby.forceEndRound(ld);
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

function findSocketByPlayerId(io: Server, playerId: string): Socket | undefined {
  for (const [, s] of io.sockets.sockets) {
    if (lobby.getPlayerIdBySocket(s.id) === playerId) return s;
  }
  return undefined;
}

export function registerSocketHandlers(io: Server) {
  io.on('connection', (socket: Socket) => {
    socket.on('join_room', (payload: JoinRoomPayload) => {
      lobby.updateSocketMapping(payload.playerId, socket.id);
      socket.join(payload.lobbyCode);
    });

    socket.on('submit_guess', (payload: SubmitGuessPayload) => {
      const playerId = lobby.getPlayerIdBySocket(socket.id);
      if (!playerId) {
        socket.emit('error_message', { error: 'Not authenticated' });
        return;
      }

      const result = lobby.submitGuess(payload.lobbyCode, playerId, payload.guess);
      if (result.error) {
        socket.emit('error_message', { error: result.error });
        return;
      }

      // Send full result to the submitting player
      const guessResultEvent: GuessResultEvent = {
        guess: result.result!.guess,
        result: result.result!.result,
        status: result.playerRound!.status,
        answer: result.answer,
        guessCount: result.playerRound!.guesses.length,
      };
      socket.emit('guess_result', guessResultEvent);

      // Broadcast color-only update to other players
      const lobbyData = lobby.getLobby(payload.lobbyCode);
      if (lobbyData) {
        const player = lobbyData.players.get(playerId);
        const playerUpdate: PlayerUpdateEvent = {
          playerId,
          displayName: player?.displayName ?? '',
          colorHistory: result.playerRound!.colorHistory,
          status: result.playerRound!.status,
          guessCount: result.playerRound!.guesses.length,
        };
        socket.to(payload.lobbyCode).emit('player_update', playerUpdate);
      }

      // Notify spectators of this player's guess
      if (lobbyData) {
        const spectatorIds = lobby.getSpectatorsByTarget(playerId);
        for (const spectatorId of spectatorIds) {
          const spectatorSocket = findSocketByPlayerId(io, spectatorId);
          if (spectatorSocket) {
            const spectateGuess: SpectateGuessEvent = {
              targetPlayerId: playerId,
              guess: result.result!.guess,
              result: result.result!.result,
              status: result.playerRound!.status,
              guessCount: result.playerRound!.guesses.length,
            };
            spectatorSocket.emit('spectate_guess', spectateGuess);

            // If guessing player finished, end spectating
            if (result.playerRound!.status !== 'playing') {
              const ended: SpectateEndedEvent = { reason: 'target_finished' };
              spectatorSocket.emit('spectate_ended', ended);
              lobby.stopSpectating(spectatorId);
            }
          }
        }
      }

      // If round is complete, emit round_ended to everyone
      if (result.roundComplete && result.allResults && lobbyData) {
        lobby.clearSpectating(payload.lobbyCode);
        const roundEndedEvent: RoundEndedEvent = {
          answer: lobbyData.currentAnswer!,
          results: result.allResults.map(r => {
            const p = lobbyData.players.get(r.playerId);
            return {
              playerId: r.playerId,
              displayName: p?.displayName ?? '',
              status: r.status,
              guessCount: r.guesses.length,
              solveTimeMs: r.solveTimeMs,
              guesses: r.guesses,
            };
          }),
          scores: result.scores!,
        };
        io.to(payload.lobbyCode).emit('round_ended', roundEndedEvent);
      }
    });

    socket.on('request_new_round', (payload: RequestNewRoundPayload) => {
      const playerId = lobby.getPlayerIdBySocket(socket.id);
      if (!playerId) {
        socket.emit('error_message', { error: 'Not authenticated' });
        return;
      }

      const result = lobby.startRound(payload.lobbyCode, playerId);
      if (result.error) {
        socket.emit('error_message', { error: result.error });
        return;
      }

      const lobbyData = lobby.getLobby(payload.lobbyCode);
      if (lobbyData) {
        const roundStartedEvent: RoundStartedEvent = {
          roundNumber: result.roundNumber!,
          players: lobby.getPlayerUpdateEvents(lobbyData),
        };

        if (result.timerConfig?.enabled) {
          roundStartedEvent.timer = {
            durationMs: result.timerConfig.durationMs,
            startedAt: lobbyData.roundStartedAt!,
            serverTime: Date.now(),
          };
          startTimerForLobby(io, payload.lobbyCode, result.timerConfig.durationMs);
        }

        io.to(payload.lobbyCode).emit('round_started', roundStartedEvent);
      }
    });

    socket.on('update_timer_config', (payload: UpdateTimerConfigPayload) => {
      const playerId = lobby.getPlayerIdBySocket(socket.id);
      if (!playerId) {
        socket.emit('error_message', { error: 'Not authenticated' });
        return;
      }

      const result = lobby.updateTimerConfig(payload.lobbyCode, playerId, payload.timerConfig);
      if (result.error) {
        socket.emit('error_message', { error: result.error });
        return;
      }

      io.to(payload.lobbyCode).emit('timer_config_updated', { timerConfig: payload.timerConfig });
    });

    socket.on('reconnect_to_lobby', (payload: ReconnectPayload) => {
      const result = lobby.handleReconnect(payload.playerId, socket.id);
      if (result.error || !result.lobby) {
        socket.emit('error_message', { error: result.error ?? 'Reconnection failed' });
        return;
      }

      socket.join(result.lobby.code);

      // Send full state snapshot to reconnecting player
      const state = lobby.getLobbyState(result.lobby.code);
      socket.emit('lobby_state', state);

      // If there's an active round, also send their game state
      if (result.playerRound) {
        const reconnectData: {
          guesses: typeof result.playerRound.guesses;
          status: typeof result.playerRound.status;
          answer?: string;
          timer?: { durationMs: number; startedAt: number; serverTime: number };
        } = {
          guesses: result.playerRound.guesses,
          status: result.playerRound.status,
          answer: result.playerRound.status !== 'playing' ? result.lobby.currentAnswer ?? undefined : undefined,
        };

        // Include timer info if active
        if (result.lobby.timerConfig.enabled && result.lobby.status === 'in_progress' && result.lobby.roundStartedAt) {
          reconnectData.timer = {
            durationMs: result.lobby.timerConfig.durationMs,
            startedAt: result.lobby.roundStartedAt,
            serverTime: Date.now(),
          };
        }

        socket.emit('reconnect_state', reconnectData);
      }

      // Notify others
      socket.to(result.lobby.code).emit('player_reconnected', {
        playerId: payload.playerId,
      });
    });

    socket.on('start_spectating', (payload: StartSpectatingPayload) => {
      const playerId = lobby.getPlayerIdBySocket(socket.id);
      if (!playerId) {
        socket.emit('error_message', { error: 'Not authenticated' });
        return;
      }

      const result = lobby.startSpectating(payload.lobbyCode, playerId, payload.targetPlayerId);
      if (result.error) {
        socket.emit('error_message', { error: result.error });
        return;
      }

      const spectateState: SpectateStateEvent = {
        targetPlayerId: payload.targetPlayerId,
        targetDisplayName: result.targetDisplayName!,
        guesses: result.guesses!,
        status: result.status!,
      };
      socket.emit('spectate_state', spectateState);
    });

    socket.on('stop_spectating', (_payload: StopSpectatingPayload) => {
      const playerId = lobby.getPlayerIdBySocket(socket.id);
      if (!playerId) return;

      lobby.stopSpectating(playerId);
      const ended: SpectateEndedEvent = { reason: 'stopped' };
      socket.emit('spectate_ended', ended);
    });

    socket.on('disconnect', () => {
      // Before handling disconnect, notify spectators of this player
      const disconnectingPlayerId = lobby.getPlayerIdBySocket(socket.id);
      if (disconnectingPlayerId) {
        const spectatorIds = lobby.getSpectatorsByTarget(disconnectingPlayerId);
        for (const spectatorId of spectatorIds) {
          const spectatorSocket = findSocketByPlayerId(io, spectatorId);
          if (spectatorSocket) {
            const ended: SpectateEndedEvent = { reason: 'target_disconnected' };
            spectatorSocket.emit('spectate_ended', ended);
          }
          lobby.stopSpectating(spectatorId);
        }
      }

      const { playerId, lobbyCode, newHostId } = lobby.handleDisconnect(socket.id, (expiredPlayerId) => {
        const { lobby: lobbyData, newHostId: removeHostId, lobbyDeleted } = lobby.removePlayer(expiredPlayerId);
        if (!lobbyDeleted && lobbyCode) {
          io.to(lobbyCode).emit('player_left', {
            playerId: expiredPlayerId,
            newHostId: removeHostId,
          });
        }
      });

      if (playerId && lobbyCode) {
        socket.to(lobbyCode).emit('player_disconnected', { playerId, newHostId });
      }
    });
  });
}
