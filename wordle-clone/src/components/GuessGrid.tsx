import { Tile } from './Tile';
import { WORD_LENGTH, MAX_GUESSES } from '../lib/constants';
import type { GuessResult } from '../types';

interface GuessGridProps {
  guesses: GuessResult[];
  currentGuess: string;
  shaking: boolean;
  revealingRow: number | null;
}

export function GuessGrid({ guesses, currentGuess, shaking, revealingRow }: GuessGridProps) {
  const rows = [];

  for (let i = 0; i < MAX_GUESSES; i++) {
    if (i < guesses.length) {
      // Completed row
      const isRevealing = revealingRow === i;
      rows.push(
        <div key={i} className="flex gap-1" style={{ perspective: '600px' }}>
          {guesses[i].guess.split('').map((letter, j) => (
            <Tile
              key={j}
              letter={letter}
              result={guesses[i].result[j]}
              position={j}
              isRevealing={isRevealing}
            />
          ))}
        </div>
      );
    } else if (i === guesses.length) {
      // Current input row
      const letters = currentGuess.split('');
      rows.push(
        <div
          key={i}
          className={`flex gap-1 ${shaking ? 'animate-shake' : ''}`}
        >
          {Array.from({ length: WORD_LENGTH }, (_, j) => (
            <Tile
              key={`${j}-${letters[j] || ''}`}
              letter={letters[j]}
              isCurrent
            />
          ))}
        </div>
      );
    } else {
      // Empty row
      rows.push(
        <div key={i} className="flex gap-1">
          {Array.from({ length: WORD_LENGTH }, (_, j) => (
            <Tile key={j} />
          ))}
        </div>
      );
    }
  }

  return <div className="flex flex-col gap-1">{rows}</div>;
}
