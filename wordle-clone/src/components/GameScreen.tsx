import { useState, useEffect } from 'react';
import { GuessGrid } from './GuessGrid';
import { Keyboard } from './Keyboard';
import { ResultModal } from './ResultModal';
import { SpectateModal } from './SpectateModal';
import { Header } from './Header';
import { PlayerSidebar } from './PlayerSidebar';
import { CountdownTimer } from './CountdownTimer';
import { useCountdown } from '../hooks/useCountdown';
import type { GuessResult, GameStatus, LetterState, LobbyPlayer, PlayerRoundStatus, PlayerScore } from '../types';

interface SpectatingState {
  targetPlayerId: string;
  targetDisplayName: string;
  guesses: GuessResult[];
  status: PlayerRoundStatus;
}

interface MultiplayerProps {
  players: LobbyPlayer[];
  localPlayerId: string;
  lobbyCode: string;
  roundResults?: {
    playerId: string;
    displayName: string;
    status: PlayerRoundStatus;
    guessCount: number;
    solveTimeMs: number | null;
    guesses: GuessResult[];
  }[] | null;
  isHost: boolean;
  onNextRound?: () => void;
  cumulativeScores?: PlayerScore[] | null;
  timerStartedAt?: number | null;
  timerDurationMs?: number;
  serverTimeDelta?: number;
  spectating?: SpectatingState | null;
  onStartSpectating?: (playerId: string) => void;
  onStopSpectating?: () => void;
  localPlayerFinished?: boolean;
  spectateRevealingRow?: number | null;
}

interface GameScreenProps {
  guesses: GuessResult[];
  currentGuess: string;
  status: GameStatus;
  answer: string | null;
  error: string | null;
  shaking: boolean;
  revealingRow: number | null;
  letterStates: Map<string, LetterState>;
  onKeyPress: (key: string) => void;
  onPlayAgain: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigateHome?: () => void;
  multiplayer?: MultiplayerProps;
}

