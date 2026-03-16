import type { GuessResult, LetterResult, PlayerRoundStatus } from '../types';
import { MAX_GUESSES, WORD_LENGTH } from '../lib/constants';

interface ComparisonGridProps {
  displayName: string;
  status: PlayerRoundStatus;
  guessCount: number;
  guesses: GuessResult[];
}

const bgMap: Record<LetterResult, string> = {
  correct: 'bg-correct',
  present: 'bg-present',
  absent: 'bg-absent',
};

export function ComparisonGrid({ displayName, status, guessCount, guesses }: ComparisonGridProps) {
  const rows = Array.from({ length: MAX_GUESSES }, (_, i) => guesses[i] ?? null);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="text-center">
        <p className="text-text-primary text-sm font-bold truncate max-w-[140px]">{displayName}</p>
        <p className={`text-xs font-bold ${status === 'won' ? 'text-correct' : 'text-text-error'}`}>
          {status === 'won' ? `${guessCount}/6` : 'X/6'}
        </p>
      </div>
      <div className="flex flex-col gap-0.5">
        {rows.map((row, rowIdx) => (
          <div key={rowIdx} className="flex gap-0.5">
            {Array.from({ length: WORD_LENGTH }, (_, colIdx) => (
              <div
                key={colIdx}
                className={`w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-[2px] text-[10px] sm:text-xs font-bold uppercase ${
                  row
                    ? `${bgMap[row.result[colIdx]]} text-white`
                    : 'bg-mini-empty'
                }`}
              >
                {row ? row.guess[colIdx] : ''}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
