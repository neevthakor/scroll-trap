import { ArrowRight, Clock, Sunset } from 'lucide-react';
import { formatClock, formatDuration, getDayBandLabel } from '../game/selectors';
import type { FeedRevealData } from '../game/types';

interface RevealScreenProps {
  reveal: FeedRevealData;
  endedByMidnight: boolean;
  onContinue: () => void;
}

export function RevealScreen({ reveal, endedByMidnight, onContinue }: RevealScreenProps) {
  const lostLabel = formatDuration(reveal.lostGameMin);
  const bandChanged = reveal.startBand !== reveal.endBand;

  return (
    <main className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#060c18]/92 px-5 py-8 text-center">
      <div className="panel-3d w-full max-w-md space-y-5 rounded-3xl p-6">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/10">
          <Clock className="h-6 w-6 text-coral" />
        </div>

        <div className="space-y-2">
          <p className="text-lg font-medium text-slate-300">
            You said 5 minutes.
          </p>
          <h1 className="text-4xl font-black tracking-tight text-coral sm:text-5xl">
            It was {lostLabel}.
          </h1>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/80 px-4 py-1.5 font-mono text-xs text-slate-300">
          <span>{formatClock(reveal.enteredAtMin)}</span>
          <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
          <span className="text-time">{formatClock(reveal.exitedAtMin)}</span>
        </div>

        {bandChanged && (
          <div className="flex items-center justify-center gap-2 text-xs font-medium text-amber-200/90">
            <Sunset className="h-4 w-4 text-time" />
            <span>
              {getDayBandLabel(reveal.startBand)} slipped into {getDayBandLabel(reveal.endBand)}
            </span>
          </div>
        )}

        {reveal.missedDeadlines.length > 0 && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-950/30 p-4 text-left">
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
              Deadlines passed while scrolling
            </p>
            <ul className="mt-2 space-y-1.5">
              {reveal.missedDeadlines.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between text-sm text-rose-100/90"
                >
                  <span className="line-through decoration-rose-400">{d.title}</span>
                  <span className="font-mono text-xs text-rose-300">{d.deadlineLabel}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-xs text-slate-300">
          {reveal.fromTemptingOffer
            ? `That "quick break" gave you +${reveal.energyBoostGiven} energy and +${reveal.focusBoostGiven} focus — then took ${lostLabel} and drained focus at the end.`
            : reveal.cardsSwiped === 0
              ? 'Even before swiping, the Feed kept pulling your clock forward.'
              : `You swiped ${reveal.cardsSwiped} ${reveal.cardsSwiped === 1 ? 'card' : 'cards'} while the day ran at 4× speed.`}
        </p>

        <button
          type="button"
          onClick={onContinue}
          className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-100 px-6 text-sm font-bold text-slate-950 transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        >
          <span>{endedByMidnight ? 'See your day' : 'Return to desk'}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </main>
  );
}
