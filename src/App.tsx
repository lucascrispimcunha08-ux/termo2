import { BarChart3, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header';
import { HelpModal } from './components/HelpModal';
import { Keyboard } from './components/Keyboard';
import { StatsModal } from './components/StatsModal';
import { WordBoard } from './components/WordBoard';
import { normalizeWord } from './data/words';
import {
  AllStats,
  AppSettings,
  BoardSessionState,
  GameMode,
  SessionKind,
} from './types/game';
import {
  createNewSession,
  getKeyboardStates,
  getLocalDateKey,
  MODE_CONFIG,
  validateAndResolveGuess,
} from './utils/gameEngine';
import {
  playBackspaceSound,
  playErrorSound,
  playKeySound,
  playLoseSound,
  playSubmitSound,
  playWinSound,
} from './utils/sound';
import {
  loadAllStats,
  loadSession,
  loadSettings,
  recordDailyCompletion,
  saveSession,
  saveSettings,
} from './utils/storage';

const WIN_PRAISES = [
  'Fenomenal!',
  'Extraordinário!',
  'Excelente!',
  'Muito bem!',
  'Mandou bem!',
  'Na medida!',
  'Ufa, por pouco!',
];

export default function App() {
  const [mode, setMode] = useState<GameMode>('classic');
  const [kind, setKind] = useState<SessionKind>('daily');
  const [session, setSession] = useState<BoardSessionState>(() =>
    loadSession('classic', 'daily', getLocalDateKey()),
  );
  const [stats, setStats] = useState<AllStats>(() => loadAllStats());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  const [helpOpen, setHelpOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [shakingRow, setShakingRow] = useState(false);
  const [revealingRow, setRevealingRow] = useState<number | null>(null);
  const [justWonBoards, setJustWonBoards] = useState<number[]>([]);

  const toastTimerRef = useRef<number | null>(null);
  const endModalTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, durationMs: number = 2200) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  const clearPendingEndModal = useCallback(() => {
    if (endModalTimerRef.current) {
      window.clearTimeout(endModalTimerRef.current);
      endModalTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (endModalTimerRef.current) window.clearTimeout(endModalTimerRef.current);
    };
  }, []);

  const switchContext = useCallback(
    (nextMode: GameMode, nextKind: SessionKind) => {
      clearPendingEndModal();
      setRevealingRow(null);
      setJustWonBoards([]);
      setShakingRow(false);
      setToast(null);
      setMode(nextMode);
      setKind(nextKind);
      const loaded = loadSession(nextMode, nextKind, getLocalDateKey());
      setSession(loaded);
    },
    [clearPendingEndModal],
  );

  const handleSelectMode = useCallback(
    (nextMode: GameMode) => {
      if (nextMode === mode) return;
      switchContext(nextMode, kind);
    },
    [mode, kind, switchContext],
  );

  const handleSelectKind = useCallback(
    (nextKind: SessionKind) => {
      if (nextKind === kind) return;
      switchContext(mode, nextKind);
    },
    [mode, kind, switchContext],
  );

  const handleNewFreeGame = useCallback(() => {
    clearPendingEndModal();
    setRevealingRow(null);
    setJustWonBoards([]);
    setShakingRow(false);
    setToast(null);
    const fresh = createNewSession(
      mode,
      'free',
      getLocalDateKey(),
      session.targetsNormalized,
    );
    saveSession(fresh);
    setKind('free');
    setSession(fresh);
  }, [clearPendingEndModal, mode, session.targetsNormalized]);

  const handleToggleSound = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleToggleHighContrast = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, highContrast: !prev.highContrast };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleSelectCell = useCallback(
    (colIndex: number) => {
      if (session.status !== 'playing') return;
      setSession((prev) => ({
        ...prev,
        cursorIndex: colIndex,
      }));
    },
    [session.status],
  );

  const handleLetter = useCallback(
    (rawLetter: string) => {
      if (session.status !== 'playing' || helpOpen || statsOpen) return;
      const letter = normalizeWord(rawLetter);
      if (!/^[A-Z]$/.test(letter)) return;

      playKeySound(settings.soundEnabled);

      setSession((prev) => {
        if (prev.status !== 'playing') return prev;
        const nextInput = [...prev.currentInput];
        nextInput[prev.cursorIndex] = letter;

        // Advance cursor to next empty slot after cursor, or first empty slot, or clamp +1
        let nextCursor = -1;
        for (let i = prev.cursorIndex + 1; i < 5; i++) {
          if (nextInput[i] === '') {
            nextCursor = i;
            break;
          }
        }
        if (nextCursor === -1) {
          for (let i = 0; i < prev.cursorIndex; i++) {
            if (nextInput[i] === '') {
              nextCursor = i;
              break;
            }
          }
        }
        if (nextCursor === -1) {
          nextCursor = Math.min(4, prev.cursorIndex + 1);
        }

        const updated: BoardSessionState = {
          ...prev,
          currentInput: nextInput,
          cursorIndex: nextCursor,
        };
        saveSession(updated);
        return updated;
      });
    },
    [session.status, helpOpen, statsOpen, settings.soundEnabled],
  );

  const handleBackspace = useCallback(() => {
    if (session.status !== 'playing' || helpOpen || statsOpen) return;
    playBackspaceSound(settings.soundEnabled);

    setSession((prev) => {
      if (prev.status !== 'playing') return prev;
      const nextInput = [...prev.currentInput];
      let nextCursor = prev.cursorIndex;

      if (nextInput[nextCursor] !== '') {
        nextInput[nextCursor] = '';
      } else if (nextCursor > 0) {
        nextCursor = nextCursor - 1;
        nextInput[nextCursor] = '';
      }

      const updated: BoardSessionState = {
        ...prev,
        currentInput: nextInput,
        cursorIndex: nextCursor,
      };
      saveSession(updated);
      return updated;
    });
  }, [session.status, helpOpen, statsOpen, settings.soundEnabled]);

  const handleEnter = useCallback(() => {
    if (session.status !== 'playing' || helpOpen || statsOpen) return;

    const validation = validateAndResolveGuess(session.currentInput);
    if (!validation.ok || !validation.entry) {
      playErrorSound(settings.soundEnabled);
      setShakingRow(true);
      window.setTimeout(() => setShakingRow(false), 380);
      showToast(validation.error ?? 'Palavra inválida');
      return;
    }

    const entry = validation.entry;
    const newRowIdx = session.guesses.length;
    const nextGuesses = [...session.guesses, entry];
    const nextSolvedAtRow = [...session.solvedAtRow];
    const newlySolved: number[] = [];

    session.targetsNormalized.forEach((target, boardIdx) => {
      if (
        nextSolvedAtRow[boardIdx] === null &&
        entry.normalized === target
      ) {
        nextSolvedAtRow[boardIdx] = newRowIdx;
        newlySolved.push(boardIdx);
      }
    });

    const maxGuesses = MODE_CONFIG[session.mode].maxGuesses;
    const allSolved = nextSolvedAtRow.every((r) => r !== null);
    const outOfGuesses = nextGuesses.length >= maxGuesses;
    const nextStatus = allSolved ? 'won' : outOfGuesses ? 'lost' : 'playing';

    const updatedSession: BoardSessionState = {
      ...session,
      guesses: nextGuesses,
      currentInput: ['', '', '', '', ''],
      cursorIndex: 0,
      solvedAtRow: nextSolvedAtRow,
      status: nextStatus,
    };

    saveSession(updatedSession);
    setSession(updatedSession);

    playSubmitSound(settings.soundEnabled);
    setRevealingRow(newRowIdx);
    window.setTimeout(() => setRevealingRow(null), 700);

    if (newlySolved.length > 0) {
      setJustWonBoards(newlySolved);
      window.setTimeout(() => setJustWonBoards([]), 950);
    }

    if (nextStatus === 'won') {
      const praiseIdx = Math.min(
        WIN_PRAISES.length - 1,
        Math.max(0, nextGuesses.length - 1),
      );
      window.setTimeout(() => {
        playWinSound(settings.soundEnabled);
        showToast(WIN_PRAISES[praiseIdx], 2600);
      }, 340);

      if (session.kind === 'daily') {
        setStats((prevStats) =>
          recordDailyCompletion(
            prevStats,
            session.mode,
            session.dayKey,
            true,
            nextGuesses.length,
          ),
        );
      }

      clearPendingEndModal();
      endModalTimerRef.current = window.setTimeout(() => {
        setStatsOpen(true);
      }, 1350);
    } else if (nextStatus === 'lost') {
      window.setTimeout(() => {
        playLoseSound(settings.soundEnabled);
        showToast(session.targetsDisplay.join(' · '), 4200);
      }, 340);

      if (session.kind === 'daily') {
        setStats((prevStats) =>
          recordDailyCompletion(
            prevStats,
            session.mode,
            session.dayKey,
            false,
            nextGuesses.length,
          ),
        );
      }

      clearPendingEndModal();
      endModalTimerRef.current = window.setTimeout(() => {
        setStatsOpen(true);
      }, 1550);
    }
  }, [
    session,
    helpOpen,
    statsOpen,
    settings.soundEnabled,
    showToast,
    clearPendingEndModal,
  ]);

  // Physical keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (helpOpen || statsOpen) return;
      if (session.status !== 'playing') return;

      if (e.key === 'Enter') {
        e.preventDefault();
        handleEnter();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSession((prev) => ({
          ...prev,
          cursorIndex: Math.max(0, prev.cursorIndex - 1),
        }));
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSession((prev) => ({
          ...prev,
          cursorIndex: Math.min(4, prev.cursorIndex + 1),
        }));
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        setSession((prev) => ({
          ...prev,
          cursorIndex: (prev.cursorIndex + 1) % 5,
        }));
        return;
      }

      if (e.key.length === 1) {
        const normalized = normalizeWord(e.key);
        if (/^[A-Z]$/.test(normalized)) {
          e.preventDefault();
          handleLetter(normalized);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [helpOpen, statsOpen, session.status, handleEnter, handleBackspace, handleLetter]);

  const keyStates = useMemo(
    () =>
      getKeyboardStates(
        session.guesses,
        session.targetsNormalized,
        session.solvedAtRow,
      ),
    [session.guesses, session.targetsNormalized, session.solvedAtRow],
  );

  const meta = MODE_CONFIG[mode];

  return (
    <div className="flex min-h-screen flex-col bg-[#2B2326] text-[#FAF7F5]">
      <Header
        mode={mode}
        onSelectMode={handleSelectMode}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenStats={() => setStatsOpen(true)}
        settings={settings}
        onToggleSound={handleToggleSound}
        onToggleHighContrast={handleToggleHighContrast}
      />

      {/* Workspace context toolbar: Diário vs Treino Livre */}
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 pt-3 pb-1 sm:px-6">
        <div
          role="group"
          aria-label="Tipo de partida"
          className="inline-flex items-center rounded-lg bg-[#221B1E] p-1"
        >
          <button
            type="button"
            onClick={() => handleSelectKind('daily')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5] ${
              kind === 'daily'
                ? 'bg-[#463A3E] text-[#FAF7F5]'
                : 'text-[#B9AEB2] hover:text-[#FAF7F5]'
            }`}
          >
            Diário
          </button>
          <button
            type="button"
            onClick={() => handleSelectKind('free')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5] ${
              kind === 'free'
                ? 'bg-[#463A3E] text-[#FAF7F5]'
                : 'text-[#B9AEB2] hover:text-[#FAF7F5]'
            }`}
          >
            Treino Livre
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#B9AEB2] tabular-nums">
          <span>
            {kind === 'daily' ? `Desafio #${session.dayNumber}` : 'Aleatório'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {session.guesses.length}/{meta.maxGuesses} tentativas
          </span>

          {kind === 'free' && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleNewFreeGame}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#FAF7F5] hover:bg-[#3C3135] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Nova palavra</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main playable area */}
      <main className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-between px-2 sm:px-6 pt-2 pb-2">
        {/* Floating toast banner */}
        <div
          aria-live="polite"
          className="pointer-events-none flex h-8 items-center justify-center mb-1"
        >
          {toast && (
            <div className="rounded-lg bg-[#FAF7F5] px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#2B2326] shadow-lg">
              {toast}
            </div>
          )}
        </div>

        {/* Boards */}
        <div className="flex w-full flex-1 items-center justify-center py-1">
          <WordBoard
            session={session}
            revealingRow={revealingRow}
            shakingRow={shakingRow}
            justWonBoards={justWonBoards}
            highContrast={settings.highContrast}
            onSelectCell={handleSelectCell}
          />
        </div>

        {/* Post-game quick action bar when modal is closed */}
        {session.status !== 'playing' && (
          <div className="my-2 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setStatsOpen(true)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold text-[#FAF7F5] transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5] ${
                settings.highContrast ? 'bg-[#1D4ED8]' : 'bg-[#2B8A7B]'
              }`}
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              <span>Ver resultado e compartilhar</span>
            </button>

            {kind === 'free' ? (
              <button
                type="button"
                onClick={handleNewFreeGame}
                className="inline-flex items-center gap-2 rounded-lg bg-[#463A3E] px-4 py-2 text-xs sm:text-sm font-semibold text-[#FAF7F5] transition-colors hover:bg-[#56484D] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Jogar novamente</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectKind('free')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#463A3E] px-4 py-2 text-xs sm:text-sm font-semibold text-[#FAF7F5] transition-colors hover:bg-[#56484D] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5]"
              >
                <span>Treino Livre</span>
              </button>
            )}
          </div>
        )}

        {/* Virtual Keyboard */}
        <div className="w-full pt-2">
          <Keyboard
            mode={mode}
            keyStates={keyStates}
            highContrast={settings.highContrast}
            onLetter={handleLetter}
            onBackspace={handleBackspace}
            onEnter={handleEnter}
          />
        </div>
      </main>

      <HelpModal
        open={helpOpen}
        highContrast={settings.highContrast}
        onClose={() => setHelpOpen(false)}
      />

      <StatsModal
        open={statsOpen}
        session={session}
        stats={stats}
        highContrast={settings.highContrast}
        onClose={() => setStatsOpen(false)}
        onNewFreeGame={handleNewFreeGame}
        onSwitchToFree={() => handleSelectKind('free')}
      />
    </div>
  );
}
