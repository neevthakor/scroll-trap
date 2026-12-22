import { Moon, Tv } from 'lucide-react';
import { formatClock } from '../game/selectors';

interface FinalDecisionModalProps {
  gameMinutes: number;
  tasksRemaining: number;
  onSleep: () => void;
  onOneMoreEpisode: () => void;
}

export function FinalDecisionModal({
  gameMinutes,
  tasksRemaining,
  onSleep,
  onOneMoreEpisode,
}: FinalDecisionModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="decision-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060913]/90 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-sm rounded-3xl border border-slate-700/80 bg-[#10182b] p-6 text-center shadow-2xl">
        <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-time/30 bg-time/10 px-3 py-1 font-mono text-xs font-semibold text-time">
          <Moon className="h-3.5 w-3.5" />
          <span>{formatClock(gameMinutes)}</span>
        </div>

        <h2 id="decision-title" className="text-xl font-bold tracking-tight text-slate-50">
          Late night choice
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          {tasksRemaining === 0
            ? 'Every task is done. Lock in your rest bonus?'
            : `${tasksRemaining} ${tasksRemaining === 1 ? 'task is' : 'tasks are'} still unfinished. Protect your sleep or chase one more episode?`}
        </p>

        <div className="mt-5 flex flex-col gap-3">
          <button
            type="button"
            autoFocus onClick={onSleep}
            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
          >
            <Moon className="h-4 w-4" />
            <span>Put the phone away and sleep</span>
          </button>

          <button
            type="button"
            onClick={onOneMoreEpisode}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/10 px-4 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
          >
            <Tv className="h-4 w-4" />
            <span>One more episode</span>
          </button>
        </div>

        <p className="mt-3 text-[11px] text-slate-500">
          Sleeping now ends the day early with a rest bonus.
        </p>
      </div>
    </div>
  );
}
