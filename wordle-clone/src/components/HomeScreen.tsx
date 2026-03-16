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
  { letter: 'W', result: 'correct' },
  { letter: 'O', result: 'absent' },
  { letter: 'R', result: 'present' },
  { letter: 'D', result: 'absent' },
  { letter: 'S', result: 'correct' },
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
    <div className="h-dvh flex flex-col items-center justify-center bg-game-bg gap-10 px-4 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      {/* Decorative tile preview */}
      <div className="flex gap-1.5" style={{ perspective: '600px' }}>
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
                flex items-center justify-center
                text-xl sm:text-2xl font-extrabold uppercase text-white
                border-2 ${bgClass}
                animate-flip-reveal
              `}
              style={{ animationDelay: `${i * 150}ms` }}
            >
              {tile.letter}
            </div>
          );
        })}
      </div>

      <div className="text-center">
        <h1 className="text-5xl sm:text-6xl font-extrabold tracking-[0.2em] text-text-primary mb-3">
          WORDLE
        </h1>
        <p className="text-text-muted text-lg">Guess the word in 6 tries</p>
      </div>

      <div className="flex flex-col gap-3 w-full max-w-xs">
        <button
          onClick={onPlay}
          disabled={isLoading}
          className="bg-correct hover:brightness-110 disabled:opacity-50 text-white font-bold py-4 rounded-full text-lg transition-all duration-200 cursor-pointer shadow-lg shadow-correct/20"
        >
          {isLoading ? 'Starting...' : 'Solo Play'}
        </button>

        {onCreateLobby && (
          <button
            onClick={onCreateLobby}
            className="bg-surface-button hover:bg-surface-button-hover text-text-primary font-bold py-3.5 rounded-full text-base transition-all duration-200 cursor-pointer"
          >
            Create Lobby
          </button>
        )}

        {onJoinLobby && !showJoinInput && (
          <button
            onClick={() => setShowJoinInput(true)}
            className="bg-transparent border-2 border-border-secondary hover:border-text-muted text-text-secondary font-bold py-3 rounded-full text-base transition-all duration-200 cursor-pointer"
          >
            Join Lobby
          </button>
        )}

        {showJoinInput && (
          <form onSubmit={handleJoinSubmit} className="flex gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={e => setJoinCode(e.target.value.toUpperCase().slice(0, LOBBY_CODE_LENGTH))}
              placeholder="LOBBY CODE"
              autoFocus
              className="flex-1 bg-game-surface border-2 border-border-secondary focus:border-present rounded-lg px-3 py-3 text-text-primary text-center font-mono font-bold tracking-widest outline-none transition-colors placeholder:text-text-faint text-sm"
            />
            <button
              type="submit"
              disabled={joinCode.trim().length !== LOBBY_CODE_LENGTH}
              className="bg-present hover:brightness-110 disabled:opacity-50 text-white font-bold px-5 py-3 rounded-lg transition-all cursor-pointer"
            >
              Join
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
