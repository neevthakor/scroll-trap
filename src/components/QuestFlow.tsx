import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Square,
  Target,
} from 'lucide-react';
import { rewards } from '../config/rewards';
import {
  formatCountdown,
  formatQuestDuration,
  getOutcomeFeedback,
  pauseActiveQuest,
  QUEST_DISTRACTION_OPTIONS,
  QUEST_DURATIONS,
  QUEST_LIMITS,
  resumeActiveQuest,
  startActiveQuest,
  syncActiveQuest,
  validateQuestDraft,
  type ActiveQuest,
  type QuestDistraction,
  type QuestDurationMin,
  type QuestOutcome,
} from '../game/quest';
import type { QuestRewardReceipt } from '../game/progress';
import { Dialog } from './Dialog';
import { LiveActivityBar } from './LiveActivityBar';
import { Coin } from './Progress';
import { SoundToggle } from './SoundToggle';
import { TiltCard } from './TiltCard';
import type { LiveActivityState } from '../game/tracker';

export interface CompletedQuestSummary {
  task: string;
  firstStep: string;
  plannedMin: number;
  actualMs: number;
  outcome: QuestOutcome;
  distraction: QuestDistraction | null;
  receipt: QuestRewardReceipt;
}

interface QuestFlowProps {
  activeQuest: ActiveQuest | null;
  completedSummary: CompletedQuestSummary | null;
  activity: LiveActivityState;
  demoMode: boolean;
  muted: boolean;
  storageAvailable: boolean;
  onUpdateActiveQuest: (next: ActiveQuest | null) => void;
  onSubmitCheckIn: (
    quest: ActiveQuest,
    outcome: QuestOutcome,
    distraction: QuestDistraction | null
  ) => void;
  onStartAnother: () => void;
  onBackHome: () => void;
  onToggleMute: () => void;
}

