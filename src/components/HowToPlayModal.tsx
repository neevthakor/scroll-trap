import { X, Hand, Smartphone, Zap, Shield, Coffee, PhoneOff, Clock, MailCheck } from 'lucide-react';
import { useEffect } from 'react';

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-h-full overflow-y-auto max-w-md rounded-2xl border border-slate-700/80 bg-[#0f192d] p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <h2 id="how-to-play-title" className="text-lg font-bold tracking-tight text-slate-100">
            How to play
          </h2>
          <button
            type="button"
            autoFocus onClick={onClose}
            aria-label="Close how to play"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ul className="mt-4 space-y-3 text-sm text-slate-300">
          <li className="flex items-start gap-3">
            <Hand className="mt-0.5 h-4 w-4 shrink-0 text-done" />
            <span>
              <strong className="text-slate-100">Hold Work (or Space)</strong> to finish tasks from 8 AM to midnight. Switching tasks costs 2s of refocusing.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-focus" />
            <span>
              <strong className="text-slate-100">Read before dismissing:</strong> two important messages look like ordinary alerts. Blindly holding <kbd className="rounded bg-slate-800 px-1 text-xs">X</kbd> or using Phone Away misses them and adds rework. Opening one handles it—but watch the tempting Feed link inside.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-coral" />
            <span>
              <strong className="text-slate-100">Hold × (or X) to dismiss</strong> ordinary pings—dismissing scores 0 points and takes longer as focus drops. When tired, &ldquo;Quick break? Just 5 min&rdquo; gives instant relief, then hides the clock at <strong className="text-coral">4× speed</strong>.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-time" />
            <span>
              <strong className="text-slate-100">Escape the Feed:</strong> hold &ldquo;Put it down&rdquo; or Space for 1.5s to see how much time really vanished.
            </span>
          </li>
        </ul>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-time">1</kbd>
            <Zap className="h-3.5 w-3.5 text-time" />
            <span>Two-Minute Start</span>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-focus">2</kbd>
            <Shield className="h-3.5 w-3.5 text-focus" />
            <span>Focus Mode</span>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-done">3</kbd>
            <Coffee className="h-3.5 w-3.5 text-done" />
            <span>Controlled Break</span>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">4</kbd>
            <PhoneOff className="h-3.5 w-3.5 text-slate-200" />
            <span>Phone Away</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full min-h-[44px] rounded-xl bg-sky-500 font-semibold text-slate-950 transition hover:bg-sky-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
