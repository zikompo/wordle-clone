import { useState } from 'react';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  lobbyCode?: string;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigateHome?: () => void;
}

export function Header({ lobbyCode, theme, onToggleTheme, onNavigateHome }: HeaderProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!lobbyCode) return;
    try {
      await navigator.clipboard.writeText(lobbyCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback - do nothing
    }
  };

  return (
    <header className="border-b border-border-primary">
      <div className="flex items-center justify-center py-3 relative">
        <button
          onClick={onNavigateHome}
          className="cursor-pointer hover:opacity-80 transition-opacity"
        >
          <h1 className="text-[1.45rem] sm:text-[1.65rem] font-extrabold tracking-[0.16em] text-text-primary">
            WORDLE <span className="text-correct">ROYALE</span>
          </h1>
        </button>
        <div className="absolute right-3 flex items-center gap-2">
          {lobbyCode && (
            <button
              onClick={handleCopy}
              className="hidden md:flex items-center gap-1.5 bg-game-surface border border-border-secondary hover:border-text-muted rounded-md px-2.5 py-1 cursor-pointer transition-colors"
              title="Copy lobby code"
            >
              <span className="text-xs font-mono font-bold text-correct tracking-wider">{lobbyCode}</span>
              <svg className="w-3.5 h-3.5 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              {copied && (
                <span className="text-[10px] text-correct font-medium">Copied!</span>
              )}
            </button>
          )}
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
      {lobbyCode && (
        <div className="flex md:hidden justify-center pb-2 -mt-1">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 bg-game-surface border border-border-secondary hover:border-text-muted rounded-md px-2.5 py-1 cursor-pointer transition-colors"
            title="Copy lobby code"
          >
            <span className="text-xs font-mono font-bold text-correct tracking-wider">{lobbyCode}</span>
            <svg className="w-3.5 h-3.5 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            {copied && (
              <span className="text-[10px] text-correct font-medium">Copied!</span>
            )}
          </button>
        </div>
      )}
    </header>
  );
}