export function QuestFlow({
  activeQuest,
  completedSummary,
  activity,
  demoMode,
  muted,
  storageAvailable,
  onUpdateActiveQuest,
  onSubmitCheckIn,
  onStartAnother,
  onBackHome,
  onToggleMute,
}: QuestFlowProps) {
  const [taskInput, setTaskInput] = useState('');
  const [stepInput, setStepInput] = useState('');
  const [durationMin, setDurationMin] = useState<QuestDurationMin>(5);
  const [showErrors, setShowErrors] = useState(false);

  const [confirmEarlyExit, setConfirmEarlyExit] = useState(false);
  const [selectedOutcome, setSelectedOutcome] = useState<QuestOutcome>('completed');
  const [selectedDistraction, setSelectedDistraction] = useState<QuestDistraction | null>(null);

  // Tick timestamp-based timer safely while running (even after tab backgrounding/reload)
  useEffect(() => {
    if (!activeQuest || activeQuest.status !== 'running') return;
    const tick = () => {
      const synced = syncActiveQuest(activeQuest, Date.now());
      if (
        synced.remainingMs !== activeQuest.remainingMs ||
        synced.status !== activeQuest.status ||
        synced.clockWarning !== activeQuest.clockWarning
      ) {
        onUpdateActiveQuest(synced);
      }
    };
    const timer = window.setInterval(tick, 250);
    const onVis = () => tick();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [activeQuest, onUpdateActiveQuest]);

  // Completed Result View
  if (completedSummary) {
    const feedback = getOutcomeFeedback(completedSummary.outcome);
    return (
      <main className="results subtle-scroll flex min-h-[100dvh] w-full justify-center px-4 pt-5 pb-10">
        <div className="w-full max-w-md space-y-4 sm:my-auto">
          <section className="rounded-3xl border border-slate-700/70 bg-[#0e2239eb] p-5 shadow-2xl space-y-4">
            <div className="text-center space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-done">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Self-reported check-in saved</span>
              </span>
              <h1 className="pt-1 font-display text-3xl text-slate-50">
                {completedSummary.outcome === 'early_exit' ? 'Session ended early' : 'Focus Quest complete'}
              </h1>
              <p className="text-sm text-slate-300">{feedback.message}</p>
            </div>

            <div className="rounded-2xl border border-slate-700/70 bg-slate-900/70 p-3.5 space-y-1">
              <p className="text-sm font-bold text-white">{completedSummary.task}</p>
              <p className="text-xs text-slate-300">First step: {completedSummary.firstStep}</p>
              <div className="pt-2 flex flex-wrap justify-between gap-2 border-t border-slate-800 text-xs font-mono text-slate-300">
                <span>Planned: {completedSummary.plannedMin}m</span>
                <span>Actual: {formatQuestDuration(completedSummary.actualMs)}</span>
                <span className="text-sky-300">{feedback.label}</span>
              </div>
            </div>

            {/* Reward Receipt */}
            <div className="rounded-2xl border border-amber-300/30 bg-amber-500/10 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-extrabold text-time">
                  <Coin /> +{completedSummary.receipt.totalCoins} Focus Coins
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-emerald-300">
                  <Flame className="h-3.5 w-3.5 text-amber-300" />
                  Focus Quest streak: {completedSummary.receipt.newQuestStreak}d
                </span>
              </div>

              {completedSummary.receipt.lines.length > 0 ? (
                <ul className="space-y-1 text-xs text-slate-200">
                  {completedSummary.receipt.lines.map((line) => (
                    <li key={line.name} className="flex justify-between">
                      <span>{line.name}</span>
                      <span className="font-mono text-time">+{line.coins}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-300">
                  {completedSummary.receipt.alreadyAwarded
                    ? 'Reward already recorded for this session.'
                    : 'Ended before timer finished—recorded honestly without the timed quest reward.'}
                </p>
              )}

              {completedSummary.receipt.streakReset && (
                <p className="text-xs text-emerald-200">
                  Welcome back—missed days happen. Today starts a fresh streak.
                </p>
              )}
            </div>

            <p className="text-center text-[11px] text-slate-400">
              Outcomes are self-reported. Scroll Trap cannot verify what happened away from the screen.
            </p>

            <LiveActivityBar activity={activity} />

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onStartAnother}
                className="primary w-full min-h-[50px] text-base"
              >
                <RotateCcw size={18} />
                <span>Start Another Quest</span>
              </button>
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-700 bg-slate-900/60 text-sm font-semibold text-slate-200 hover:bg-slate-800"
              >
                Back to Home
              </button>
            </div>
          </section>
        </div>
      </main>
    );
  }

  // Check-In View (timer reached zero)
  if (activeQuest && activeQuest.status === 'checkin') {
    return (
      <main className="results subtle-scroll flex min-h-[100dvh] w-full justify-center px-4 pt-5 pb-10">
        <div className="w-full max-w-md sm:my-auto">
          <section className="rounded-3xl border border-slate-700/70 bg-[#0e2239eb] p-5 shadow-2xl space-y-4">
            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-200">
                Self-reported check-in
              </span>
              <h1 className="mt-2 font-display text-3xl text-slate-50">
                Did you complete your first step?
              </h1>
              <p className="mt-1 text-sm text-slate-200">
                <strong className="text-white">{activeQuest.task}</strong> — {activeQuest.firstStep}
              </p>
            </div>

            <div className="space-y-2" role="radiogroup" aria-label="First step outcome">
              {(
                [
                  { id: 'completed', label: 'Yes, I completed it', hint: `+${rewards.questSession + rewards.questCompletedBonus} coins total` },
                  { id: 'progress', label: 'I made some progress', hint: `+${rewards.questSession + rewards.questProgressBonus} coins total` },
                  { id: 'not_yet', label: 'Not yet', hint: `+${rewards.questSession} coins for showing up honestly` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selectedOutcome === opt.id}
                  onClick={() => setSelectedOutcome(opt.id)}
                  className={`flex min-h-[52px] w-full items-center justify-between gap-2 rounded-2xl border px-4 py-2 text-left transition ${
                    selectedOutcome === opt.id
                      ? 'border-emerald-300 bg-emerald-500/20 text-white'
                      : 'border-slate-700 bg-slate-900/65 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <span className="text-sm font-bold">{opt.label}</span>
                  <span className="font-mono text-[11px] text-time">{opt.hint}</span>
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                What distracted you? <span className="font-normal text-slate-400">(optional)</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUEST_DISTRACTION_OPTIONS.map((opt) => {
                  const active = selectedDistraction === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedDistraction(active ? null : opt.id)}
                      className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold transition ${
                        active
                          ? 'border-sky-300 bg-sky-500/25 text-sky-50'
                          : 'border-slate-700 bg-slate-900/65 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              All responses are self-reported. There is no penalty for answering &ldquo;Not yet.&rdquo;
            </p>

            <button
              type="button"
              onClick={() => onSubmitCheckIn(activeQuest, selectedOutcome, selectedDistraction)}
              className="primary w-full min-h-[50px] text-base"
            >
              Submit check-in
            </button>
          </section>
        </div>
      </main>
    );
  }

  // Active Countdown Session
  if (activeQuest) {
    const paused = activeQuest.status === 'paused';
    const pct = Math.min(100, Math.round((activeQuest.elapsedMs / activeQuest.durationMs) * 100));

    return (
      <main className="flex min-h-[100dvh] w-full flex-col px-4 py-4">
        <header className="relative z-20 mx-auto flex w-full max-w-2xl shrink-0 items-center justify-between py-1">
          <button
            type="button"
            onClick={onBackHome}
            className="pill-3d inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Home</span>
          </button>
          <SoundToggle muted={muted} onToggle={onToggleMute} compact />
        </header>

        <section className="mx-auto my-auto flex w-full max-w-md flex-col items-center py-6 text-center gap-5">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-widest text-done">
              Real Focus Quest · {activeQuest.durationMin} min
            </p>
            <h1 className="text-2xl font-extrabold text-slate-50 sm:text-3xl">
              {activeQuest.task}
            </h1>
            <p className="text-sm font-medium text-sky-200">
              First step: {activeQuest.firstStep}
            </p>
          </div>

          <TiltCard intensity={4} className="w-full">
          <div
            role="timer"
            aria-live="polite"
            aria-label={`${formatCountdown(activeQuest.remainingMs)} remaining`}
            className="panel-3d w-full rounded-3xl px-6 py-8"
          >
            <p className="font-mono text-6xl font-black tracking-tight text-slate-50 tabular-nums sm:text-7xl">
              {formatCountdown(activeQuest.remainingMs)}
            </p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-slate-300">
              {paused ? 'Paused' : 'Put your phone away and work on your first step.'}
            </p>
            <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-slate-950/80 ring-1 ring-white/10">
              <div
                className="h-full bg-emerald-400 transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          </TiltCard>

          {activeQuest.clockWarning && (
            <p className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Device clock changed — paused elapsed jump to keep timer accurate.</span>
            </p>
          )}

          {!storageAvailable && (
            <p className="text-xs text-amber-200">
              Browser storage is unavailable. Keep this tab open until your session ends.
            </p>
          )}

          <div className="flex w-full flex-col gap-2.5">
            <button
              type="button"
              onClick={() =>
                onUpdateActiveQuest(
                  paused ? resumeActiveQuest(activeQuest) : pauseActiveQuest(activeQuest)
                )
              }
              className="primary w-full min-h-[52px] text-base"
            >
              {paused ? <Play fill="currentColor" size={19} /> : <Pause size={19} />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmEarlyExit(true)}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/65 text-sm font-semibold text-slate-300 hover:border-rose-400/50 hover:text-rose-200"
            >
              <Square className="h-3.5 w-3.5" />
              <span>End session early</span>
            </button>
          </div>
        </section>

        {confirmEarlyExit && (
          <Dialog title="End session early?" onClose={() => setConfirmEarlyExit(false)}>
            <header>
              <h2>End session early?</h2>
            </header>
            <p className="text-sm text-slate-200">
              You have worked for <strong>{formatQuestDuration(activeQuest.elapsedMs)}</strong>. Ending early records your attempt honestly without marking the quest complete or awarding Focus Coins.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setConfirmEarlyExit(false)}
                className="primary w-full min-h-[46px] text-sm"
              >
                Keep going
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmEarlyExit(false);
                  onSubmitCheckIn(activeQuest, 'early_exit', null);
                }}
                className="min-h-[44px] w-full rounded-xl border border-rose-400/40 bg-rose-500/15 text-sm font-bold text-rose-200 hover:bg-rose-500/25"
              >
                End early honestly
              </button>
            </div>
          </Dialog>
        )}
      </main>
    );
  }

  // Quest Setup Form
  const validation = validateQuestDraft(taskInput, stepInput);

  return (
    <main className="flex min-h-[100dvh] w-full flex-col px-4 pt-4 pb-10">
      <div className="mx-auto w-full max-w-md space-y-4 sm:my-auto">
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackHome}
            className="pill-3d inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Home</span>
          </button>
          <SoundToggle muted={muted} onToggle={onToggleMute} compact />
        </header>

        <TiltCard intensity={4}>
        <section className="panel-3d rounded-3xl p-5 space-y-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-done">
              <Target className="h-3.5 w-3.5" />
              <span>Real Focus Quest</span>
            </p>
            <h1 className="mt-1 font-display text-3xl text-slate-50">One small real step</h1>
            <p className="mt-1 text-xs text-slate-300">
              No login required. Your task stays locally in this browser.
            </p>
          </div>

          <form
            noValidate
            className="space-y-3.5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!validation.valid) {
                setShowErrors(true);
                return;
              }
              onUpdateActiveQuest(
                startActiveQuest(validation.cleanTask, validation.cleanStep, durationMin)
              );
            }}
          >
            <div>
              <label htmlFor="quest-task" className="block text-sm font-bold text-slate-100">
                What do you want to work on?
              </label>
              <input
                id="quest-task"
                type="text"
                value={taskInput}
                maxLength={QUEST_LIMITS.TITLE_MAX}
                placeholder="e.g. Finish internship assignment"
                onChange={(e) => setTaskInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-600/80 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-300 focus:outline-none"
              />
              {showErrors && validation.taskError && (
                <p role="alert" className="mt-1 text-xs font-semibold text-coral">
                  {validation.taskError}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="quest-step" className="block text-sm font-bold text-slate-100">
                What is the smallest first step?
              </label>
              <input
                id="quest-step"
                type="text"
                value={stepInput}
                maxLength={QUEST_LIMITS.STEP_MAX}
                placeholder="e.g. Open the dataset and inspect the first five rows"
                onChange={(e) => setStepInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-600/80 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-300 focus:outline-none"
              />
              {showErrors && validation.stepError && (
                <p role="alert" className="mt-1 text-xs font-semibold text-coral">
                  {validation.stepError}
                </p>
              )}
            </div>

            <div>
              <span className="block text-sm font-bold text-slate-100">How long?</span>
              <div className="mt-1.5 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Quest duration">
                {QUEST_DURATIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    role="radio"
                    aria-checked={durationMin === mins}
                    onClick={() => setDurationMin(mins)}
                    className={`min-h-[46px] rounded-xl border font-mono text-sm font-bold transition ${
                      durationMin === mins
                        ? 'border-emerald-300 bg-emerald-400/25 text-emerald-50'
                        : 'border-slate-700 bg-slate-900/65 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="btn-3d-primary w-full text-base">
              <Play fill="currentColor" size={19} />
              <span>Start Focus Quest</span>
            </button>

            {demoMode && (
              <button
                type="button"
                onClick={() => {
                  const preview = startActiveQuest(
                    validation.cleanTask || 'Demo task preview',
                    validation.cleanStep || 'Open your file and check line 1',
                    2
                  );
                  onUpdateActiveQuest({
                    ...preview,
                    id: `demo_${preview.id}`,
                    remainingMs: 15_000,
                    durationMs: 15_000,
                    elapsedMs: 0,
                  });
                }}
                className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border border-amber-400/50 bg-amber-500/15 text-xs font-bold text-time hover:bg-amber-500/25"
              >
                Demo preview (15s timer · no coins or streak)
              </button>
            )}

            <p className="text-center text-[11px] text-slate-400">
              Finish the timer + honest check-in to earn +{rewards.questSession} coins (+{rewards.questProgressBonus} progress / +{rewards.questCompletedBonus} completed). Check-ins are self-reported.
            </p>
          </form>
        </section>
        </TiltCard>
      </div>
    </main>
  );
}
