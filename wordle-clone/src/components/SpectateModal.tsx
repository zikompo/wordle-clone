import type { LobbyPlayer } from '../types';

interface SpectateModalProps {
  players: LobbyPlayer[];
  localPlayerId: string;
  onSpectate: (playerId: string) => void;
  onDismiss: () => void;
  onViewBoard?: () => void;
}

export function SpectateModal({ players, localPlayerId, onSpectate, onDismiss, onViewBoard }: SpectateModalProps) {
  const stillPlaying = players.filter(
    p => p.id !== localPlayerId && p.roundStatus === 'playing' && p.connected
  );

  if (stillPlaying.length === 0) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-game-surface border border-border-primary rounded-2xl p-8 w-full max-w-xs text-center animate-fade-in-up shadow-2xl">
        <h2 className="text-xl font-extrabold text-text-primary mb-1">You're done!</h2>
        <p className="text-text-secondary text-sm mb-5">Watch someone else finish?</p>

        <div className="space-y-2 mb-5">
          {stillPlaying.map(player => (
            <button
              key={player.id}
              onClick={() => onSpectate(player.id)}
              className="flex items-center gap-3 w-full bg-game-bg hover:bg-surface-button-hover border border-border-primary rounded-lg px-4 py-3 transition-colors cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-avatar-bg text-avatar-text text-xs font-bold flex items-center justify-center shrink-0">
                {player.displayName[0].toUpperCase()}
              </div>
              <span className="text-text-primary text-sm font-medium truncate">
                {player.displayName}
              </span>
              <span className="ml-auto flex items-center gap-1.5 text-text-muted text-xs">
                {player.guessCount ?? 0}/6
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </span>
            </button>
          ))}
        </div>

        {onViewBoard && (
          <button
            onClick={onViewBoard}
            className="bg-surface-button hover:bg-surface-button-hover text-text-secondary font-bold py-2.5 px-8 rounded-full text-sm transition-all duration-200 cursor-pointer w-full mb-3"
          >
            View My Board
          </button>
        )}

        <button
          onClick={onDismiss}
          className="text-text-muted text-sm hover:text-text-secondary transition-colors cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
