import { Check } from 'lucide-react';
import { BoardSessionState, LetterState } from '../types/game';
import { evaluateGuess, MODE_CONFIG } from '../utils/gameEngine';

interface WordBoardProps {
  session: BoardSessionState;
  revealingRow: number | null;
  shakingRow: boolean;
  justWonBoards: number[];
  highContrast: boolean;
  onSelectCell: (colIndex: number) => void;
}

const STATE_LABELS: Record<LetterState, string> = {
  correct: 'posição correta',
  present: 'posição errada',
  absent: 'não faz parte',
  empty: 'vazio',
};

function getEvaluatedTileStyle(state: LetterState, highContrast: boolean): string {
  if (state === 'correct') {
    return highContrast
      ? 'bg-[#1D4ED8] border-[#1D4ED8] text-[#FAF7F5]'
      : 'bg-[#2B8A7B] border-[#2B8A7B] text-[#FAF7F5]';
  }
  if (state === 'present') {
    return highContrast
      ? 'bg-[#C2410C] border-[#C2410C] text-[#FAF7F5]'
      : 'bg-[#C28F2C] border-[#C28F2C] text-[#FAF7F5]';
  }
  if (state === 'absent') {
    return 'bg-[#1E181A] border-[#1E181A] text-[#9A8E92]';
  }
  return 'bg-transparent border-[#473B3F] text-[#FAF7F5]';
}

