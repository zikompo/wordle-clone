import { useState } from 'react';
import { MAX_DISPLAY_NAME_LENGTH } from '../lib/constants';
import { ThemeToggle } from './ThemeToggle';

interface NameEntryScreenProps {
  onContinue: (name: string) => void;
  onBack: () => void;
  isLoading: boolean;
  error: string | null;
  lobbyCode?: string;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export function NameEntryScreen({ onContinue, onBack, isLoading, error, lobbyCode, theme, onToggleTheme }: NameEntryScreenProps) {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length > 0) {
      onContinue(name.trim());
    }
  };

  return (
    <div className="h-dvh flex flex-col items-center justify-center bg-game-bg gap-8 px-4 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      <div className="text-center">
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-wide text-text-primary mb-2">
          {lobbyCode ? 'Join Lobby' : 'Create Lobby'}
        </h1>
        <p className="text-text-muted text-lg">Enter your display name</p>
        {lobbyCode && (
          <p className="text-text-secondary text-sm mt-2">
            Joining lobby: <span className="font-mono font-bold text-correct">{lobbyCode}</span>
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-xs flex flex-col gap-4">
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value.slice(0, MAX_DISPLAY_NAME_LENGTH))}
          placeholder="Your name"
          autoFocus
          className="w-full bg-game-surface border-2 border-border-secondary focus:border-correct rounded-lg px-4 py-3 text-text-primary text-lg text-center font-bold outline-none transition-colors placeholder:text-text-faint"
        />
        <p className="text-text-faint text-xs text-center">
          {name.length}/{MAX_DISPLAY_NAME_LENGTH} characters
        </p>

        {error && (
          <p className="text-text-error text-sm text-center">{error}</p>
        )}

        <button
          type="submit"
          disabled={name.trim().length === 0 || isLoading}
          className="bg-correct hover:brightness-110 disabled:opacity-50 text-white font-bold py-3.5 rounded-full text-lg transition-all duration-200 cursor-pointer"
        >
          {isLoading ? 'Connecting...' : 'Continue'}
        </button>
        <button
          type="button"
          onClick={onBack}
          className="text-text-muted hover:text-text-secondary font-medium py-2 transition-colors cursor-pointer"
        >
          Back
        </button>
      </form>
    </div>
  );
}
