import { X } from 'lucide-react';
import { useEffect } from 'react';

interface HelpModalProps {
  open: boolean;
  highContrast: boolean;
  onClose: () => void;
}

export function HelpModal({ open, highContrast, onClose }: HelpModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const correctClass = highContrast
    ? 'bg-[#1D4ED8] border-[#1D4ED8] text-[#FAF7F5]'
    : 'bg-[#2B8A7B] border-[#2B8A7B] text-[#FAF7F5]';
  const presentClass = highContrast
    ? 'bg-[#C2410C] border-[#C2410C] text-[#FAF7F5]'
    : 'bg-[#C28F2C] border-[#C28F2C] text-[#FAF7F5]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[#54464B] bg-[#31282B] p-6 text-[#FAF7F5] shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-[#473B3F] pb-4">
          <h2 id="help-modal-title" className="font-display text-xl font-bold">
            Como jogar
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

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#DCD5D7]">
          <p>
            Descubra a palavra certa em até 6 tentativas no modo Clássico, 7 no
            Dueto ou 9 no Quarteto. Depois de cada palpite, as cores mostram o
            quão perto você está da solução.
          </p>

          {/* Example 1 */}
          <div className="space-y-2 pt-1">
            <div className="flex gap-1.5">
              {['T', 'U', 'R', 'M', 'A'].map((ch, i) => (
                <span
                  key={i}
                  className={`font-display flex h-10 w-10 items-center justify-center rounded-md border-2 text-lg font-bold ${
                    i === 0 ? correctClass : 'border-[#54464B] bg-[#2B2326]'
                  }`}
                >
                  {ch}
                </span>
              ))}
            </div>
            <p className="text-xs sm:text-sm text-[#B9AEB2]">
              A letra <strong className="text-[#FAF7F5]">T</strong> faz parte da
              palavra e está na posição correta.
            </p>
          </div>

          {/* Example 2 */}
          <div className="space-y-2">
            <div className="flex gap-1.5">
              {['V', 'I', 'O', 'L', 'A'].map((ch, i) => (
                <span
                  key={i}
                  className={`font-display flex h-10 w-10 items-center justify-center rounded-md border-2 text-lg font-bold ${
                    i === 2 ? presentClass : 'border-[#54464B] bg-[#2B2326]'
                  }`}
                >
                  {ch}
                </span>
              ))}
            </div>
            <p className="text-xs sm:text-sm text-[#B9AEB2]">
              A letra <strong className="text-[#FAF7F5]">O</strong> faz parte da
              palavra, mas está em outra posição.
            </p>
          </div>

          {/* Example 3 */}
          <div className="space-y-2">
            <div className="flex gap-1.5">
              {['P', 'U', 'L', 'G', 'A'].map((ch, i) => (
                <span
                  key={i}
                  className={`font-display flex h-10 w-10 items-center justify-center rounded-md border-2 text-lg font-bold ${
                    i === 3
                      ? 'border-[#1E181A] bg-[#1E181A] text-[#9A8E92]'
                      : 'border-[#54464B] bg-[#2B2326]'
                  }`}
                >
                  {ch}
                </span>
              ))}
            </div>
            <p className="text-xs sm:text-sm text-[#B9AEB2]">
              A letra <strong className="text-[#FAF7F5]">G</strong> não faz
              parte da palavra.
            </p>
          </div>

          <div className="border-t border-[#473B3F] pt-4 space-y-2 text-xs sm:text-sm text-[#B9AEB2]">
            <p>
              Os acentos e o cedilha não precisam ser digitados e aparecem
              automaticamente quando uma palavra válida é confirmada.
            </p>
            <p>
              Você pode clicar em qualquer quadrado da linha atual ou usar as
              setas do teclado para preencher letras em qualquer ordem.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
