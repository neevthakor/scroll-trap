import { BALANCE } from '../config/balance';
import type { TimelineKind, TimelineSegment } from '../game/types';

interface TimelineRibbonProps {
  label: string;
  sublabel?: string;
  segments: TimelineSegment[];
}

function segmentColor(kind: TimelineKind): string {
  switch (kind) {
    case 'work':
      return 'bg-emerald-400';
    case 'feed':
      return 'bg-rose-400';
    case 'break':
      return 'bg-amber-300';
    case 'sleep':
      return 'bg-sky-400/70';
    case 'idle':
    default:
      return 'bg-slate-700/70';
  }
}

export function TimelineRibbon({ label, sublabel, segments }: TimelineRibbonProps) {
  const span = BALANCE.DAY_TOTAL_GAME_MIN;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-slate-100 uppercase">
          {label}
        </span>
        {sublabel && <span className="text-[11px] font-mono text-slate-400">{sublabel}</span>}
      </div>

      <div
        role="img"
        aria-label={`${label} timeline from 8 AM to midnight`}
        className="relative h-6 w-full overflow-hidden rounded-lg border border-slate-700/70 bg-slate-900"
      >
        {segments.map((seg, idx) => {
          const startPct = ((seg.startMin - BALANCE.DAY_START_MIN) / span) * 100;
          const widthPct = ((seg.endMin - seg.startMin) / span) * 100;
          if (widthPct <= 0.05) return null;
          return (
            <div
              key={`${seg.kind}-${idx}-${seg.startMin}`}
              style={{
                left: `${Math.max(0, startPct)}%`,
                width: `${Math.min(100 - Math.max(0, startPct), Math.max(0.4, widthPct))}%`,
              }}
              className={`absolute top-0 bottom-0 ${segmentColor(seg.kind)}`}
            />
          );
        })}

        {/* Deadline ticks: 3 PM, 6 PM, 9 PM, 10:30 PM */}
        {[15 * 60, 18 * 60, 21 * 60, 22 * 60 + 30].map((min) => {
          const pct = ((min - BALANCE.DAY_START_MIN) / span) * 100;
          return (
            <div
              key={min}
              style={{ left: `${pct}%` }}
              className="pointer-events-none absolute top-0 bottom-0 w-px bg-slate-950/70"
            />
          );
        })}
      </div>

      <div className="flex justify-between font-mono text-[10px] text-slate-500">
        <span>8 AM</span>
        <span>12 PM</span>
        <span>4 PM</span>
        <span>8 PM</span>
        <span>12 AM</span>
      </div>
    </div>
  );
}
