import { BarChart3, Contrast, HelpCircle, Volume2, VolumeX } from 'lucide-react';
import { AppSettings, GameMode } from '../types/game';
import { MODE_CONFIG } from '../utils/gameEngine';

interface HeaderProps {
  mode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onOpenHelp: () => void;
  onOpenStats: () => void;
  settings: AppSettings;
  onToggleSound: () => void;
  onToggleHighContrast: () => void;
}

const MODES: GameMode[] = ['classic', 'dueto', 'quarteto'];

export function Header({
  mode,
  onSelectMode,
  onOpenHelp,
  onOpenStats,
  settings,
  onToggleSound,
  onToggleHighContrast,
}: HeaderProps) {
  return (
    <header className="w-full border-b border-[#463A3E] bg-[#2B2326]/95">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 sm:gap-8 px-3 sm:px-6 py-2.5">
        {/* Zone 1: Single-element Brand wordmark */}
        <span className="font-display text-lg sm:text-2xl font-bold tracking-[0.14em] text-[#FAF7F5] whitespace-nowrap shrink-0 select-none">
          TERMO
        </span>

        {/* Zone 2: Mode navigation links */}
        <nav
          aria-label="Modos de jogo"
          className="flex items-center gap-3 sm:gap-6"
        >
          {MODES.map((m) => {
            const active = m === mode;
            return (
              <button
                key={m}
                type="button"
                onClick={() => onSelectMode(m)}
                className={`relative py-2 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5] rounded-sm ${
                  active
                    ? 'text-[#FAF7F5] font-semibold'
                    : 'text-[#B9AEB2] hover:text-[#FAF7F5]'
                }`}
              >
                {MODE_CONFIG[m].shortLabel}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[11px] h-[2px] bg-[#FAF7F5]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Utility affordances */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenHelp}
            title="Como jogar"
            aria-label="Como jogar"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#B9AEB2] transition-colors duration-150 hover:bg-[#3C3135] hover:text-[#FAF7F5] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5]"
          >
            <HelpCircle className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            title="Estatísticas"
            aria-label="Estatísticas"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#B9AEB2] transition-colors duration-150 hover:bg-[#3C3135] hover:text-[#FAF7F5] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5]"
          >
            <BarChart3 className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            title={settings.soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
            aria-label={settings.soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#B9AEB2] transition-colors duration-150 hover:bg-[#3C3135] hover:text-[#FAF7F5] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5]"
          >
            {settings.soundEnabled ? (
              <Volume2 className="h-5 w-5" />
            ) : (
              <VolumeX className="h-5 w-5 text-[#7E7276]" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleHighContrast}
            title={
              settings.highContrast
                ? 'Desativar alto contraste'
                : 'Ativar alto contraste'
            }
            aria-label={
              settings.highContrast
                ? 'Desativar alto contraste'
                : 'Ativar alto contraste'
            }
            aria-pressed={settings.highContrast}
            className={`hidden sm:flex h-10 w-10 items-center justify-center rounded-lg transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F5] ${
              settings.highContrast
                ? 'bg-[#3C3135] text-[#FAF7F5]'
                : 'text-[#B9AEB2] hover:bg-[#3C3135] hover:text-[#FAF7F5]'
            }`}
          >
            <Contrast className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
