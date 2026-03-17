import { useState, useEffect } from 'react';
import { ComparisonGrid } from './ComparisonGrid';
import type { GameStatus, PlayerRoundStatus, GuessResult, PlayerScore } from '../types';

interface MultiplayerResult {
  roundResults?: {
    playerId: string;
    displayName: string;
    status: PlayerRoundStatus;
    guessCount: number;
    solveTimeMs: number | null;
    guesses: GuessResult[];
  }[];
  isHost: boolean;
  onNextRound?: () => void;
  cumulativeScores?: PlayerScore[];
}

interface ResultModalProps {
  status: GameStatus;
  answer: string | null;
  guessCount: number;
  onPlayAgain: () => void;
  show: boolean;
  multiplayer?: MultiplayerResult;
  onViewBoard?: () => void;
}

type Tab = 'round' | 'session' | 'compare';

function getWinTitle(guessCount: number): string {
  switch (guessCount) {
    case 1: return 'Lucky';
    case 2: return 'Genius';
    case 3: return 'Impressive';
    case 4: return 'Good';
    case 5: return 'Okay';
    case 6: return 'Phew';
    default: return 'Impressive';
  }
}

export function ResultModal({ status, answer, guessCount, onPlayAgain, show, multiplayer, onViewBoard }: ResultModalProps) {
  const [tab, setTab] = useState<Tab>('round');

  // Reset tab when modal opens
  useEffect(() => {
    if (show) setTab('round');
  }, [show]);

  if (!show) return null;

  // Sort multiplayer results: won first (by guess count, then solve time), then lost
  const sortedResults = multiplayer?.roundResults
    ? [...multiplayer.roundResults].sort((a, b) => {
        if (a.status === 'won' && b.status !== 'won') return -1;
        if (a.status !== 'won' && b.status === 'won') return 1;
        if (a.status === 'won' && b.status === 'won') {
          if (a.guessCount !== b.guessCount) return a.guessCount - b.guessCount;
          return (a.solveTimeMs ?? Infinity) - (b.solveTimeMs ?? Infinity);
        }
        return a.guessCount - b.guessCount;
      })
    : null;

  const hasGuesses = sortedResults?.some(r => r.guesses && r.guesses.length > 0);
  const showTabs = sortedResults && hasGuesses;

  // Sort cumulative scores: wins desc → points desc → guesses asc
  const sortedScores = multiplayer?.cumulativeScores
    ? [...multiplayer.cumulativeScores].sort((a, b) => {
        if (a.wins !== b.wins) return b.wins - a.wins;
        if (a.totalPoints !== b.totalPoints) return b.totalPoints - a.totalPoints;
        return a.totalGuesses - b.totalGuesses;
      })
    : null;

  const showSessionTab = sortedScores && sortedScores.some(s => s.roundsPlayed > 0);

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className={`bg-game-surface border border-border-primary rounded-2xl p-10 w-full text-center animate-fade-in-up shadow-2xl ${
        tab === 'compare' && showTabs ? 'max-w-2xl' : 'max-w-sm'
      }`}>
        {status === 'won' ? (
          <>
            <h2 className="text-3xl font-extrabold text-text-primary mb-2">{getWinTitle(guessCount)}</h2>
            <p className="text-text-secondary text-lg mb-4">
              Solved in{' '}
              <span className="text-correct font-bold">{guessCount}</span>{' '}
              {guessCount === 1 ? 'guess' : 'guesses'}
            </p>
          </>
        ) : (
          <>
            <h2 className="text-3xl font-extrabold text-text-primary mb-3">Game Over</h2>
            <p className="text-text-muted text-sm uppercase tracking-wider mb-1">The word was</p>
            <p className="text-3xl font-extrabold uppercase text-present mb-4 tracking-[0.15em]">
              {answer}
            </p>
          </>
        )}

        {/* Tabs */}
        {showTabs && (
          <div className="flex justify-center gap-1 mb-4">
            <button
              onClick={() => setTab('round')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                tab === 'round'
                  ? 'bg-correct text-white'
                  : 'bg-surface-button text-text-secondary hover:bg-surface-button-hover'
              }`}
            >
              Round
            </button>
            {showSessionTab && (
              <button
                onClick={() => setTab('session')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  tab === 'session'
                    ? 'bg-correct text-white'
                    : 'bg-surface-button text-text-secondary hover:bg-surface-button-hover'
                }`}
              >
                Session
              </button>
            )}
            <button
              onClick={() => setTab('compare')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                tab === 'compare'
                  ? 'bg-correct text-white'
                  : 'bg-surface-button text-text-secondary hover:bg-surface-button-hover'
              }`}
            >
              Compare
            </button>
          </div>
        )}

        {/* Round Leaderboard */}
        {tab === 'round' && sortedResults && sortedResults.length > 0 && (
          <div className="mb-6 text-left">
            <h3 className="text-xs text-text-muted uppercase tracking-wider mb-2 text-center">Round Results</h3>
            <div className="space-y-1.5">
              {sortedResults.map((result, i) => (
                <div
                  key={result.playerId}
                  className="flex items-center gap-2 bg-game-bg rounded-lg px-3 py-2"
                >
                  <span className={`text-sm font-bold w-5 ${i === 0 ? 'text-present' : 'text-text-faint'}`}>
                    {i + 1}
                  </span>
                  <span className="text-text-primary text-sm font-medium flex-1 truncate">
                    {result.displayName}
                  </span>
                  {result.status === 'won' ? (
                    <span className="text-correct text-xs font-bold">
                      {result.guessCount}/6
                      {result.solveTimeMs != null && (
                        <span className="text-text-muted ml-1">
                          {(result.solveTimeMs / 1000).toFixed(1)}s
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-text-error text-xs font-bold">X/6</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Session Leaderboard */}
        {tab === 'session' && sortedScores && (
          <div className="mb-6 text-left">
            <h3 className="text-xs text-text-muted uppercase tracking-wider mb-2 text-center">Session Standings</h3>
            <div className="space-y-1.5">
              {sortedScores.map((score, i) => (
                <div
                  key={score.playerId}
                  className="flex items-center gap-2 bg-game-bg rounded-lg px-3 py-2"
                >
                  <span className={`text-sm font-bold w-5 ${i === 0 ? 'text-present' : 'text-text-faint'}`}>
                    {i + 1}
                  </span>
                  <span className="text-text-primary text-sm font-medium flex-1 truncate">
                    {score.displayName}
                  </span>
                  <span className="text-correct text-xs font-bold">
                    {score.wins}W
                  </span>
                  <span className="text-present text-xs font-bold">
                    {score.totalPoints}pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Compare Grids */}
        {tab === 'compare' && sortedResults && (
          <div className="mb-6">
            <div className="flex flex-wrap justify-center gap-4">
              {sortedResults.map(result => (
                <ComparisonGrid
                  key={result.playerId}
                  displayName={result.displayName}
                  status={result.status}
                  guessCount={result.guessCount}
                  guesses={result.guesses}
                />
              ))}
            </div>
          </div>
        )}

        {multiplayer ? (
          <div className="flex flex-col gap-2">
            {multiplayer.isHost && multiplayer.onNextRound ? (
              <button
                onClick={multiplayer.onNextRound}
                className="bg-correct hover:brightness-110 text-white font-bold py-3.5 px-10 rounded-full text-base transition-all duration-200 cursor-pointer w-full"
              >
                Next Round
              </button>
            ) : (
              <p className="text-text-muted text-sm">Waiting for host to start next round...</p>
            )}
            {onViewBoard && (
              <button
                onClick={onViewBoard}
                className="bg-surface-button hover:bg-surface-button-hover text-text-secondary font-bold py-3 px-10 rounded-full text-sm transition-all duration-200 cursor-pointer w-full"
              >
                View Board
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <button
              onClick={onPlayAgain}
              className="bg-correct hover:brightness-110 text-white font-bold py-3.5 px-10 rounded-full text-base transition-all duration-200 cursor-pointer w-full"
            >
              Play Again
            </button>
            {onViewBoard && (
              <button
                onClick={onViewBoard}
                className="bg-surface-button hover:bg-surface-button-hover text-text-secondary font-bold py-3 px-10 rounded-full text-sm transition-all duration-200 cursor-pointer w-full"
              >
                View Board
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
