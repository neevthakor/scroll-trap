import { Activity, Eye, EyeOff, Smartphone, Clock } from 'lucide-react';
import {
  formatActivityMs,
  getActivityTotals,
  type ActivityMode,
  type LiveActivityState,
} from '../game/tracker';

function modeMeta(mode: ActivityMode): { label: string; color: string; dot: string } {
  switch (mode) {
    case 'focused':
      return { label: 'Focused', color: 'text-emerald-300', dot: 'bg-emerald-400' };
    case 'feed':
      return { label: 'In Feed', color: 'text-rose-300', dot: 'bg-rose-400' };
    case 'away':
      return { label: 'Tab Away', color: 'text-amber-300', dot: 'bg-amber-400' };
    case 'idle':
      return { label: 'Idle', color: 'text-slate-300', dot: 'bg-slate-400' };
  }
}

export function LiveActivityBar({
  activity,
  compact = false,
  onClickDetails,
}: {
  activity: LiveActivityState;
  compact?: boolean;
  onClickDetails?: () => void;
}) {
  const { totalMs, focusPct } = getActivityTotals(activity);
  const meta = modeMeta(activity.mode);

  const fPct = totalMs > 0 ? (activity.focusedMs / totalMs) * 100 : 100;
  const feedPct = totalMs > 0 ? (activity.feedMs / totalMs) * 100 : 0;
  const awayPct = totalMs > 0 ? (activity.awayMs / totalMs) * 100 : 0;
  const idlePct = totalMs > 0 ? (activity.idleMs / totalMs) * 100 : 0;

  if (compact) {
    return (
      <button
        type="button"
        onClick={onClickDetails}
        aria-label={`Live activity: ${meta.label}, ${focusPct}% focused today. Click for breakdown.`}
        className="pill-3d flex items-center gap-2 rounded-2xl px-3 py-1.5 text-left text-xs font-bold text-slate-100"
      >
        <span className={`h-2 w-2 rounded-full ${meta.dot} shrink-0`} />
        <span className={meta.color}>{meta.label}</span>
        <span className="font-mono text-slate-200 tabular-nums">{focusPct}%</span>
      </button>
    );
  }

  return (
    <section
      aria-label="Real-time session activity tracker"
      className="panel-3d w-full rounded-2xl p-3.5 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-sky-300" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-100">
            Live activity tracker
          </span>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full bg-slate-950/60 px-2.5 py-0.5 text-[11px] font-bold ${meta.color}`}>
          <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
          {meta.label} · {focusPct}% focused
        </span>
      </div>

      {/* Multi-segment real-time bar */}
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-950/80 ring-1 ring-white/10">
        {fPct > 0 && <div style={{ width: `${fPct}%` }} className="bg-emerald-400 transition-[width] duration-300" />}
        {feedPct > 0 && <div style={{ width: `${feedPct}%` }} className="bg-rose-400 transition-[width] duration-300" />}
        {awayPct > 0 && <div style={{ width: `${awayPct}%` }} className="bg-amber-400 transition-[width] duration-300" />}
        {idlePct > 0 && <div style={{ width: `${idlePct}%` }} className="bg-slate-500 transition-[width] duration-300" />}
      </div>

      {/* Ticking counters */}
      <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
        <div className="flex items-center gap-1.5 rounded-xl bg-slate-950/45 px-2.5 py-1.5">
          <Eye className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span className="text-slate-400">Focus</span>
          <span className="ml-auto font-mono font-bold text-emerald-200 tabular-nums">
            {formatActivityMs(activity.focusedMs)}
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl bg-slate-950/45 px-2.5 py-1.5">
          <Smartphone className="h-3.5 w-3.5 shrink-0 text-rose-400" />
          <span className="text-slate-400">Feed</span>
          <span className="ml-auto font-mono font-bold text-rose-200 tabular-nums">
            {formatActivityMs(activity.feedMs)}
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl bg-slate-950/45 px-2.5 py-1.5">
          <EyeOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span className="text-slate-400">Away</span>
          <span className="ml-auto font-mono font-bold text-amber-200 tabular-nums">
            {formatActivityMs(activity.awayMs)}
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl bg-slate-950/45 px-2.5 py-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="text-slate-400">Idle</span>
          <span className="ml-auto font-mono font-bold text-slate-200 tabular-nums">
            {formatActivityMs(activity.idleMs)}
          </span>
        </div>
      </div>

      <p className="text-[10px] leading-snug text-slate-400">
        Tracks tab visibility and in-app activity only ({activity.tabSwitches} tab {activity.tabSwitches === 1 ? 'switch' : 'switches'}, {activity.feedOpens} Feed {activity.feedOpens === 1 ? 'visit' : 'visits'}). Cannot see other apps or off-screen work.
      </p>
    </section>
  );
}
