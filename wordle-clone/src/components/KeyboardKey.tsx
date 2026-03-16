import type { LetterState } from '../types';

interface KeyboardKeyProps {
  label: string;
  state?: LetterState;
  onClick: () => void;
}

export function KeyboardKey({ label, state, onClick }: KeyboardKeyProps) {
  const isWide = label === 'ENTER' || label === 'BACKSPACE';

  let colorClass: string;
  switch (state) {
    case 'correct':
      colorClass = 'bg-correct border-correct text-white';
      break;
    case 'present':
      colorClass = 'bg-present border-present text-white';
      break;
    case 'absent':
      colorClass = 'bg-absent border-absent text-white';
      break;
    default:
      colorClass = 'bg-key-bg border-key-bg text-key-text';
  }

  return (
    <button
      onClick={onClick}
      className={`
        ${colorClass}
        ${isWide ? 'px-3 sm:px-4 text-[0.65rem] sm:text-xs' : 'w-[2.05rem] sm:w-10 text-[0.82rem] sm:text-sm'}
        h-[3.25rem] sm:h-14 rounded-[4px]
        font-bold uppercase
        flex items-center justify-center
        border select-none cursor-pointer
        active:scale-95 active:brightness-90
        transition-all duration-100
      `}
    >
      {label === 'BACKSPACE' ? (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 sm:w-6 sm:h-6">
          <path d="M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.9.89 1.59.89h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H7.07L2.4 12l4.66-7H22v14zm-11.59-2L14 13.41 17.59 17 19 15.59 15.41 12 19 8.41 17.59 7 14 10.59 10.41 7 9 8.41 12.59 12 9 15.59z" />
        </svg>
      ) : label}
    </button>
  );
}