export function WordBoard({
  session,
  revealingRow,
  shakingRow,
  justWonBoards,
  highContrast,
  onSelectCell,
}: WordBoardProps) {
  const meta = MODE_CONFIG[session.mode];
  const activeRowIndex = session.guesses.length;

  const gridContainerClass =
    session.mode === 'classic'
      ? 'grid-cols-1'
      : session.mode === 'dueto'
        ? 'grid-cols-2 gap-3 sm:gap-6'
        : 'grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4';

  const tileSizeClass =
    session.mode === 'classic'
      ? 'w-13 h-13 sm:w-14 sm:h-14 text-2xl sm:text-[1.75rem] rounded-lg'
      : session.mode === 'dueto'
        ? 'w-8 h-8 min-[400px]:w-9 min-[400px]:h-9 sm:w-12 sm:h-12 text-base min-[400px]:text-lg sm:text-2xl rounded-md sm:rounded-lg'
        : 'w-7 h-7 min-[400px]:w-8 min-[400px]:h-8 sm:w-9 sm:h-9 xl:w-11 xl:h-11 text-sm min-[400px]:text-base sm:text-lg xl:text-xl rounded-md';

  const rowGapClass =
    session.mode === 'classic'
      ? 'gap-1.5 sm:gap-2'
      : session.mode === 'dueto'
        ? 'gap-1 sm:gap-1.5'
        : 'gap-1';

  return (
    <div className={`grid ${gridContainerClass} items-start justify-center mx-auto`}>
      {session.targetsNormalized.map((targetNorm, boardIdx) => {
        const solvedRow = session.solvedAtRow[boardIdx];
        const isBoardSolved = solvedRow !== null;
        const isBoardJustWon = justWonBoards.includes(boardIdx);

        return (
          <div
            key={`${boardIdx}-${targetNorm}`}
            aria-label={
              meta.boards > 1 ? `Tabuleiro ${boardIdx + 1}` : 'Tabuleiro principal'
            }
            className="flex flex-col items-center"
          >
            {meta.boards > 1 && (
              <div className="mb-1.5 flex items-center gap-1.5 text-xs text-[#B9AEB2] tabular-nums">
                <span>Palavra {boardIdx + 1}</span>
                {isBoardSolved && (
                  <span
                    className={`inline-flex items-center gap-0.5 font-medium ${
                      highContrast ? 'text-[#60A5FA]' : 'text-[#52C4B2]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{solvedRow + 1}</span>
                  </span>
                )}
              </div>
            )}

            <div className={`flex flex-col ${rowGapClass}`}>
              {Array.from({ length: meta.maxGuesses }).map((_, rowIdx) => {
                const isSubmittedRow =
                  rowIdx < session.guesses.length &&
                  (solvedRow === null || rowIdx <= solvedRow);
                const isActiveRow =
                  rowIdx === activeRowIndex &&
                  session.status === 'playing' &&
                  !isBoardSolved;
                const isLockedAfterSolve =
                  isBoardSolved && rowIdx > (solvedRow as number);

                const guessEntry = isSubmittedRow ? session.guesses[rowIdx] : null;
                const rowStates: LetterState[] = guessEntry
                  ? evaluateGuess(guessEntry.normalized, targetNorm)
                  : ['empty', 'empty', 'empty', 'empty', 'empty'];

                const isWinningRow = isBoardSolved && rowIdx === solvedRow;

                return (
                  <div
                    key={rowIdx}
                    className={`flex ${rowGapClass} ${
                      isActiveRow && shakingRow ? 'animate-row-shake' : ''
                    }`}
                  >
                    {Array.from({ length: 5 }).map((__, colIdx) => {
                      if (isSubmittedRow && guessEntry) {
                        const letter = guessEntry.display[colIdx] ?? '';
                        const state = rowStates[colIdx];
                        const flipDelay =
                          revealingRow === rowIdx ? `${colIdx * 70}ms` : undefined;
                        const winDelay =
                          isWinningRow && isBoardJustWon
                            ? `${colIdx * 55 + 220}ms`
                            : undefined;

                        return (
                          <div
                            key={colIdx}
                            aria-label={`${letter}, ${STATE_LABELS[state]}`}
                            style={{
                              animationDelay: winDelay ?? flipDelay,
                            }}
                            className={`font-display relative flex items-center justify-center border-2 font-bold uppercase select-none transition-colors duration-150 ${tileSizeClass} ${getEvaluatedTileStyle(
                              state,
                              highContrast,
                            )} ${revealingRow === rowIdx ? 'animate-tile-flip' : ''} ${
                              isWinningRow && isBoardJustWon ? 'animate-tile-win' : ''
                            }`}
                          >
                            {letter}
                          </div>
                        );
                      }

                      if (isActiveRow) {
                        const letter = session.currentInput[colIdx] ?? '';
                        const isCursor = session.cursorIndex === colIdx;
                        const hasLetter = letter !== '';

                        return (
                          <button
                            key={colIdx}
                            type="button"
                            onClick={() => onSelectCell(colIdx)}
                            aria-label={`Posição ${colIdx + 1}${hasLetter ? `, letra ${letter}` : ', vazia'}`}
                            className={`font-display relative flex items-center justify-center border-2 font-bold uppercase select-none cursor-pointer transition-colors duration-100 focus-visible:outline-none ${tileSizeClass} ${
                              isCursor
                                ? 'border-[#FAF7F5] bg-[#3C3135] text-[#FAF7F5]'
                                : hasLetter
                                  ? 'border-[#807075] bg-[#362C30] text-[#FAF7F5]'
                                  : 'border-[#57494E] bg-[#32292C] text-[#FAF7F5] hover:border-[#7B6B70]'
                            } ${hasLetter ? 'animate-tile-pop' : ''}`}
                          >
                            <span>{letter}</span>
                            {isCursor && (
                              <span
                                aria-hidden="true"
                                className="absolute bottom-1 h-[3px] w-4 sm:w-5 rounded-full bg-[#FAF7F5]"
                              />
                            )}
                          </button>
                        );
                      }

                      return (
                        <div
                          key={colIdx}
                          aria-hidden="true"
                          className={`font-display flex items-center justify-center border-2 select-none ${tileSizeClass} ${
                            isLockedAfterSolve
                              ? 'border-[#332A2D] bg-[#261F22]/60'
                              : 'border-[#44383C] bg-[#2F2629]/70'
                          }`}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
