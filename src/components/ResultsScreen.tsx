import { useMemo } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Lightbulb,
  Moon,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Target,
  Trophy,
} from 'lucide-react';
import { computeScoreSummary, formatDuration } from '../game/selectors';
import { simulateFocusedDay } from '../game/simulation';
import type { GameState } from '../game/types';
import { Confetti } from './Confetti';
import { TimelineRibbon } from './TimelineRibbon';

interface ResultsScreenProps {
  state: GameState;
  earnings: React.ReactNode;
  bestScore: number;
  isNewBest: boolean;
  onPlayAgain: () => void;
  onReturnHome: () => void;
}

export function ResultsScreen({
  state,
  earnings,
  bestScore,
  isNewBest,
  onPlayAgain,
  onReturnHome,
}: ResultsScreenProps) {
  const summary = useMemo(() => computeScoreSummary(state), [state]);
  const counterSim = useMemo(
    () => simulateFocusedDay(state.seed, state.demoMode, state.tasks),
    [state.seed, state.demoMode, state.tasks]
  );

  const isMaster = summary.rankId === 'attention_master';

  const rankBadgeStyle =
    summary.rankId === 'attention_master'
      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
      : summary.rankId === 'focus_fighter'
        ? 'border-sky-400/50 bg-sky-500/15 text-sky-300'
        : summary.rankId === 'recovering_scroller'
          ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
          : 'border-rose-400/50 bg-rose-500/15 text-rose-300';

  return (
    <main className="results subtle-scroll flex h-[100dvh] w-full justify-center overflow-y-auto bg-gradient-to-b from-[#080d18] via-[#0b1324] to-[#0f192d] px-4 py-5">
      {isMaster && <Confetti />}

      <div className="report relative z-10 w-full pb-6">
        {/* Header & Rank */}
        <header className="rounded-3xl border border-slate-700/70 bg-slate-900/75 p-5 text-center shadow-xl">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${rankBadgeStyle}`}
            >
              <Award className="h-3.5 w-3.5" />
              <span>{summary.rankLabel}</span>
            </span>
            {summary.sleptOnTime && (
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-300">
                <Moon className="h-3 w-3" />
                <span>Rested</span>
              </span>
            )}
          </div>

          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-50 tabular-nums sm:text-4xl">
            {summary.score} <span className="text-lg font-semibold text-slate-400">pts</span>
          </h1>
          <p className="mt-1 text-xs text-slate-300">{summary.rankDescription}</p>

          <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-slate-800/80 px-3 py-1 font-mono text-xs text-time">
            <Trophy className="h-3.5 w-3.5" />
            <span>Best: {bestScore}</span>
            {isNewBest && (
              <span className="rounded bg-time/20 px-1.5 py-0.5 text-[10px] font-bold text-time">
                NEW
              </span>
            )}
          </div>
        </header>

        {/* Two Timeline Ribbons */}
        <section className="space-y-4 rounded-3xl border border-slate-700/70 bg-slate-900/75 p-4 shadow-xl">
          <TimelineRibbon
            label="Your day"
            sublabel={`${summary.tasksCompleted}/${summary.totalTasks} tasks`}
            deadlines={state.tasks.map(t => t.deadlineMin)} segments={state.timeline}
          />
          <TimelineRibbon
            label="Focused player · simulated"
            sublabel={`${counterSim.tasksCompleted}/${summary.totalTasks} tasks`}
            deadlines={state.tasks.map(t => t.deadlineMin)} segments={counterSim.timeline}
          />

          <p className="text-xs text-slate-300">A simulated player uses the same seed and tasks and avoids the Feed. Real outcomes can vary.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
              <span>Work</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />
              <span>The Feed</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-300" />
              <span>Break</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-sky-400/70" />
              <span>Sleep</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-700" />
              <span>Idle</span>
            </span>
          </div>
        </section>

        {earnings}
        {/* Key Stats */}
        <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-done" />
              <span>Finished</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-slate-100 tabular-nums">
              {summary.tasksCompleted}/{summary.totalTasks}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <Smartphone className="h-3.5 w-3.5 text-coral" />
              <span>Time lost</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-coral tabular-nums">
              {formatDuration(summary.timeLostGameMin)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-focus" />
              <span>Resisted</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-focus tabular-nums">
              {summary.distractionsResisted}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <Flame className="h-3.5 w-3.5 text-amber-300" />
              <span>Top combo</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-amber-200 tabular-nums">
              {summary.longestStreak}
            </p>
          </div>
        </section>

        {/* Takeaway + Concrete Action */}
        <section className="space-y-3 rounded-3xl border border-slate-700/70 bg-slate-900/75 p-4">
          <div className="flex items-start gap-3">
            <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-time" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-time">
                {summary.takeawayTitle}
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-slate-200">
                {summary.takeawayText}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3">
            <Target className="mt-0.5 h-5 w-5 shrink-0 text-done" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-done">
                One action for tonight
              </p>
              <p className="mt-0.5 text-sm font-medium text-emerald-50">
                {summary.actionTonight}
              </p>
            </div>
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-emerald-400 px-5 text-sm font-bold text-slate-950 shadow-lg transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Play Again</span>
          </button>

          <button
            type="button"
            onClick={onReturnHome}
            className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/70 px-5 text-sm font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            <Clock className="h-4 w-4 text-time" />
            <span>Title</span>
          </button>
        </div>
      </div>
    </main>
  );
}
