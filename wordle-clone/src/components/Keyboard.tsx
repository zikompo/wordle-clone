import { KeyboardKey } from './KeyboardKey';
import { KEYBOARD_ROWS } from '../lib/constants';
import type { LetterState } from '../types';

interface KeyboardProps {
  letterStates: Map<string, LetterState>;
  onKeyPress: (key: string) => void;
}

export function Keyboard({ letterStates, onKeyPress }: KeyboardProps) {
  return (
    <div className="flex flex-col items-center gap-[6px]">
      {KEYBOARD_ROWS.map((row, i) => (
        <div key={i} className="flex gap-[5px] sm:gap-1.5 justify-center">
          {i === 1 && <div className="w-2" />}
          {row.map(key => (
            <KeyboardKey
              key={key}
              label={key}
              state={letterStates.get(key)}
              onClick={() => onKeyPress(key)}
            />
          ))}
          {i === 1 && <div className="w-2" />}
        </div>
      ))}
    </div>
  );
}
