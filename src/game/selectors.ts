import { BALANCE } from '../config/balance';
import type { DayBand, GameState, RankId, ScoreSummary, TriggerId } from './types';

export function getDayBand(gameMinutes: number): DayBand {
  if (gameMinutes < BALANCE.MORNING_END_MIN) return 'morning';
  if (gameMinutes < BALANCE.AFTERNOON_END_MIN) return 'afternoon';
  if (gameMinutes < 22 * 60) return 'evening';
  return 'night';
}

export function getDayBandLabel(band: DayBand): string {
  switch (band) {
    case 'morning':
      return 'Morning';
    case 'afternoon':
      return 'Afternoon';
    case 'evening':
      return 'Dusk';
    case 'night':
      return 'Night';
  }
}

export function getGameMinPerSec(state: Pick<GameState, 'dayDurationSec'>): number {
  return BALANCE.DAY_TOTAL_GAME_MIN / state.dayDurationSec;
}

export function getRemainingRealSec(state: Pick<GameState, 'gameMinutes' | 'dayDurationSec'>): number {
  const remainingMin = Math.max(0, BALANCE.DAY_END_MIN - state.gameMinutes);
  return remainingMin / getGameMinPerSec(state);
}

export function formatClock(gameMinutes: number): string {
  const clamped = Math.max(0, Math.min(BALANCE.DAY_END_MIN, Math.floor(gameMinutes)));
  if (clamped >= 24 * 60) return '12:00 AM';
  const totalHours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  const period = totalHours >= 12 ? 'PM' : 'AM';
  const hour12 = totalHours % 12 === 0 ? 12 : totalHours % 12;
  return `${hour12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function formatDuration(gameMinutes: number): string {
  const rounded = Math.max(0, Math.round(gameMinutes));
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function getFocusSpeedMultiplier(focus: number): number {
  return BALANCE.FOCUS_SPEED_BASE + Math.max(0, Math.min(100, focus)) / BALANCE.FOCUS_SPEED_DIVISOR;
}

export function getDismissHoldSec(focus: number): number {
  const clamped = Math.max(0, Math.min(100, focus));
  const fatigue = 1 - clamped / 100;
  return (
    BALANCE.DISMISS_HOLD_MIN_SEC +
    fatigue * (BALANCE.DISMISS_HOLD_MAX_SEC - BALANCE.DISMISS_HOLD_MIN_SEC)
  );
}

export function isTemptingState(energy: number, focus: number): boolean {
  return (
    energy < BALANCE.FEED_TEMPT_ENERGY_THRESHOLD ||
    focus < BALANCE.FEED_TEMPT_FOCUS_THRESHOLD
  );
}

export function getWorkSpeedMultiplier(state: GameState): number {
  let mult = getFocusSpeedMultiplier(state.focus);
  if (state.energy < BALANCE.ENERGY_LOW_THRESHOLD) {
    mult *= BALANCE.ENERGY_LOW_SPEED_MULT;
  }
  if (state.focusModeRemainingSec > 0) {
    mult *= BALANCE.FOCUS_MODE_SPEED_MULT;
  }
  return mult;
}

export function getBuzzingCount(state: GameState): number {
  return state.notifications.reduce((sum, n) => sum + (n.buzzing ? 1 : 0), 0);
}

export function computeRank(
  score: number,
  importantMissed = 0
): {
  rankId: RankId;
  rankLabel: string;
  rankDescription: string;
} {
  if (score >= BALANCE.RANK_MASTER_MIN && importantMissed === 0) {
    return {
      rankId: 'attention_master',
      rankLabel: 'Attention Master',
      rankDescription: 'You guarded your hours and read what actually mattered.',
    };
  }
  if (score >= BALANCE.RANK_FIGHTER_MIN) {
    return {
      rankId: 'focus_fighter',
      rankLabel: 'Focus Fighter',
      rankDescription:
        importantMissed > 0
          ? 'Strong focus, but blindly clearing alerts missed key updates.'
          : 'Distractions hit hard, but you kept taking the wheel back.',
    };
  }
  if (score >= BALANCE.RANK_RECOVERING_MIN) {
    return {
      rankId: 'recovering_scroller',
      rankLabel: 'Recovering Scroller',
      rankDescription: 'You felt the pull of the feed and started pushing back.',
    };
  }
  return {
    rankId: 'feed_captive',
    rankLabel: 'Feed Captive',
    rankDescription: 'Five minutes turned into a whole day — classic trap.',
  };
}

export function pickTakeaway(state: GameState, tasksCompleted: number): { title: string; text: string } {
  if (state.importantMissed >= 1) {
    return {
      title: 'Read Before Dismissing',
      text: `You missed ${state.importantMissed} important ${state.importantMissed === 1 ? 'update' : 'updates'} by clearing alerts blindly. Blocking everything has a cost too.`,
    };
  }
  if (state.feedOfferEntries >= 1) {
    return {
      title: 'The Honest-Looking Trap',
      text: 'The "quick break" gave instant relief, then quietly charged hours at 4× speed.',
    };
  }
  if (state.feedEntries >= 2 || state.feedReboundEntries >= 1) {
    return {
      title: 'The Feed Chain',
      text: 'The problem was not one notification. It was the chain that followed.',
    };
  }
  if (state.taskSwitches >= BALANCE.TAKEAWAY_MANY_SWITCHES) {
    return {
      title: 'Context Switching Tax',
      text: 'Jumping between tasks cost you two seconds of refocusing every time. Finish one small step before moving on.',
    };
  }
  if (state.breaksTaken >= BALANCE.TAKEAWAY_MANY_BREAKS) {
    return {
      title: 'Too Many Breaks',
      text: 'Planned breaks recharge energy, but stacking too many quietly drains the hours left for real work.',
    };
  }
  if (tasksCompleted >= BALANCE.TAKEAWAY_GOOD_FOCUS_TASKS && state.feedEntries === 0) {
    return {
      title: 'Protected Attention',
      text: 'You handled what mattered and never opened the Feed once.',
    };
  }
  if (state.feedEntries === 1) {
    return {
      title: 'The Five-Minute Illusion',
      text: 'One "quick check" hid the clock and quietly swallowed a huge slice of your day.',
    };
  }
  return {
    title: 'Small Starts Win',
    text: 'Momentum beats willpower. Lower the friction to start, and read real messages before shutting down distractions.',
  };
}

export function suggestTrigger(state: GameState): TriggerId {
  if (state.finalDecisionChoice === 'episode') return 'bedtime';
  if (state.importantMissed > 0 || state.notificationsIgnoredToBuzz >= 2) return 'stress';
  if (state.taskSwitches >= 3) return 'hard_task';
  return 'boredom';
}

export function computeScoreSummary(state: GameState): ScoreSummary {
  const tasksCompleted = state.tasks.filter((t) => t.completed).length;
  const tasksOnTime = state.tasks.filter(
    (t) => t.completed && t.completedAtMin !== null && t.completedAtMin <= t.deadlineMin
  ).length;
  const sleptOnTime = state.finalDecisionChoice === 'sleep';

  const tasksPts = tasksCompleted * BALANCE.SCORE_TASK_COMPLETED;
  const onTimeBonus = tasksOnTime * BALANCE.SCORE_TASK_ON_TIME_BONUS;
  const importantHandledPts = state.importantHandled * BALANCE.SCORE_IMPORTANT_HANDLED;
  const importantMissedPenalty = state.importantMissed * BALANCE.SCORE_IMPORTANT_MISSED_PENALTY;
  const sleepBonus = sleptOnTime ? BALANCE.SCORE_SLEEP_BONUS : 0;

  const feedPenalty = Math.round(
    state.totalFeedGameMin * BALANCE.SCORE_FEED_MINUTE_PENALTY +
      state.feedEntries * BALANCE.SCORE_FEED_ENTRY_PENALTY
  );
  const switchPenalty = state.taskSwitches * BALANCE.SCORE_TASK_SWITCH_PENALTY;
  const episodePenalty =
    state.finalDecisionChoice === 'episode' ? BALANCE.SCORE_ONE_MORE_EPISODE_PENALTY : 0;

  const rawScore =
    tasksPts +
    onTimeBonus +
    importantHandledPts +
    sleepBonus -
    importantMissedPenalty -
    feedPenalty -
    switchPenalty -
    episodePenalty;

  const score = Math.max(0, Math.round(rawScore));
  const { rankId, rankLabel, rankDescription } = computeRank(score, state.importantMissed);
  const takeaway = pickTakeaway(state, tasksCompleted);

  return {
    score,
    rankId,
    rankLabel,
    rankDescription,
    tasksCompleted,
    totalTasks: state.tasks.length,
    tasksOnTime,
    timeLostGameMin: Math.round(state.totalFeedGameMin),
    distractionsResisted: state.distractionsResisted,
    importantHandled: state.importantHandled,
    importantMissed: state.importantMissed,
    importantTotal: 2,
    sleptOnTime,
    takeawayTitle: takeaway.title,
    takeawayText: takeaway.text,
    defaultTrigger: suggestTrigger(state),
    breakdown: {
      tasks: tasksPts,
      onTimeBonus,
      importantHandled: importantHandledPts,
      importantMissedPenalty,
      sleepBonus,
      feedPenalty,
      switchPenalty,
      episodePenalty,
    },
  };
}

export function loadSavedTrigger(): TriggerId | null {
  try {
    const raw = window.localStorage.getItem(BALANCE.STORAGE_TRIGGER_KEY);
    if (raw === 'boredom' || raw === 'stress' || raw === 'hard_task' || raw === 'bedtime') {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveTrigger(trigger: TriggerId): void {
  try {
    window.localStorage.setItem(BALANCE.STORAGE_TRIGGER_KEY, trigger);
  } catch {
    // Ignore storage restrictions
  }
}

export function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BALANCE.STORAGE_BEST_SCORE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): number {
  const prev = loadBestScore();
  const next = Math.max(prev, Math.round(score));
  try {
    window.localStorage.setItem(BALANCE.STORAGE_BEST_SCORE_KEY, String(next));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
  return next;
}

export function loadMuted(): boolean {
  try {
    return window.localStorage.getItem(BALANCE.STORAGE_MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(BALANCE.STORAGE_MUTED_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage restrictions
  }
}
