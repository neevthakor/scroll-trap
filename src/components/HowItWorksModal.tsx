import { ArrowRight, Bell, Clock, Target, X } from 'lucide-react';
import { Dialog } from './Dialog';

interface HowItWorksModalProps {
  open: boolean;
  onSkip: () => void;
  onContinue: () => void;
  primaryLabel?: string;
}

export function HowItWorksModal({
  open,
  onSkip,
  onContinue,
  primaryLabel = 'Play the Story',
}: HowItWorksModalProps) {
  if (!open) return null;

  return (
    <Dialog title="How it works" onClose={onSkip}>
      <header>
        <h2>How it works</h2>
        <button type="button" aria-label="Skip introduction" onClick={onSkip}>
          <X />
        </button>
      </header>

      <ol className="space-y-3 py-1">
        <li className="flex items-start gap-3 rounded-2xl border border-slate-700/70 bg-slate-900/60 p-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-coral">
            <Bell className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-100">1. Experience distractions.</p>
            <p className="text-xs text-slate-300">
              Face a short 30–45 second simulated story of realistic phone pings.
            </p>
          </div>
        </li>

        <li className="flex items-start gap-3 rounded-2xl border border-slate-700/70 bg-slate-900/60 p-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-time">
            <Clock className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-100">2. See where your time went.</p>
            <p className="text-xs text-slate-300">
              If you open the Feed, the clock disappears and simulated time runs 4× faster.
            </p>
          </div>
        </li>

        <li className="flex items-start gap-3 rounded-2xl border border-slate-700/70 bg-slate-900/60 p-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-done">
            <Target className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-100">3. Take one real-world action.</p>
            <p className="text-xs text-slate-300">
              Start a timed 2–15 minute Focus Quest on your own task, then check in honestly.
            </p>
          </div>
        </li>
      </ol>

      <div className="mt-4 flex flex-col gap-2">
        <button type="button" onClick={onContinue} className="primary w-full min-h-[48px] text-base">
          <span>{primaryLabel}</span>
          <ArrowRight size={18} />
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-700/70 text-sm font-semibold text-slate-300 hover:bg-slate-800/70 hover:text-white"
        >
          Skip intro
        </button>
      </div>
    </Dialog>
  );
}