export function GameScreen({
  guesses,
  currentGuess,
  status,
  answer,
  error,
  shaking,
  revealingRow,
  letterStates,
  onKeyPress,
  onPlayAgain,
  theme,
  onToggleTheme,
  onNavigateHome,
  multiplayer,
}: GameScreenProps) {
  // --- Single player: "View Board" state ---
  const [viewingBoard, setViewingBoard] = useState(false);

  // --- Multiplayer: spectate popup state ---
  const [spectateModalDismissed, setSpectateModalDismissed] = useState(false);

  // Reset spectate dismissed and viewingBoard when a new round starts
  useEffect(() => {
    if (multiplayer && status === 'in_progress') {
      setSpectateModalDismissed(false);
      setViewingBoard(false);
    }
  }, [multiplayer, status]);

  // In multiplayer, only show the result modal when the entire round is complete (all players done)
  const showModal = multiplayer
    ? !!multiplayer.roundResults && revealingRow === null && !viewingBoard
    : status !== 'in_progress' && revealingRow === null && !viewingBoard;

  // Multiplayer spectate popup: local player finished, round still going, not already spectating, not dismissed
  const playersStillPlaying = multiplayer?.players.filter(
    p => p.id !== multiplayer.localPlayerId && p.roundStatus === 'playing' && p.connected
  ) ?? [];
  const showSpectateModal = multiplayer
    && multiplayer.localPlayerFinished
    && revealingRow === null
    && !multiplayer.roundResults
    && !multiplayer.spectating
    && !spectateModalDismissed
    && !viewingBoard
    && playersStillPlaying.length > 0;

  const handlePlayAgain = () => {
    setViewingBoard(false);
    onPlayAgain();
  };

  const remainingMs = useCountdown(
    multiplayer?.timerStartedAt ?? null,
    multiplayer?.timerDurationMs ?? 0,
    multiplayer?.serverTimeDelta ?? 0
  );

  return (
    <div className="h-dvh flex flex-col bg-game-bg overflow-hidden">
      <Header
        lobbyCode={multiplayer?.lobbyCode}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onNavigateHome={onNavigateHome}
      />

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {multiplayer && (
          <PlayerSidebar
            players={multiplayer.players}
            localPlayerId={multiplayer.localPlayerId}
            localPlayerFinished={multiplayer.localPlayerFinished}
            spectatingTargetId={multiplayer.spectating?.targetPlayerId ?? null}
            onSpectate={multiplayer.onStartSpectating}
          />
        )}

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Error toast */}
          {error && (
            <div
              className="fixed top-14 left-1/2 z-40 bg-toast-bg text-toast-text font-bold text-sm px-5 py-3 rounded-md shadow-lg animate-toast"
            >
              {error}
            </div>
          )}

          {/* Spectating banner */}
          {multiplayer?.spectating && (
            <div className="flex items-center justify-center gap-2 bg-present/20 text-present text-sm font-bold py-2 px-4">
              <span>Watching {multiplayer.spectating.targetDisplayName}</span>
              <button
                onClick={multiplayer.onStopSpectating}
                className="ml-2 text-text-secondary hover:text-text-primary text-lg leading-none"
                title="Stop spectating"
              >
                ✕
              </button>
            </div>
          )}

          {/* Countdown timer */}
          {remainingMs !== null && remainingMs > 0 && status === 'in_progress' && (
            <div className="pt-2">
              <CountdownTimer remainingMs={remainingMs} />
            </div>
          )}

          {/* "Play Again" bar when viewing board in single player */}
          {viewingBoard && !multiplayer && (
            <div className="flex justify-center pt-3 pb-1">
              <button
                onClick={handlePlayAgain}
                className="bg-correct hover:brightness-110 text-white font-bold py-2.5 px-8 rounded-full text-sm transition-all duration-200 cursor-pointer"
              >
                Play Again
              </button>
            </div>
          )}

          {/* Multiplayer: "Others still playing" bar when viewing own board mid-round */}
          {viewingBoard && multiplayer && !multiplayer.spectating && !multiplayer.roundResults && playersStillPlaying.length > 0 && (
            <div className="flex items-center justify-center gap-3 bg-present/20 text-present text-sm font-bold py-2.5 px-4">
              <span>Others are still playing</span>
              <button
                onClick={() => {
                  setViewingBoard(false);
                  setSpectateModalDismissed(false);
                }}
                className="bg-present hover:brightness-110 text-white font-bold py-1.5 px-5 rounded-full text-xs transition-all duration-200 cursor-pointer"
              >
                Watch
              </button>
            </div>
          )}

          {/* Multiplayer: "Spectate" bar when viewing board after round ends */}
          {viewingBoard && multiplayer && multiplayer.roundResults && (
            <div className="flex justify-center pt-3 pb-1">
              <button
                onClick={() => setViewingBoard(false)}
                className="bg-correct hover:brightness-110 text-white font-bold py-2.5 px-8 rounded-full text-sm transition-all duration-200 cursor-pointer"
              >
                View Results
              </button>
            </div>
          )}

          {/* Grid area — centered in available space */}
          <div className="flex-1 flex items-center justify-center p-2">
            {multiplayer?.spectating ? (
              <GuessGrid
                guesses={multiplayer.spectating.guesses}
                currentGuess=""
                shaking={false}
                revealingRow={multiplayer.spectateRevealingRow ?? null}
              />
            ) : (
              <GuessGrid
                guesses={guesses}
                currentGuess={currentGuess}
                shaking={shaking}
                revealingRow={revealingRow}
              />
            )}
          </div>

          {/* Keyboard pinned to bottom */}
          <div className="p-2 pb-3">
            <Keyboard letterStates={letterStates} onKeyPress={onKeyPress} />
          </div>
        </div>
      </div>

      <ResultModal
        status={status}
        answer={answer}
        guessCount={guesses.length}
        onPlayAgain={handlePlayAgain}
        show={showModal}
        multiplayer={multiplayer ? {
          roundResults: multiplayer.roundResults ?? undefined,
          isHost: multiplayer.isHost,
          onNextRound: multiplayer.onNextRound,
          cumulativeScores: multiplayer.cumulativeScores ?? undefined,
        } : undefined}
        onViewBoard={() => setViewingBoard(true)}
      />

      {showSpectateModal && multiplayer && (
        <SpectateModal
          players={multiplayer.players}
          localPlayerId={multiplayer.localPlayerId}
          onSpectate={(playerId) => {
            setSpectateModalDismissed(true);
            multiplayer.onStartSpectating?.(playerId);
          }}
          onDismiss={() => setSpectateModalDismissed(true)}
          onViewBoard={() => {
            setSpectateModalDismissed(true);
            setViewingBoard(true);
          }}
        />
      )}
    </div>
  );
}
