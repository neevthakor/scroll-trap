import { ArrowRight } from 'lucide-react';
import { BALANCE } from '../config/balance';

interface IntroScreenProps {
  introElapsedSec: number;
  onSkip: () => void;
}

export function IntroScreen({ introElapsedSec, onSkip }: IntroScreenProps) {
  const showSecondLine = introElapsedSec >= BALANCE.INTRO_LINE_SPLIT_SEC;
  const pct = Math.min(100, (introElapsedSec / BALANCE.INTRO_DURATION_SEC) * 100);

  return (
    <main className="relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[#070b14] px-6 text-center">
      <div className="max-w-md space-y-4">
        <p className="text-3xl font-bold tracking-tight text-slate-100 sm:text-4xl">
          Just five minutes.
        </p>
        <p
          className={`text-lg font-medium text-time transition-opacity duration-500 sm:text-xl ${
            showSecondLine ? 'opacity-100' : 'opacity-0'
          }`}
        >
          Five tasks. One day. The clock is ticking.
        </p>
      </div>

      <div className="mt-10 w-44 overflow-hidden rounded-full bg-slate-800/80 h-1">
        <div
          className="h-full bg-sky-400 transition-all duration-100"
          style={{ width: `${pct}%` }}
        />
      </div>

      <button
        type="button"
        onClick={onSkip}
        className="mt-6 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-900/70 px-4 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
      >
        <span>Skip</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </main>
  );
}
