import { useState } from 'react';
import type { LetterResult } from '../types';
import { LOBBY_CODE_LENGTH } from '../lib/constants';
import { ThemeToggle } from './ThemeToggle';

interface HomeScreenProps {
  onPlay: () => void;
  isLoading: boolean;
  onCreateLobby?: () => void;
  onJoinLobby?: (code: string) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const decorativeTiles: { letter: string; result: LetterResult }[] = [
  { letter: 'R', result: 'correct' },
  { letter: 'O', result: 'present' },
  { letter: 'Y', result: 'absent' },
  { letter: 'A', result: 'correct' },
  { letter: 'L', result: 'correct' },
];

const featureHighlights = [
  {
    title: 'Live Opponent Grids',
    desc: 'See greens & yellows land with zero letter spoilers',
    dotClass: 'bg-correct',
  },
  {
    title: 'Timed Rounds',
    desc: 'Optional 1–5 min server-synced countdowns',
    dotClass: 'bg-present',
  },
  {
    title: 'Live Spectating',
    desc: 'Finish early and watch friends solve tile by tile',
    dotClass: 'bg-correct',
  },
  {
    title: 'Session Standings',
    desc: 'Track wins, points, and side-by-side grids',
    dotClass: 'bg-present',
  },
];

export function HomeScreen({ onPlay, isLoading, onCreateLobby, onJoinLobby, theme, onToggleTheme }: HomeScreenProps) {
  const [showJoinInput, setShowJoinInput] = useState(false);
  const [joinCode, setJoinCode] = useState('');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCode.trim().length === LOBBY_CODE_LENGTH && onJoinLobby) {
      onJoinLobby(joinCode.trim().toUpperCase());
    }
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-between bg-game-bg px-4 py-6 relative overflow-x-hidden">
      {/* Subtle top-right theme toggle */}
      <div className="w-full max-w-3xl flex items-center justify-between">
        <div className="inline-flex items-center gap-2 rounded-full border border-border-primary bg-game-surface/80 px-3 py-1 text-xs font-semibold text-text-secondary">
          <span className="w-2 h-2 rounded-full bg-correct animate-pulse-dot" />
          <span>Up to 7 players · Real-time lobbies</span>
        </div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      {/* Center hero */}
      <main className="w-full max-w-2xl flex flex-col items-center text-center gap-7 my-auto py-8">
        {/* Decorative 5-letter Wordle tile preview */}
        <div className="flex gap-2" style={{ perspective: '600px' }}>
          {decorativeTiles.map((tile, i) => {
            let bgClass: string;
            switch (tile.result) {
              case 'correct':
                bgClass = 'bg-correct border-correct';
                break;
              case 'present':
                bgClass = 'bg-present border-present';
                break;
              case 'absent':
                bgClass = 'bg-absent border-absent';
                break;
            }
            return (
              <div
                key={i}
                className={`
                  w-12 h-12 sm:w-14 sm:h-14
                  flex items-center justify-center rounded-md
                  text-xl sm:text-2xl font-extrabold uppercase text-white
                  border-2 ${bgClass}
                  shadow-md animate-flip-reveal
                `}
                style={{ animationDelay: `${i * 130}ms` }}
              >
                {tile.letter}
              </div>
            );
          })}
        </div>

        {/* Title + personalized copy */}
        <div className="space-y-3 max-w-lg">
          <h1 className="text-4xl sm:text-6xl font-black tracking-[0.14em] text-text-primary leading-none">
            WORDLE <span className="text-correct">ROYALE</span>
          </h1>
          <p className="text-text-secondary text-base sm:text-lg leading-relaxed">
            Race friends through the same 5-letter puzzle in real time. Share a lobby code, watch opponent boards light up live, and settle who solves it fastest.
          </p>
        </div>

        {/* Action controls */}
        <div className="flex flex-col gap-3 w-full max-w-sm">
          {onCreateLobby && (
            <button
              onClick={onCreateLobby}
              className="bg-correct hover:brightness-110 text-white font-bold py-3.5 rounded-full text-base sm:text-lg transition-all duration-200 cursor-pointer shadow-lg shadow-correct/20"
            >
              Create Lobby
            </button>
          )}

          {showJoinInput ? (
            <form onSubmit={handleJoinSubmit} className="flex gap-2 animate-slide-down">
              <input
                type="text"
                value={joinCode}
                onChange={e => setJoinCode(e.target.value.toUpperCase().slice(0, LOBBY_CODE_LENGTH))}
                placeholder="LOBBY CODE"
                autoFocus
                className="flex-1 bg-game-surface border-2 border-border-secondary focus:border-present rounded-full px-4 py-3 text-text-primary text-center font-mono font-bold tracking-widest outline-none transition-colors placeholder:text-text-faint text-sm"
              />
              <button
                type="submit"
                disabled={joinCode.trim().length !== LOBBY_CODE_LENGTH}
                className="bg-present hover:brightness-110 disabled:opacity-50 text-white font-bold px-6 py-3 rounded-full transition-all cursor-pointer"
              >
                Join
              </button>
            </form>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {onJoinLobby && (
                <button
                  onClick={() => setShowJoinInput(true)}
                  className="bg-surface-button hover:bg-surface-button-hover text-text-primary font-bold py-3 rounded-full text-sm sm:text-base transition-all duration-200 cursor-pointer"
                >
                  Join Lobby
                </button>
              )}
              <button
                onClick={onPlay}
                disabled={isLoading}
                className="bg-transparent border-2 border-border-secondary hover:border-text-muted disabled:opacity-50 text-text-secondary hover:text-text-primary font-bold py-3 rounded-full text-sm sm:text-base transition-all duration-200 cursor-pointer"
              >
                {isLoading ? 'Starting...' : 'Solo Play'}
              </button>
            </div>
          )}

          {showJoinInput && (
            <div className="flex items-center justify-center gap-4 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setShowJoinInput(false);
                  setJoinCode('');
                }}
                className="text-xs font-medium text-text-muted hover:text-text-secondary transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <span className="text-border-secondary">·</span>
              <button
                type="button"
                onClick={onPlay}
                disabled={isLoading}
                className="text-xs font-medium text-text-muted hover:text-text-secondary transition-colors cursor-pointer"
              >
                {isLoading ? 'Starting...' : 'Play Solo instead'}
              </button>
            </div>
          )}
        </div>

        {/* Compact feature strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full pt-2 text-left">
          {featureHighlights.map(item => (
            <div
              key={item.title}
              className="rounded-xl border border-border-primary bg-game-surface/75 px-3.5 py-3 transition-colors"
            >
              <div className="flex items-center gap-2 mb-1">
                <span className={`w-2 h-2 rounded-xs shrink-0 ${item.dotClass}`} />
                <h2 className="text-xs font-bold text-text-primary tracking-tight">
                  {item.title}
                </h2>
              </div>
              <p className="text-[11px] leading-snug text-text-muted">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </main>

      {/* Personal maker footer */}
      <footer className="text-xs text-text-muted flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
        <span>
          Built by{' '}
          <a
            href="https://zikorachinedu.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-text-secondary hover:text-text-primary underline underline-offset-4 decoration-border-secondary hover:decoration-text-secondary transition-colors font-medium"
          >
            Zikora Chinedu
          </a>
        </span>
        <span className="text-text-faint">·</span>
        <span>5 letters, 6 tries, unlimited rounds</span>
      </footer>
    </div>
  );
}
