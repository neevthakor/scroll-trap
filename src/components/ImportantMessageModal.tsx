import { ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import type { ActiveMessageData } from '../game/types';

interface ImportantMessageModalProps {
  message: ActiveMessageData;
  temptingOfferAvailable: boolean;
  energyBoost: number;
  focusBoost: number;
  onBackToDesk: () => void;
  onOpenFeed: () => void;
}

export function ImportantMessageModal({
  message,
  temptingOfferAvailable,
  energyBoost,
  focusBoost,
  onBackToDesk,
  onOpenFeed,
}: ImportantMessageModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="important-msg-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm rounded-3xl border border-slate-700/80 bg-[#0f192d] p-5 shadow-2xl">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-done">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Update handled</span>
        </div>

        <h2 id="important-msg-title" className="mt-2 text-lg font-extrabold text-slate-50">
          {message.title}
        </h2>
        <p className="mt-1 text-sm text-slate-300">{message.body}</p>

        <div className="mt-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-xs leading-relaxed text-emerald-100">
          {message.outcomeText}
        </div>

        <button
          type="button"
          autoFocus
          onClick={onBackToDesk}
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-emerald-400 px-4 text-sm font-bold text-slate-950 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to desk</span>
        </button>

        {/* Tempting route into the Feed right inside the same app */}
        <button
          type="button"
          onClick={onOpenFeed}
          className="mt-3 flex min-h-[54px] w-full items-start gap-2.5 rounded-2xl border border-rose-400/35 bg-gradient-to-r from-rose-500/15 to-amber-500/15 p-3 text-left transition hover:border-rose-300/60 hover:from-rose-500/25 hover:to-amber-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
        >
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold text-rose-100">
              {message.feedCtaTitle}
            </span>
            <span className="block text-[11px] text-rose-200/80">
              {temptingOfferAvailable
                ? `Quick break boost: +${energyBoost} energy, +${focusBoost} focus`
                : message.feedCtaSubtitle}
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
