import { Clock, HelpCircle, Play, Smartphone, Sparkles } from 'lucide-react';
import { SoundToggle } from './SoundToggle';

interface LandingScreenProps {
  bestScore: number;
  muted: boolean;
  demoMode: boolean;
  onStart: () => void;
  onOpenHowToPlay: () => void;
  onToggleMute: () => void;
}

export function LandingScreen({
  bestScore,
  muted,
  demoMode,
  onStart,
  onOpenHowToPlay,
  onToggleMute,
}: LandingScreenProps) {
  return (
    <main className="relative flex h-[100dvh] w-full flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-[#080d18] via-[#0b1324] to-[#111c33] px-5 py-6">
      {/* Subtle two-world ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-rose-500/10 blur-3xl"
      />

      <header className="relative z-10 flex w-full max-w-lg items-center justify-between">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/60 bg-slate-900/70 px-3 py-1 text-xs font-medium text-slate-300">
          <Clock className="h-3.5 w-3.5 text-time" />
          <span>{demoMode ? 'Demo Mode · 75s day' : '8:00 AM → 12:00 AM'}</span>
        </div>
        <SoundToggle muted={muted} onToggle={onToggleMute} />
      </header>

      <section className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-rose-300">
          <Smartphone className="h-3.5 w-3.5" />
          <span>LARPATHON</span>
        </div>

        <h1 className="text-4xl font-extrabold tracking-tight text-slate-50 sm:text-5xl">
          Scroll Trap
        </h1>
        <p className="mt-1 text-sm font-semibold tracking-[0.2em] text-sky-400 uppercase">
          Escape the Feed
        </p>

        <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300 sm:text-base">
          You picked up your phone for five minutes. Can you save the rest of your day?
        </p>

        {/* Visual metaphor preview: Desk vs Feed */}
        <div className="mt-6 grid w-full grid-cols-2 gap-3 text-left">
          <div className="rounded-2xl border border-sky-400/25 bg-slate-900/75 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-sky-300">
              <Clock className="h-3.5 w-3.5 text-time" />
              <span>The Desk</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Calm, visible clock. Hold to make real progress.
            </p>
          </div>
          <div className="rounded-2xl border border-rose-400/30 bg-gradient-to-br from-rose-500/15 to-amber-500/10 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-rose-300">
              <Sparkles className="h-3.5 w-3.5 text-rose-400" />
              <span>The Feed</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Clock vanishes. Time slips away at 4× speed.
            </p>
          </div>
        </div>

        <div className="mt-6 flex w-full flex-col gap-3">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-emerald-400 px-6 text-base font-bold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
          >
            <Play className="h-5 w-5 fill-slate-950" />
            <span>Start Your Day</span>
          </button>

          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/60 px-5 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <HelpCircle className="h-4 w-4 text-slate-400" />
            <span>How to Play</span>
          </button>
        </div>
      </section>

      <footer className="relative z-10 flex w-full max-w-md items-center justify-between text-xs text-slate-400">
        <span>No ads · No accounts · Local only</span>
        {bestScore > 0 ? (
          <span className="font-mono text-time">Best: {bestScore}</span>
        ) : (
          <span className="font-mono text-slate-500">5 tasks · 1 day</span>
        )}
      </footer>
    </main>
  );
}
