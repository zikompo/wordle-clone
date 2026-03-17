import { GuessGrid } from './GuessGrid';
import { Keyboard } from './Keyboard';
import { ResultModal } from './ResultModal';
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
  // In multiplayer, only show the result modal when the entire round is complete (all players done)
  const showModal = multiplayer
    ? !!multiplayer.roundResults && revealingRow === null
    : status !== 'in_progress' && revealingRow === null;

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
        onPlayAgain={onPlayAgain}
        show={showModal}
        multiplayer={multiplayer ? {
          roundResults: multiplayer.roundResults ?? undefined,
          isHost: multiplayer.isHost,
          onNextRound: multiplayer.onNextRound,
          cumulativeScores: multiplayer.cumulativeScores ?? undefined,
        } : undefined}
      />
    </div>
  );
}
