import {
  Battery,
  BatteryLow,
  BookOpen,
  Brain,
  Briefcase,
  Bug,
  CheckCircle2,
  Clock,
  Coffee,
  Dumbbell,
  FileText,
  Flame,
  Hand,
  Pause,
  PhoneOff,
  Shield,
  Zap,
} from 'lucide-react';
import { BALANCE } from '../config/balance';
import {
  formatClock,
  getDayBand,
  getWorkSpeedMultiplier,
} from '../game/selectors';
import type { GameState, TaskState } from '../game/types';
import { NotificationStack } from './NotificationStack';
import { SoundToggle } from './SoundToggle';

interface DeskScreenProps {
  state: GameState;
  muted: boolean;
  onSelectTask: (id: TaskState['id']) => void;
  onHoldWorkChange: (holding: boolean) => void;
  onTwoMinuteStart: () => void;
  onFocusMode: () => void;
  onControlledBreak: () => void;
  onPhoneAway: () => void;
  onDismissNotification: (id: number) => void;
  onEnterFeed: (id: number) => void;
  onPause: () => void;
  onToggleMute: () => void;
}

function TaskIcon({ icon, className }: { icon: TaskState['icon']; className?: string }) {
  switch (icon) {
    case 'bug':
      return <Bug className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'file-text':
      return <FileText className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'dumbbell':
      return <Dumbbell className={className} />;
  }
}

