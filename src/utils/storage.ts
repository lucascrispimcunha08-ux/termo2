import {
  AllStats,
  AppSettings,
  BoardSessionState,
  GameMode,
  ModeStats,
  SessionKind,
} from '../types/game';
import { createNewSession, getLocalDateKey, MODE_CONFIG } from './gameEngine';

const DAILY_PREFIX = 'termo_daily_v1_';
const FREE_PREFIX = 'termo_free_v1_';
const STATS_KEY = 'termo_stats_v1';
const SETTINGS_KEY = 'termo_settings_v1';

function createEmptyModeStats(maxGuesses: number): ModeStats {
  const distribution: Record<number, number> = {};
  for (let i = 1; i <= maxGuesses; i++) {
    distribution[i] = 0;
  }
  return {
    played: 0,
    wins: 0,
    currentStreak: 0,
    maxStreak: 0,
    distribution,
    lastCompletedDay: null,
  };
}

export function createInitialAllStats(): AllStats {
  return {
    classic: createEmptyModeStats(MODE_CONFIG.classic.maxGuesses),
    dueto: createEmptyModeStats(MODE_CONFIG.dueto.maxGuesses),
    quarteto: createEmptyModeStats(MODE_CONFIG.quarteto.maxGuesses),
  };
}

export function loadAllStats(): AllStats {
  const fallback = createInitialAllStats();
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AllStats>;
    (['classic', 'dueto', 'quarteto'] as GameMode[]).forEach((mode) => {
      if (parsed[mode]) {
        fallback[mode] = {
          ...fallback[mode],
          ...parsed[mode],
          distribution: {
            ...fallback[mode].distribution,
            ...(parsed[mode]?.distribution ?? {}),
          },
        };
      }
    });
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveAllStats(stats: AllStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function recordDailyCompletion(
  stats: AllStats,
  mode: GameMode,
  dayKey: string,
  won: boolean,
  guessCount: number,
): AllStats {
  const current = stats[mode];
  if (current.lastCompletedDay === dayKey) {
    return stats;
  }

  const prevDay = getPreviousDateKey(dayKey);
  const isConsecutive = current.lastCompletedDay === prevDay;

  const nextCurrentStreak = won ? (isConsecutive ? current.currentStreak + 1 : 1) : 0;
  const nextMaxStreak = Math.max(current.maxStreak, nextCurrentStreak);
  const nextDistribution = { ...current.distribution };
  if (won) {
    nextDistribution[guessCount] = (nextDistribution[guessCount] ?? 0) + 1;
  }

  const updated: AllStats = {
    ...stats,
    [mode]: {
      played: current.played + 1,
      wins: won ? current.wins + 1 : current.wins,
      currentStreak: nextCurrentStreak,
      maxStreak: nextMaxStreak,
      distribution: nextDistribution,
      lastCompletedDay: dayKey,
    },
  };
  saveAllStats(updated);
  return updated;
}

export function loadSession(
  mode: GameMode,
  kind: SessionKind,
  todayKey: string = getLocalDateKey(),
): BoardSessionState {
  const key = kind === 'daily' ? `${DAILY_PREFIX}${mode}` : `${FREE_PREFIX}${mode}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as BoardSessionState;
      if (kind === 'daily') {
        if (parsed.dayKey === todayKey && parsed.mode === mode) {
          return parsed;
        }
      } else if (parsed.mode === mode && Array.isArray(parsed.targetsNormalized)) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  const fresh = createNewSession(mode, kind, todayKey);
  saveSession(fresh);
  return fresh;
}

export function saveSession(session: BoardSessionState): void {
  const key =
    session.kind === 'daily'
      ? `${DAILY_PREFIX}${session.mode}`
      : `${FREE_PREFIX}${session.mode}`;
  try {
    localStorage.setItem(key, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return { soundEnabled: true, highContrast: false };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      soundEnabled: parsed.soundEnabled ?? true,
      highContrast: parsed.highContrast ?? false,
    };
  } catch {
    return { soundEnabled: true, highContrast: false };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}
