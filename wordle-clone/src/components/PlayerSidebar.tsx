import { PlayerCard } from './PlayerCard';
import type { LobbyPlayer } from '../types';

interface PlayerSidebarProps {
  players: LobbyPlayer[];
  localPlayerId: string;
}

export function PlayerSidebar({ players, localPlayerId }: PlayerSidebarProps) {
  // Sort: local player first, then others alphabetically
  const sortedPlayers = [...players].sort((a, b) => {
    if (a.id === localPlayerId) return -1;
    if (b.id === localPlayerId) return 1;
    return a.displayName.localeCompare(b.displayName);
  });

  return (
    <>
      {/* Desktop: vertical left sidebar */}
      <div className="hidden md:flex flex-col w-[140px] shrink-0 border-r border-border-primary bg-game-bg overflow-y-auto p-2 gap-2">
        {sortedPlayers.map(player => (
          <PlayerCard
            key={player.id}
            player={player}
            isLocal={player.id === localPlayerId}
          />
        ))}
      </div>

      {/* Mobile: horizontal scrollable top bar */}
      <div className="md:hidden flex overflow-x-auto flex-nowrap gap-2 p-2 border-b border-border-primary bg-game-bg shrink-0">
        {sortedPlayers.map(player => (
          <div key={player.id} className="shrink-0">
            <PlayerCard
              player={player}
              isLocal={player.id === localPlayerId}
            />
          </div>
        ))}
      </div>
    </>
  );
}
