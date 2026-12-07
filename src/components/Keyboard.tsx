import { Delete } from 'lucide-react';
import { GameMode, LetterState } from '../types/game';
import { KEYBOARD_ROWS } from '../utils/gameEngine';

interface KeyboardProps {
  mode: GameMode;
  keyStates: Record<string, LetterState[]>;
  highContrast: boolean;
  onLetter: (letter: string) => void;
  onBackspace: () => void;
  onEnter: () => void;
}

function getStateColor(state: LetterState, highContrast: boolean): string {
  if (state === 'correct') {
    return highContrast ? '#1D4ED8' : '#2B8A7B';
  }
  if (state === 'present') {
    return highContrast ? '#C2410C' : '#C28F2C';
  }
  if (state === 'absent') {
    return '#1E181A';
  }
  return '#4C4044';
}

export function Keyboard({
  mode,
  keyStates,
  highContrast,
  onLetter,
  onBackspace,
  onEnter,
}: KeyboardProps) {
  const boardCount = mode === 'classic' ? 1 : mode === 'dueto' ? 2 : 4;

  const renderKey = (letter: string) => {
    const states: LetterState[] =
      keyStates[letter] ?? (Array(boardCount).fill('empty') as LetterState[]);

    const allAbsent = states.every((s) => s === 'absent');
    const textColor = allAbsent ? 'text-[#877B7F]' : 'text-[#FAF7F5]';

    if (boardCount === 1) {
      const bg = getStateColor(states[0], highContrast);
      return (
        <button
          key={letter}
          type="button"
          onClick={() => onLetter(letter)}
          style={{ backgroundColor: bg }}
          className={`font-display flex h-12 sm:h-13 flex-1 max-w-[46px] items-center justify-center rounded-md sm:rounded-lg text-base sm:text-lg font-semibold transition-transform duration-100 active:scale-95 hover:brightness-110 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5] ${textColor}`}
        >
          {letter}
        </button>
      );
    }

    if (boardCount === 2) {
      return (
        <button
          key={letter}
          type="button"
          onClick={() => onLetter(letter)}
          className={`font-display relative flex h-12 sm:h-13 flex-1 max-w-[46px] items-center justify-center overflow-hidden rounded-md sm:rounded-lg text-base sm:text-lg font-semibold transition-transform duration-100 active:scale-95 hover:brightness-110 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5] ${textColor}`}
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 grid grid-cols-2"
          >
            <span style={{ backgroundColor: getStateColor(states[0], highContrast) }} />
            <span style={{ backgroundColor: getStateColor(states[1], highContrast) }} />
          </span>
          <span className="relative z-10 drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]">
            {letter}
          </span>
        </button>
      );
    }

    // 4-board Quarteto quadrants
    return (
      <button
        key={letter}
        type="button"
        onClick={() => onLetter(letter)}
        className={`font-display relative flex h-12 sm:h-13 flex-1 max-w-[46px] items-center justify-center overflow-hidden rounded-md sm:rounded-lg text-base sm:text-lg font-semibold transition-transform duration-100 active:scale-95 hover:brightness-110 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5] ${textColor}`}
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 grid grid-cols-2 grid-rows-2"
        >
          <span style={{ backgroundColor: getStateColor(states[0], highContrast) }} />
          <span style={{ backgroundColor: getStateColor(states[1], highContrast) }} />
          <span style={{ backgroundColor: getStateColor(states[2], highContrast) }} />
          <span style={{ backgroundColor: getStateColor(states[3], highContrast) }} />
        </span>
        <span className="relative z-10 drop-shadow-[0_1px_1px_rgba(0,0,0,0.7)]">
          {letter}
        </span>
      </button>
    );
  };

  return (
    <div
      aria-label="Teclado virtual"
      className="mx-auto flex w-full max-w-[540px] flex-col gap-1.5 sm:gap-2 px-2 pb-3 select-none"
    >
      {/* Row 1 */}
      <div className="flex w-full justify-center gap-1 sm:gap-1.5">
        {KEYBOARD_ROWS[0].map((ch) => renderKey(ch))}
      </div>

      {/* Row 2 + Backspace */}
      <div className="flex w-full justify-center gap-1 sm:gap-1.5 pl-2 sm:pl-4">
        {KEYBOARD_ROWS[1].map((ch) => renderKey(ch))}
        <button
          type="button"
          onClick={onBackspace}
          aria-label="Apagar letra"
          className="flex h-12 sm:h-13 flex-[1.45] max-w-[68px] items-center justify-center rounded-md sm:rounded-lg bg-[#4C4044] text-[#FAF7F5] transition-transform duration-100 active:scale-95 hover:bg-[#5C4E53] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5]"
        >
          <Delete className="h-5 w-5" />
        </button>
      </div>

      {/* Row 3 + Enter */}
      <div className="flex w-full justify-center gap-1 sm:gap-1.5 pl-3 sm:pl-6">
        {KEYBOARD_ROWS[2].map((ch) => renderKey(ch))}
        <button
          type="button"
          onClick={onEnter}
          className="font-display flex h-12 sm:h-13 flex-[2.1] max-w-[96px] items-center justify-center rounded-md sm:rounded-lg bg-[#4C4044] px-2 text-xs sm:text-sm font-bold tracking-wide text-[#FAF7F5] transition-transform duration-100 active:scale-95 hover:bg-[#5C4E53] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5]"
        >
          ENTER
        </button>
      </div>
    </div>
  );
}