export function DeskScreen({
  state,
  muted,
  onSelectTask,
  onHoldWorkChange,
  onTwoMinuteStart,
  onFocusMode,
  onControlledBreak,
  onPhoneAway,
  onDismissNotification,
  onEnterFeed,
  onPause,
  onToggleMute,
}: DeskScreenProps) {
  const band = getDayBand(state.gameMinutes);
  const focusModeOn = state.focusModeRemainingSec > 0;
  const phoneAwayOn = state.phoneAwayRemainingSec > 0;
  const onBreak = state.breakRemainingSec > 0;
  const refocusing = state.refocusRemainingSec > 0;
  const lowEnergy = state.energy < BALANCE.ENERGY_LOW_THRESHOLD;

  const selectedTask = state.selectedTaskId
    ? state.tasks.find((t) => t.id === state.selectedTaskId) ?? null
    : null;

  const speedMult = getWorkSpeedMultiplier(state);
  const distractionLevel = Math.min(
    1,
    state.notifications.length * 0.25 + state.feedEntries * 0.22
  );

  // Ambient lighting progression across the day
  const bgGradient = focusModeOn
    ? 'from-[#071324] via-[#091c31] to-[#081221]'
    : band === 'morning'
      ? 'from-[#0a1326] via-[#0f1c36] to-[#0d182e]'
      : band === 'afternoon'
        ? 'from-[#10162b] via-[#181f33] to-[#201f30]'
        : band === 'evening'
          ? 'from-[#131124] via-[#1d172c] to-[#26172a]'
          : 'from-[#060913] via-[#0a0f1d] to-[#111220]';

  // Coaching prompt (one at a time, cleared by doing it)
  let coachText: string | null = null;
  if (state.onboardingStep === 'pick_task') coachText = 'Pick a task';
  else if (state.onboardingStep === 'hold_work') coachText = 'Hold to work';
  else if (state.onboardingStep === 'dismiss_notif' && state.notifications.length > 0) {
    coachText = 'Dismiss it';
  }

  const canUseTwoMin =
    Boolean(selectedTask && !selectedTask.completed && !selectedTask.usedTwoMinuteStart) && !onBreak;
  const canUseFocus = state.focusModeCooldownSec <= 0 && !focusModeOn && !onBreak;
  const canUseBreak = state.breakCooldownSec <= 0 && !onBreak;
  const canUsePhoneAway = !state.phoneAwayUsed && !onBreak;

  const refocusPct = refocusing
    ? (1 - state.refocusRemainingSec / BALANCE.REFOCUS_DURATION_SEC) * 100
    : 100;

  return (
    <main
      className={`relative flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b ${bgGradient} transition-colors duration-700`}
    >
      {/* Subtle clutter glow when distractions win; calmed by Focus Mode */}
      {!focusModeOn && distractionLevel > 0.2 && (
        <div
          aria-hidden="true"
          style={{ opacity: distractionLevel * 0.45 }}
          className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500"
        >
          <div className="absolute -left-16 top-1/3 h-48 w-48 rounded-full bg-rose-500/20 blur-3xl anim-clutter" />
          <div className="absolute -right-12 bottom-1/4 h-56 w-56 rounded-full bg-amber-500/15 blur-3xl anim-clutter" />
        </div>
      )}

      {/* Calm cyan ring when Focus Mode is active */}
      {focusModeOn && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-sky-400/50 shadow-[inset_0_0_70px_rgba(56,189,248,0.14)]"
        />
      )}

      {/* Top HUD — Strictly ONLY clock, focus, energy, streak (+ mute & pause) */}
      <header className="relative z-20 flex shrink-0 flex-col gap-1 border-b border-slate-800/80 bg-[#091120]/85 px-3 py-1.5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:py-2">
        <div className="flex items-center justify-between gap-2 sm:contents">
          {/* Clock */}
          <div className="flex items-center gap-1.5 sm:order-1" aria-label={`Clock ${formatClock(state.gameMinutes)}`}>
            <Clock className="h-4 w-4 shrink-0 text-time" />
            <span className="font-mono text-sm font-bold text-time tabular-nums sm:text-base">
              {formatClock(state.gameMinutes)}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:order-3">
            <SoundToggle muted={muted} onToggle={onToggleMute} compact />
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900/70 text-slate-200 transition hover:border-slate-500 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 sm:order-2 sm:justify-center sm:gap-5">
          {/* Focus */}
          <div className="flex items-center gap-1.5" aria-label={`Focus ${Math.round(state.focus)} percent`}>
            <Brain className="h-3.5 w-3.5 shrink-0 text-focus" />
            <div className="h-2 w-14 overflow-hidden rounded-full bg-slate-800 sm:w-20">
              <div
                style={{ width: `${state.focus}%` }}
                className="h-full bg-focus transition-[width] duration-100"
              />
            </div>
            <span className="font-mono text-[11px] font-semibold text-focus tabular-nums">
              {Math.round(state.focus)}
            </span>
          </div>

          {/* Energy */}
          <div className="flex items-center gap-1.5" aria-label={`Energy ${Math.round(state.energy)} percent`}>
            {lowEnergy ? (
              <BatteryLow className="h-3.5 w-3.5 shrink-0 text-coral" />
            ) : (
              <Battery className="h-3.5 w-3.5 shrink-0 text-done" />
            )}
            <div className="h-2 w-14 overflow-hidden rounded-full bg-slate-800 sm:w-20">
              <div
                style={{ width: `${state.energy}%` }}
                className={`h-full transition-[width] duration-100 ${
                  lowEnergy ? 'bg-coral' : 'bg-done'
                }`}
              />
            </div>
            <span
              className={`font-mono text-[11px] font-semibold tabular-nums ${
                lowEnergy ? 'text-coral' : 'text-done'
              }`}
            >
              {Math.round(state.energy)}
            </span>
          </div>

          {/* Streak */}
          <div className="flex items-center gap-1" aria-label={`Streak ${state.streak}`}>
            <Flame className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span className="font-mono text-xs font-bold text-amber-200 tabular-nums">
              {state.streak}
            </span>
          </div>
        </div>
      </header>

      {/* Main center desk area */}
      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col justify-between gap-2 px-3 py-2">
        {/* Contextual coaching OR active status pill */}
        <div className="flex h-7 shrink-0 items-center justify-center">
          {onBreak ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-done/40 bg-done/15 px-3 py-0.5 text-xs font-semibold text-done">
              <Coffee className="h-3.5 w-3.5" />
              <span>Breathing… ({state.breakRemainingSec.toFixed(1)}s)</span>
            </div>
          ) : focusModeOn ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-focus/45 bg-focus/15 px-3 py-0.5 text-xs font-semibold text-focus">
              <Shield className="h-3.5 w-3.5" />
              <span>Focus Mode · {Math.ceil(state.focusModeRemainingSec)}s · 1.3×</span>
            </div>
          ) : phoneAwayOn ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-400/40 bg-slate-800/90 px-3 py-0.5 text-xs font-semibold text-slate-100">
              <PhoneOff className="h-3.5 w-3.5 text-done" />
              <span>Phone away · {Math.ceil(state.phoneAwayRemainingSec)}s silence</span>
            </div>
          ) : state.toastMessage ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/90 px-3 py-0.5 text-xs font-medium text-slate-100">
              <span>{state.toastMessage}</span>
            </div>
          ) : coachText ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-time/45 bg-time/15 px-3 py-0.5 text-xs font-bold text-time anim-pulse-soft">
              <span>{coachText}</span>
            </div>
          ) : lowEnergy ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-coral/40 bg-coral/15 px-3 py-0.5 text-[11px] font-semibold text-coral">
              <BatteryLow className="h-3.5 w-3.5" />
              <span>Low energy — speed halved</span>
            </div>
          ) : null}
        </div>

        {/* Task list */}
        <section
          aria-label="Today's tasks"
          className="flex min-h-0 flex-1 flex-col justify-center gap-1.5"
        >
          {state.tasks.map((task) => {
            const isSelected = state.selectedTaskId === task.id;
            const pct = Math.round(task.progress * 100);
            const late = !task.completed && task.missed;

            return (
              <button
                key={task.id}
                type="button"
                disabled={task.completed}
                onClick={() => onSelectTask(task.id)}
                className={`group relative flex min-h-[48px] w-full flex-col justify-center overflow-hidden rounded-xl border px-3 py-1.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  task.completed
                    ? 'border-done/30 bg-emerald-950/25 opacity-75'
                    : isSelected
                      ? 'border-sky-400 bg-sky-950/45 shadow-md shadow-sky-950/40'
                      : late
                        ? 'border-rose-500/35 bg-rose-950/20 hover:border-rose-400/60'
                        : 'border-slate-700/70 bg-slate-900/65 hover:border-slate-500'
                }`}
              >
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    {task.completed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-done" />
                    ) : (
                      <TaskIcon
                        icon={task.icon}
                        className={`h-4 w-4 shrink-0 ${
                          isSelected ? 'text-sky-300' : late ? 'text-coral' : 'text-slate-400'
                        }`}
                      />
                    )}
                    <div className="min-w-0">
                      <span
                        className={`block truncate text-xs font-bold sm:text-sm ${
                          task.completed
                            ? 'text-emerald-200 line-through'
                            : late
                              ? 'text-rose-200 line-through decoration-rose-400/80'
                              : 'text-slate-100'
                        }`}
                      >
                        {task.title}
                      </span>
                      <span className="block truncate text-[10px] text-slate-400">
                        Step 1: {task.firstStep}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-slate-300 tabular-nums">
                      {pct}%
                    </span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        task.completed
                          ? 'bg-done/15 text-done'
                          : late
                            ? 'bg-coral/20 text-coral'
                            : 'bg-slate-800 text-time'
                      }`}
                    >
                      {task.completed ? 'Done' : task.deadlineLabel}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full transition-[width] duration-75 ${
                      task.completed
                        ? 'bg-done'
                        : late
                          ? 'bg-coral'
                          : isSelected
                            ? 'bg-sky-400'
                            : 'bg-slate-500'
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </section>

        {/* Bottom Dock: Protected from Notifications */}
        <div className="relative z-30 shrink-0 space-y-2 pb-1">
          {/* Abilities 1-4 */}
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              disabled={!canUseTwoMin}
              onClick={onTwoMinuteStart}
              aria-label="1: Two-Minute Start (+15%)"
              className={`flex min-h-[50px] flex-col items-center justify-center rounded-xl border px-1 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-time ${
                canUseTwoMin
                  ? 'border-time/45 bg-time/10 text-amber-100 hover:bg-time/20'
                  : 'border-slate-800 bg-slate-900/50 text-slate-500 opacity-60'
              }`}
            >
              <div className="flex items-center gap-1">
                <kbd className="font-mono text-[10px] font-bold text-time">1</kbd>
                <Zap className="h-3.5 w-3.5 text-time" />
              </div>
              <span className="mt-0.5 text-[10px] font-semibold leading-tight">
                {selectedTask && selectedTask.usedTwoMinuteStart ? 'Used' : '+15%'}
              </span>
            </button>

            <button
              type="button"
              disabled={!canUseFocus}
              onClick={onFocusMode}
              aria-label="2: Focus Mode (10s calm, 1.3x speed)"
              className={`flex min-h-[50px] flex-col items-center justify-center rounded-xl border px-1 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus ${
                focusModeOn
                  ? 'border-focus bg-focus/25 text-sky-100'
                  : canUseFocus
                    ? 'border-focus/45 bg-focus/10 text-sky-100 hover:bg-focus/20'
                    : 'border-slate-800 bg-slate-900/50 text-slate-500 opacity-60'
              }`}
            >
              <div className="flex items-center gap-1">
                <kbd className="font-mono text-[10px] font-bold text-focus">2</kbd>
                <Shield className="h-3.5 w-3.5 text-focus" />
              </div>
              <span className="mt-0.5 font-mono text-[10px] font-semibold leading-tight">
                {focusModeOn
                  ? `${Math.ceil(state.focusModeRemainingSec)}s`
                  : state.focusModeCooldownSec > 0
                    ? `${Math.ceil(state.focusModeCooldownSec)}s`
                    : 'Focus'}
              </span>
            </button>

            <button
              type="button"
              disabled={!canUseBreak}
              onClick={onControlledBreak}
              aria-label="3: Controlled Break (+25 energy, -30 min)"
              className={`flex min-h-[50px] flex-col items-center justify-center rounded-xl border px-1 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-done ${
                canUseBreak
                  ? 'border-done/45 bg-done/10 text-emerald-100 hover:bg-done/20'
                  : 'border-slate-800 bg-slate-900/50 text-slate-500 opacity-60'
              }`}
            >
              <div className="flex items-center gap-1">
                <kbd className="font-mono text-[10px] font-bold text-done">3</kbd>
                <Coffee className="h-3.5 w-3.5 text-done" />
              </div>
              <span className="mt-0.5 font-mono text-[10px] font-semibold leading-tight">
                {state.breakCooldownSec > 0 ? `${Math.ceil(state.breakCooldownSec)}s` : '−30m'}
              </span>
            </button>

            <button
              type="button"
              disabled={!canUsePhoneAway}
              onClick={onPhoneAway}
              aria-label="4: Phone Away (clears all, 20s silence)"
              className={`flex min-h-[50px] flex-col items-center justify-center rounded-xl border px-1 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-300 ${
                phoneAwayOn
                  ? 'border-slate-300 bg-slate-700/80 text-white'
                  : canUsePhoneAway
                    ? 'border-slate-500/70 bg-slate-800/80 text-slate-100 hover:bg-slate-700'
                    : 'border-slate-800 bg-slate-900/50 text-slate-500 opacity-50'
              }`}
            >
              <div className="flex items-center gap-1">
                <kbd className="font-mono text-[10px] font-bold text-slate-200">4</kbd>
                <PhoneOff className="h-3.5 w-3.5 text-slate-200" />
              </div>
              <span className="mt-0.5 font-mono text-[10px] font-semibold leading-tight">
                {phoneAwayOn
                  ? `${Math.ceil(state.phoneAwayRemainingSec)}s`
                  : state.phoneAwayUsed
                    ? 'Used'
                    : 'Away'}
              </span>
            </button>
          </div>

          {/* Large Hold-to-Work button (never covered by notifications) */}
          <button
            type="button"
            disabled={!selectedTask || onBreak}
            onPointerDown={() => onHoldWorkChange(true)}
            onPointerUp={() => onHoldWorkChange(false)}
            onPointerLeave={() => onHoldWorkChange(false)}
            onPointerCancel={() => onHoldWorkChange(false)}
            onContextMenu={(e) => e.preventDefault()}
            className={`hold-button relative flex min-h-[62px] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border px-4 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-done ${
              !selectedTask || onBreak
                ? 'border-slate-800 bg-slate-900/60 text-slate-500'
                : state.isHoldingWork && !refocusing
                  ? 'border-emerald-300 bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/25'
                  : 'border-emerald-400/50 bg-gradient-to-r from-emerald-500/25 to-sky-500/25 text-slate-50 hover:from-emerald-500/35 hover:to-sky-500/35'
            }`}
          >
            {refocusing && (
              <span
                aria-hidden="true"
                style={{ width: `${refocusPct}%` }}
                className="absolute inset-y-0 left-0 bg-amber-400/25 transition-[width] duration-75"
              />
            )}

            <span className="relative z-10 flex items-center gap-2 text-base font-extrabold tracking-tight">
              <Hand className="h-5 w-5" />
              {onBreak
                ? 'Taking a break…'
                : !selectedTask
                  ? 'Select a task above'
                  : refocusing
                    ? `Refocusing… (${state.refocusRemainingSec.toFixed(1)}s)`
                    : state.isHoldingWork
                      ? `Working · ${speedMult.toFixed(2)}×`
                      : 'Hold to Work'}
            </span>
            <span
              className={`relative z-10 text-[11px] font-medium ${
                state.isHoldingWork && !refocusing ? 'text-emerald-950' : 'text-slate-300'
              }`}
            >
              {selectedTask
                ? `${selectedTask.title} · Space`
                : 'Hold button or Spacebar'}
            </span>
          </button>
        </div>
      </div>

      {/* Notifications live safely between header and bottom dock */}
      <NotificationStack
        notifications={state.notifications}
        onDismiss={onDismissNotification}
        onEnterFeed={onEnterFeed}
      />
    </main>
  );
}
