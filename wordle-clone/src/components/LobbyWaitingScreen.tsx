import { useState } from 'react';
import type { LobbyPlayer, TimerConfig } from '../types';
import { ThemeToggle } from './ThemeToggle';

const DURATION_OPTIONS = [
  { label: '1m', value: 60000 },
  { label: '2m', value: 120000 },
  { label: '3m', value: 180000 },
  { label: '5m', value: 300000 },
];

interface LobbyWaitingScreenProps {
  lobbyCode: string;
  players: LobbyPlayer[];
  isHost: boolean;
  onStartGame: () => void;
  onLeave: () => void;
  isLoading: boolean;
  error: string | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigateHome: () => void;
  timerConfig: TimerConfig;
  onUpdateTimerConfig: (config: TimerConfig) => void;
}

export function LobbyWaitingScreen({
  lobbyCode,
  players,
  isHost,
  onStartGame,
  onLeave,
  isLoading,
  error,
  theme,
  onToggleTheme,
  onNavigateHome,
  timerConfig,
  onUpdateTimerConfig,
}: LobbyWaitingScreenProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(lobbyCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback - do nothing
    }
  };

  const formatDuration = (ms: number) => {
    const mins = ms / 60000;
    return `${mins} min`;
  };

  return (
    <div className="h-dvh flex flex-col items-center justify-center bg-game-bg gap-8 px-4 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      <button
        onClick={onNavigateHome}
        className="absolute top-4 left-1/2 -translate-x-1/2 cursor-pointer hover:opacity-80 transition-opacity"
      >
        <h1 className="text-lg font-extrabold tracking-[0.16em] text-text-primary">
          WORDLE <span className="text-correct">ROYALE</span>
        </h1>
      </button>

      <div className="text-center">
        <p className="text-text-muted text-sm uppercase tracking-wider mb-2">Lobby Code</p>
        <button
          onClick={handleCopy}
          className="text-5xl sm:text-6xl font-mono font-extrabold tracking-[0.3em] text-correct hover:brightness-110 transition-all cursor-pointer"
          title="Click to copy"
        >
          {lobbyCode}
        </button>
        <p className="text-text-faint text-sm mt-2">
          {copied ? 'Copied!' : 'Click to copy'}
        </p>
      </div>

      <div className="w-full max-w-sm">
        <h2 className="text-text-muted text-sm uppercase tracking-wider mb-3 text-center">
          Players ({players.length})
        </h2>
        <div className="space-y-2">
          {players.map((player, index) => (
            <div
              key={player.id}
              className={`flex items-center gap-3 bg-game-surface border border-border-primary rounded-lg px-4 py-3 ${
                !player.connected ? 'opacity-50' : ''
              }`}
            >
              <div className={`w-2.5 h-2.5 rounded-full ${player.connected ? 'bg-correct' : 'bg-text-faint'}`} />
              <span className="text-text-primary font-medium flex-1">{player.displayName}</span>
              {index === 0 && (
                <span className="text-xs text-present font-bold uppercase">Host</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Timer config */}
      <div className="w-full max-w-sm">
        {isHost ? (
          <div className="bg-game-surface border border-border-primary rounded-lg px-4 py-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-text-primary text-sm font-medium">Timed Mode</span>
              <button
                onClick={() => onUpdateTimerConfig({ ...timerConfig, enabled: !timerConfig.enabled })}
                className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${
                  timerConfig.enabled ? 'bg-correct' : 'bg-border-secondary'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    timerConfig.enabled ? 'translate-x-5' : ''
                  }`}
                />
              </button>
            </div>
            {timerConfig.enabled && (
              <div className="flex gap-2 mt-2">
                {DURATION_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => onUpdateTimerConfig({ ...timerConfig, durationMs: opt.value })}
                    className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      timerConfig.durationMs === opt.value
                        ? 'bg-correct text-white'
                        : 'bg-surface-button text-text-secondary hover:bg-surface-button-hover'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center text-text-muted text-sm">
            {timerConfig.enabled ? `Timed: ${formatDuration(timerConfig.durationMs)}` : 'Untimed'}
          </div>
        )}
      </div>

      {error && (
        <p className="text-text-error text-sm text-center">{error}</p>
      )}

      <div className="flex flex-col gap-3 w-full max-w-sm">
        {isHost ? (
          <button
            onClick={onStartGame}
            disabled={players.length < 2 || isLoading}
            className="bg-correct hover:brightness-110 disabled:opacity-50 text-white font-bold py-3.5 rounded-full text-lg transition-all duration-200 cursor-pointer"
          >
            {isLoading ? 'Starting...' : players.length < 2 ? 'Waiting for players...' : 'Start Game'}
          </button>
        ) : (
          <div className="text-center text-text-secondary py-3.5 text-lg">
            Waiting for host to start...
          </div>
        )}
        <button
          onClick={onLeave}
          className="text-text-muted hover:text-text-secondary font-medium py-2 transition-colors cursor-pointer"
        >
          Leave Lobby
        </button>
      </div>
    </div>
  );
}
