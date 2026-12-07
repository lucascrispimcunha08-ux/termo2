export type GameMode = 'classic' | 'dueto' | 'quarteto';

export type SessionKind = 'daily' | 'free';

export type LetterState = 'correct' | 'present' | 'absent' | 'empty';

export type GameStatus = 'playing' | 'won' | 'lost';

export interface GuessEntry {
  normalized: string;
  display: string;
}

export interface BoardSessionState {
  mode: GameMode;
  kind: SessionKind;
  dayKey: string;
  dayNumber: number;
  targetsDisplay: string[];
  targetsNormalized: string[];
  guesses: GuessEntry[];
  currentInput: string[];
  cursorIndex: number;
  solvedAtRow: (number | null)[];
  status: GameStatus;
}

export interface ModeStats {
  played: number;
  wins: number;
  currentStreak: number;
  maxStreak: number;
  distribution: Record<number, number>;
  lastCompletedDay: string | null;
}

export interface AllStats {
  classic: ModeStats;
  dueto: ModeStats;
  quarteto: ModeStats;
}

export interface AppSettings {
  soundEnabled: boolean;
  highContrast: boolean;
}

export interface ModeMeta {
  label: string;
  shortLabel: string;
  boards: number;
  maxGuesses: number;
}
