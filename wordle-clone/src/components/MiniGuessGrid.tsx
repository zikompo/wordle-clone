import type { LetterResult } from '../types';
import { MAX_GUESSES, WORD_LENGTH } from '../lib/constants';

interface MiniGuessGridProps {
  colorHistory: LetterResult[][];
}

const colorMap: Record<LetterResult, string> = {
  correct: 'bg-correct',
  present: 'bg-present',
  absent: 'bg-absent',
};

export function MiniGuessGrid({ colorHistory }: MiniGuessGridProps) {
  const rows = Array.from({ length: MAX_GUESSES }, (_, i) => colorHistory[i] ?? null);

  return (
    <div className="flex flex-col gap-0.5">
      {rows.map((row, rowIdx) => (
        <div key={rowIdx} className="flex gap-0.5">
          {Array.from({ length: WORD_LENGTH }, (_, colIdx) => (
            <div
              key={colIdx}
              className={`w-3 h-3 rounded-[1px] ${
                row ? colorMap[row[colIdx]] : 'bg-mini-empty'
              }`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
