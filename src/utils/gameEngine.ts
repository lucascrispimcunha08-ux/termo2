import { getDisplayWord, isValidGuess, normalizeWord, TARGET_WORDS } from '../data/words';
import {
  BoardSessionState,
  GameMode,
  GuessEntry,
  LetterState,
  ModeMeta,
  SessionKind,
} from '../types/game';

export const MODE_CONFIG: Record<GameMode, ModeMeta> = {
  classic: {
    label: 'Termo',
    shortLabel: 'Clássico',
    boards: 1,
    maxGuesses: 6,
  },
  dueto: {
    label: 'Dueto',
    shortLabel: 'Dueto',
    boards: 2,
    maxGuesses: 7,
  },
  quarteto: {
    label: 'Quarteto',
    shortLabel: 'Quarteto',
    boards: 4,
    maxGuesses: 9,
  },
};

export const KEYBOARD_ROWS: string[][] = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDailyNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const targetUtc = Date.UTC(y, m - 1, d);
  const epochUtc = Date.UTC(2022, 0, 2);
  const diffDays = Math.floor((targetUtc - epochUtc) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays + 1);
}

function hashString(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyTargets(
  dateKey: string,
  mode: GameMode,
): { normalized: string; display: string }[] {
  const count = MODE_CONFIG[mode].boards;
  const rng = mulberry32(hashString(`${dateKey}::${mode}::termo-ptbr-v1`));
  const selected: { normalized: string; display: string }[] = [];
  const used = new Set<string>();

  while (selected.length < count) {
    const idx = Math.floor(rng() * TARGET_WORDS.length);
    const candidate = TARGET_WORDS[idx];
    if (!used.has(candidate.normalized)) {
      used.add(candidate.normalized);
      selected.push(candidate);
    }
  }
  return selected;
}

export function getRandomTargets(
  mode: GameMode,
  excludeNormalized: string[] = [],
): { normalized: string; display: string }[] {
  const count = MODE_CONFIG[mode].boards;
  const selected: { normalized: string; display: string }[] = [];
  const used = new Set<string>(excludeNormalized);

  let guard = 0;
  while (selected.length < count && guard < 500) {
    guard++;
    const idx = Math.floor(Math.random() * TARGET_WORDS.length);
    const candidate = TARGET_WORDS[idx];
    if (!used.has(candidate.normalized)) {
      used.add(candidate.normalized);
      selected.push(candidate);
    }
  }

  while (selected.length < count) {
    const idx = Math.floor(Math.random() * TARGET_WORDS.length);
    selected.push(TARGET_WORDS[idx]);
  }

  return selected;
}

export function createNewSession(
  mode: GameMode,
  kind: SessionKind,
  dateKey: string = getLocalDateKey(),
  excludeNormalized: string[] = [],
): BoardSessionState {
  const targets =
    kind === 'daily'
      ? getDailyTargets(dateKey, mode)
      : getRandomTargets(mode, excludeNormalized);

  return {
    mode,
    kind,
    dayKey: dateKey,
    dayNumber: getDailyNumber(dateKey),
    targetsDisplay: targets.map((t) => t.display),
    targetsNormalized: targets.map((t) => t.normalized),
    guesses: [],
    currentInput: ['', '', '', '', ''],
    cursorIndex: 0,
    solvedAtRow: targets.map(() => null),
    status: 'playing',
  };
}

/**
 * Two-pass Wordle/Termo letter evaluation:
 * 1) Mark exact position matches ('correct') and decrement remaining letter counts.
 * 2) Mark misplaced matches ('present') up to remaining letter counts, else 'absent'.
 */
export function evaluateGuess(guessNormalized: string, targetNormalized: string): LetterState[] {
  const result: LetterState[] = ['absent', 'absent', 'absent', 'absent', 'absent'];
  const remainingCounts: Record<string, number> = {};

  for (let i = 0; i < 5; i++) {
    const tChar = targetNormalized[i];
    if (guessNormalized[i] === tChar) {
      result[i] = 'correct';
    } else {
      remainingCounts[tChar] = (remainingCounts[tChar] ?? 0) + 1;
    }
  }

  for (let i = 0; i < 5; i++) {
    if (result[i] === 'correct') continue;
    const gChar = guessNormalized[i];
    if ((remainingCounts[gChar] ?? 0) > 0) {
      result[i] = 'present';
      remainingCounts[gChar] -= 1;
    }
  }

  return result;
}

const STATE_PRIORITY: Record<LetterState, number> = {
  empty: 0,
  absent: 1,
  present: 2,
  correct: 3,
};

export function getKeyboardStates(
  guesses: GuessEntry[],
  targetsNormalized: string[],
  solvedAtRow: (number | null)[],
): Record<string, LetterState[]> {
  const map: Record<string, LetterState[]> = {};
  const boardCount = targetsNormalized.length;

  for (let b = 0; b < boardCount; b++) {
    const solvedRow = solvedAtRow[b];
    const limit = solvedRow !== null ? solvedRow + 1 : guesses.length;

    for (let r = 0; r < limit; r++) {
      const guess = guesses[r]?.normalized;
      if (!guess) continue;
      const evalRow = evaluateGuess(guess, targetsNormalized[b]);

      for (let c = 0; c < 5; c++) {
        const ch = guess[c];
        if (!map[ch]) {
          map[ch] = Array(boardCount).fill('empty') as LetterState[];
        }
        const prev = map[ch][b];
        const next = evalRow[c];
        if (STATE_PRIORITY[next] > STATE_PRIORITY[prev]) {
          map[ch][b] = next;
        }
      }
    }
  }

  return map;
}

export function validateAndResolveGuess(rawLetters: string[]): {
  ok: boolean;
  error?: string;
  entry?: GuessEntry;
} {
  if (rawLetters.some((ch) => !ch || ch.trim() === '')) {
    return { ok: false, error: 'Só palavras com 5 letras' };
  }
  const normalized = normalizeWord(rawLetters.join(''));
  if (normalized.length !== 5) {
    return { ok: false, error: 'Só palavras com 5 letras' };
  }
  if (!isValidGuess(normalized)) {
    return { ok: false, error: 'Essa palavra não é aceita' };
  }
  return {
    ok: true,
    entry: {
      normalized,
      display: getDisplayWord(normalized),
    },
  };
}

export function getMillisecondsUntilMidnight(): number {
  const now = new Date();
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  return Math.max(0, midnight.getTime() - now.getTime());
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function generateShareText(
  session: BoardSessionState,
  highContrast: boolean,
): string {
  const meta = MODE_CONFIG[session.mode];
  const correctEmoji = highContrast ? '🟦' : '🟩';
  const presentEmoji = highContrast ? '🟧' : '🟨';
  const absentEmoji = '⬛';

  const toEmojiRow = (states: LetterState[]) =>
    states
      .map((s) =>
        s === 'correct' ? correctEmoji : s === 'present' ? presentEmoji : absentEmoji,
      )
      .join('');

  const scoreLabel =
    session.status === 'won'
      ? `${session.guesses.length}/${meta.maxGuesses}`
      : `X/${meta.maxGuesses}`;

  const headerTag =
    session.kind === 'daily'
      ? `joguei ${meta.label} #${session.dayNumber}`
      : `joguei ${meta.label} (Treino Livre)`;

  if (session.mode === 'classic') {
    const rows = session.guesses.map((g) =>
      toEmojiRow(evaluateGuess(g.normalized, session.targetsNormalized[0])),
    );
    return `${headerTag} ${scoreLabel}\n\n${rows.join('\n')}`;
  }

  // Dueto or Quarteto: show solved badge numbers + side-by-side rows
  const rows = session.guesses.map((g, rowIdx) => {
    const parts = session.targetsNormalized.map((target, boardIdx) => {
      const solvedRow = session.solvedAtRow[boardIdx];
      if (solvedRow !== null && rowIdx > solvedRow) {
        return '⬛⬛⬛⬛⬛';
      }
      return toEmojiRow(evaluateGuess(g.normalized, target));
    });
    if (session.mode === 'quarteto') {
      return `${parts[0]} ${parts[1]}\n${parts[2]} ${parts[3]}`;
    }
    return parts.join(' ');
  });

  if (session.mode === 'quarteto') {
    return `${headerTag} ${scoreLabel}\n\n${rows.join('\n\n')}`;
  }

  return `${headerTag} ${scoreLabel}\n\n${rows.join('\n')}`;
}
