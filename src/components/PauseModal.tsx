import { Home, Play, RotateCcw } from 'lucide-react';
import { SoundToggle } from './SoundToggle';

interface PauseModalProps {
  motionControl: React.ReactNode;
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onReturnHome: () => void;
  onToggleMute: () => void;
}

export function PauseModal({
  motionControl, muted,
  onResume,
  onRestart,
  onReturnHome,
  onToggleMute,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-xs rounded-3xl border border-slate-700/80 bg-[#0f192d] p-5 text-center shadow-2xl">
        <h2 id="pause-title" className="text-xl font-bold text-slate-100">
          Paused
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Time is frozen. Press Escape to jump back in.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            autoFocus onClick={onResume}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-sky-400 font-bold text-slate-950 transition hover:bg-sky-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restart day</span>
          </button>

          <button
            type="button"
            onClick={onReturnHome}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 text-sm font-medium text-slate-400 transition hover:text-slate-200"
          >
            <Home className="h-4 w-4" />
            <span>Title screen</span>
          </button>

          {motionControl}
          <div className="pt-1 flex justify-center">
            <SoundToggle muted={muted} onToggle={onToggleMute} />
          </div>
        </div>
      </div>
    </div>
  );
}
