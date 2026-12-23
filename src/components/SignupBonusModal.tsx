import { useEffect } from 'react';
import { ArrowRight, CheckCircle2, Coins, Sparkles, X } from 'lucide-react';

interface SignupBonusModalProps {
  isOpen: boolean;
  recipientName: string;
  bonusTokens: number;
  onClose: () => void;
  onOpenAiStudio: () => void;
}

export function SignupBonusModal({
  isOpen,
  recipientName,
  bonusTokens,
  onClose,
  onOpenAiStudio,
}: SignupBonusModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formattedBonus = bonusTokens.toLocaleString('en-US');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signup-bonus-heading"
        data-testid="signup-bonus-modal"
        className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 shadow-[0_24px_64px_rgba(10,10,11,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-6 sm:p-7 space-y-5"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close signup bonus dialog"
          className="absolute right-4 top-4 p-2 rounded-lg text-neutral-500 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="space-y-2 pr-8">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Signup Complete · Welcome Bonus Credited</span>
          </div>
          <h2
            id="signup-bonus-heading"
            className="font-display text-2xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance"
          >
            You received {formattedBonus} UTSARANG Tokens
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Welcome, {recipientName || 'Student'}. Your account has been credited with{' '}
            <span className="font-mono tabular-nums font-semibold text-neutral-950 dark:text-white">
              +{formattedBonus}
            </span>{' '}
            tokens upon finishing signup—ready for Gemini Chatbot, AI Studio Build, and Resume ATS reviews.
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/70 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5 text-amber-500" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">
                Signup Bonus Credited
              </div>
              <div className="font-mono tabular-nums text-xl font-bold text-neutral-950 dark:text-white leading-tight">
                +{formattedBonus} Tokens
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Balance</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              {formattedBonus}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenAiStudio}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Open AI Studio &amp; Chatbot</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] hover:border-neutral-400 dark:hover:border-neutral-600 text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 transition-colors whitespace-nowrap"
          >
            <span>Explore Workspace</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
