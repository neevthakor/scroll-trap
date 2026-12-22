import { ArrowRight, Bell, Flag, X, Zap } from 'lucide-react';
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
  primaryLabel = 'Play Escape the Day',
}: HowItWorksModalProps) {
  if (!open) return null;

  return (
    <Dialog title="How Escape the Day works" onClose={onSkip}>
      <header>
        <h2>How it works</h2>
        <button type="button" aria-label="Close introduction" onClick={onSkip}>
          <X />
        </button>
      </header>

      <ol className="space-y-3 py-1">
        <li className="flex items-start gap-3 rounded-2xl border border-slate-700/70 bg-slate-900/60 p-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-done">
            <Zap className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-100">1. Complete mini-challenges.</p>
            <p className="text-xs text-slate-300">
              Solve quick Priority Sort, Focus Sequence, and Distraction Detective rounds.
            </p>
          </div>
        </li>

        <li className="flex items-start gap-3 rounded-2xl border border-slate-700/70 bg-slate-900/60 p-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-time">
            <Bell className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-100">2. Decide how to handle notifications.</p>
            <p className="text-xs text-slate-300">
              Read useful clues, dismiss noise, or risk opening the Feed (costs simulated time).
            </p>
          </div>
        </li>

        <li className="flex items-start gap-3 rounded-2xl border border-slate-700/70 bg-slate-900/60 p-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-300">
            <Flag className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-100">3. Reach your goal before time runs out.</p>
            <p className="text-xs text-slate-300">
              See your score breakdown, then optionally take one real Focus Quest step.
            </p>
          </div>
        </li>
      </ol>

      <div className="mt-4 flex flex-col gap-2">
        <button type="button" onClick={onContinue} className="btn-3d-primary w-full text-base">
          <span>{primaryLabel}</span>
          <ArrowRight size={18} />
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-700/70 text-sm font-semibold text-slate-300 hover:bg-slate-800/70 hover:text-white"
        >
          Skip explanation
        </button>
      </div>
    </Dialog>
  );
}
