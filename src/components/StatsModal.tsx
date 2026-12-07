import { Check, RotateCcw, Share2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AllStats, BoardSessionState, GameMode } from '../types/game';
import {
  formatCountdown,
  generateShareText,
  getMillisecondsUntilMidnight,
  MODE_CONFIG,
} from '../utils/gameEngine';

interface StatsModalProps {
  open: boolean;
  session: BoardSessionState;
  stats: AllStats;
  highContrast: boolean;
  onClose: () => void;
  onNewFreeGame: () => void;
  onSwitchToFree: () => void;
}

const MODES: GameMode[] = ['classic', 'dueto', 'quarteto'];

export function StatsModal({
  open,
  session,
  stats,
  highContrast,
  onClose,
  onNewFreeGame,
  onSwitchToFree,
}: StatsModalProps) {
  const [selectedTab, setSelectedTab] = useState<GameMode>(session.mode);
  const [countdownMs, setCountdownMs] = useState<number>(() =>
    getMillisecondsUntilMidnight(),
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSelectedTab(session.mode);
  }, [session.mode, open]);

  useEffect(() => {
    if (!open) return;
    setCountdownMs(getMillisecondsUntilMidnight());
    const id = window.setInterval(() => {
      setCountdownMs(getMillisecondsUntilMidnight());
    }, 1000);
    return () => window.clearInterval(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const modeStats = stats[selectedTab];
  const winPct =
    modeStats.played > 0
      ? Math.round((modeStats.wins / modeStats.played) * 100)
      : 0;

  const maxGuesses = MODE_CONFIG[selectedTab].maxGuesses;
  const distEntries = Array.from({ length: maxGuesses }, (_, i) => ({
    attempt: i + 1,
    count: modeStats.distribution[i + 1] ?? 0,
  }));
  const maxCount = Math.max(1, ...distEntries.map((d) => d.count));

  const isSessionFinished = session.status !== 'playing';
  const showCurrentResult = isSessionFinished && selectedTab === session.mode;

  const handleShare = async () => {
    const text = generateShareText(session, highContrast);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via temporary textarea
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } finally {
        document.body.removeChild(el);
      }
    }
  };

  const accentBg = highContrast ? 'bg-[#1D4ED8]' : 'bg-[#2B8A7B]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[#54464B] bg-[#31282B] p-6 text-[#FAF7F5] shadow-2xl max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-[#473B3F] pb-3.5">
          <h2 id="stats-modal-title" className="font-display text-xl font-bold">
            Progresso
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#B9AEB2] hover:bg-[#3F3438] hover:text-[#FAF7F5] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode selector inside stats */}
        <div className="mt-4 flex items-center gap-1 rounded-lg bg-[#261F22] p-1">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setSelectedTab(m)}
              className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedTab === m
                  ? 'bg-[#463A3E] text-[#FAF7F5]'
                  : 'text-[#B9AEB2] hover:text-[#FAF7F5]'
              }`}
            >
              {MODE_CONFIG[m].shortLabel}
            </button>
          ))}
        </div>

        {/* Current finished round reveal */}
        {showCurrentResult && (
          <div className="mt-4 rounded-xl border border-[#493D41] bg-[#282023] p-4">
            <div className="flex items-center justify-between text-xs text-[#B9AEB2]">
              <span>
                {session.kind === 'daily'
                  ? `Desafio #${session.dayNumber}`
                  : 'Treino Livre'}
              </span>
              <span className="font-medium text-[#FAF7F5]">
                {session.status === 'won' ? 'Vitória' : 'Fim das tentativas'}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {session.targetsDisplay.map((word, idx) => (
                <span
                  key={`${word}-${idx}`}
                  className="font-display text-base font-bold tracking-wider text-[#FAF7F5]"
                >
                  {word}
                  {idx < session.targetsDisplay.length - 1 && (
                    <span className="ml-2 text-[#6F6166]" aria-hidden="true">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 4 Summary Metrics */}
        <div className="mt-5 grid grid-cols-4 gap-2 text-center">
          <div className="py-1">
            <div className="font-display text-2xl font-bold tabular-nums">
              {modeStats.played}
            </div>
            <div className="mt-0.5 text-xs text-[#B9AEB2]">Jogos</div>
          </div>
          <div className="py-1">
            <div className="font-display text-2xl font-bold tabular-nums">
              {winPct}%
            </div>
            <div className="mt-0.5 text-xs text-[#B9AEB2]">Vitórias</div>
          </div>
          <div className="py-1">
            <div className="font-display text-2xl font-bold tabular-nums">
              {modeStats.currentStreak}
            </div>
            <div className="mt-0.5 text-xs text-[#B9AEB2]">Sequência</div>
          </div>
          <div className="py-1">
            <div className="font-display text-2xl font-bold tabular-nums">
              {modeStats.maxStreak}
            </div>
            <div className="mt-0.5 text-xs text-[#B9AEB2]">Recorde</div>
          </div>
        </div>

        {/* Distribution */}
        <div className="mt-5 border-t border-[#473B3F] pt-4">
          <h3 className="text-xs font-semibold text-[#B9AEB2]">
            Distribuição de tentativas (Diário)
          </h3>
          <div className="mt-3 space-y-1.5">
            {distEntries.map(({ attempt, count }) => {
              const widthPct = Math.max(
                count > 0 ? 10 : 0,
                Math.round((count / maxCount) * 100),
              );
              const isCurrentAttempt =
                showCurrentResult &&
                session.kind === 'daily' &&
                session.status === 'won' &&
                session.guesses.length === attempt;

              return (
                <div key={attempt} className="flex items-center gap-2 text-xs">
                  <span className="w-3 text-right font-semibold text-[#B9AEB2] tabular-nums">
                    {attempt}
                  </span>
                  <div className="flex-1">
                    <div
                      style={{ width: count > 0 ? `${widthPct}%` : '22px' }}
                      className={`flex h-5 items-center justify-end rounded px-2 text-xs font-semibold tabular-nums transition-all duration-200 ${
                        isCurrentAttempt
                          ? `${accentBg} text-[#FAF7F5]`
                          : count > 0
                            ? 'bg-[#4E4145] text-[#FAF7F5]'
                            : 'bg-[#282023] text-[#7A6D71]'
                      }`}
                    >
                      {count}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer actions */}
        <div className="mt-6 flex flex-col gap-3 border-t border-[#473B3F] pt-4">
          {session.kind === 'daily' && (
            <div className="flex items-center justify-between text-xs text-[#B9AEB2]">
              <span>Próximo desafio diário</span>
              <span className="font-display text-sm font-semibold text-[#FAF7F5] tabular-nums">
                {formatCountdown(countdownMs)}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            {isSessionFinished && (
              <button
                type="button"
                onClick={handleShare}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#FAF7F5] transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5] ${accentBg}`}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" />
                    <span>Compartilhar</span>
                  </>
                )}
              </button>
            )}

            {session.kind === 'free' ? (
              <button
                type="button"
                onClick={() => {
                  onNewFreeGame();
                  onClose();
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#4A3D42] px-4 py-2.5 text-sm font-semibold text-[#FAF7F5] transition-colors hover:bg-[#5A4B51] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Nova Palavra</span>
              </button>
            ) : (
              isSessionFinished && (
                <button
                  type="button"
                  onClick={() => {
                    onSwitchToFree();
                    onClose();
                  }}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#4A3D42] px-4 py-2.5 text-sm font-semibold text-[#FAF7F5] transition-colors hover:bg-[#5A4B51] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5]"
                >
                  <span>Treino Livre</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
