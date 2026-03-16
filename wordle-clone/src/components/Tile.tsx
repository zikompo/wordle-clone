import type { LetterResult } from '../types';

interface TileProps {
  letter?: string;
  result?: LetterResult;
  position?: number;
  isRevealing?: boolean;
  isCurrent?: boolean;
}

export function Tile({ letter, result, position = 0, isRevealing, isCurrent }: TileProps) {
  let bgClass: string;
  let borderClass: string;

  if (result) {
    switch (result) {
      case 'correct':
        bgClass = 'bg-correct';
        borderClass = 'border-correct';
        break;
      case 'present':
        bgClass = 'bg-present';
        borderClass = 'border-present';
        break;
      case 'absent':
        bgClass = 'bg-absent';
        borderClass = 'border-absent';
        break;
    }
  } else if (letter) {
    bgClass = '';
    borderClass = 'border-tile-filled';
  } else {
    bgClass = '';
    borderClass = 'border-tile-empty';
  }

  return (
    <div
      className={`
        w-[3.25rem] h-[3.25rem] sm:w-[3.75rem] sm:h-[3.75rem]
        border-2 ${borderClass} ${bgClass}
        flex items-center justify-center
        text-[1.75rem] sm:text-[2rem] font-extrabold uppercase
        select-none ${result ? 'text-white' : 'text-text-primary'}
        ${isRevealing ? 'animate-flip-reveal' : ''}
        ${isCurrent && letter ? 'animate-pop' : ''}
      `}
      style={isRevealing ? { animationDelay: `${position * 200}ms` } : undefined}
    >
      {letter || ''}
    </div>
  );
}
