import { MiniGuessGrid } from './MiniGuessGrid';
import type { LobbyPlayer } from '../types';

interface PlayerCardProps {
  player: LobbyPlayer;
  isLocal: boolean;
  canSpectate?: boolean;
  isBeingSpectated?: boolean;
  onSpectate?: () => void;
}

export function PlayerCard({ player, isLocal, canSpectate, isBeingSpectated, onSpectate }: PlayerCardProps) {
  const statusLabel =
    player.roundStatus === 'won'
      ? 'Solved'
      : player.roundStatus === 'lost'
      ? 'Failed'
      : player.roundStatus === 'playing'
      ? `${player.guessCount ?? 0}/6`
      : null;

  const statusColor =
    player.roundStatus === 'won'
      ? 'text-correct'
      : player.roundStatus === 'lost'
      ? 'text-text-error'
      : 'text-text-secondary';

  return (
    <div
      onClick={canSpectate ? onSpectate : undefined}
      className={`flex items-start gap-2 bg-game-surface border rounded-lg p-2 transition-opacity ${
        isBeingSpectated ? 'border-present ring-1 ring-present' : isLocal ? 'border-correct/40' : 'border-border-primary'
      } ${!player.connected ? 'opacity-40' : ''} ${canSpectate ? 'cursor-pointer hover:bg-game-surface/80' : ''}`}
    >
      {/* Avatar */}
      <div className="flex flex-col items-center shrink-0 gap-0.5">
        <div
          className={`w-7 h-7 rounded-full text-[11px] font-bold flex items-center justify-center ${
            isLocal
              ? 'bg-correct/20 text-correct ring-2 ring-correct'
              : 'bg-avatar-bg text-avatar-text'
          }`}
        >
          {player.displayName[0].toUpperCase()}
        </div>
        <span className="text-[9px] text-text-muted truncate max-w-[40px] text-center leading-tight">
          {player.displayName}
          {isLocal && <span className="text-text-faint"> (you)</span>}
        </span>
        {statusLabel && (
          <span className={`text-[8px] font-bold uppercase ${statusColor} leading-tight`}>
            {statusLabel}
          </span>
        )}
        {player.roundStatus === 'playing' && player.connected && (
          <div className="w-1.5 h-1.5 rounded-full bg-correct animate-pulse-dot" />
        )}
        {canSpectate && (
          <span className="text-[9px] text-present" title="Click to spectate">👁</span>
        )}
      </div>

      {/* Mini-grid */}
      {player.colorHistory && player.colorHistory.length > 0 && (
        <MiniGuessGrid colorHistory={player.colorHistory} />
      )}
    </div>
  );
}
