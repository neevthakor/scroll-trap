/**
 * Real-world Focus Quest state, validation, timestamp-based countdown,
 * and safe localStorage persistence.
 * All outcomes are explicitly self-reported — the app cannot verify real-world work.
 */

export const QUEST_STORAGE_KEY = 'scroll_trap_active_quest_v1';

export const QUEST_DURATIONS = [2, 5, 10, 15] as const;
export type QuestDurationMin = (typeof QUEST_DURATIONS)[number];

export type QuestOutcome = 'completed' | 'progress' | 'not_yet' | 'early_exit';

export type QuestDistraction =
  | 'notifications'
  | 'boredom'
  | 'stress'
  | 'too_difficult'
  | 'nothing';

export const QUEST_DISTRACTION_OPTIONS: readonly { id: QuestDistraction; label: string }[] = [
  { id: 'notifications', label: 'Notifications' },
  { id: 'boredom', label: 'Boredom' },
  { id: 'stress', label: 'Stress' },
  { id: 'too_difficult', label: 'The task felt too difficult' },
  { id: 'nothing', label: 'Nothing' },
] as const;

export const QUEST_LIMITS = {
  TITLE_MAX: 60,
  STEP_MAX: 90,
} as const;

export type QuestStatus = 'running' | 'paused' | 'checkin';

export interface ActiveQuest {
  id: string;
  task: string;
  firstStep: string;
  durationMin: QuestDurationMin;
  durationMs: number;
  status: QuestStatus;
  remainingMs: number;
  elapsedMs: number;
  lastUpdatedAtMs: number;
  startedAtMs: number;
  clockWarning: boolean;
}

export interface QuestDraftValidation {
  valid: boolean;
  taskError: string | null;
  stepError: string | null;
  cleanTask: string;
  cleanStep: string;
}

export function validateQuestDraft(task: string, firstStep: string): QuestDraftValidation {
  const cleanTask = task.trim();
  const cleanStep = firstStep.trim();
  const taskError =
    cleanTask.length === 0
      ? 'Enter a short task you want to work on.'
      : cleanTask.length > QUEST_LIMITS.TITLE_MAX
        ? `Keep the task under ${QUEST_LIMITS.TITLE_MAX} characters.`
        : null;
  const stepError =
    cleanStep.length === 0
      ? 'Write one tiny first step you can start right away.'
      : cleanStep.length > QUEST_LIMITS.STEP_MAX
        ? `Keep the first step under ${QUEST_LIMITS.STEP_MAX} characters.`
        : null;
  return {
    valid: !taskError && !stepError,
    taskError,
    stepError,
    cleanTask,
    cleanStep,
  };
}

export function createQuestId(nowMs = Date.now()): string {
  const rand = Math.floor(Math.random() * 1e6).toString(36);
  return `q_${nowMs.toString(36)}_${rand}`;
}

export function startActiveQuest(
  task: string,
  firstStep: string,
  durationMin: QuestDurationMin,
  nowMs = Date.now()
): ActiveQuest {
  const durationMs = durationMin * 60 * 1000;
  return {
    id: createQuestId(nowMs),
    task: task.trim().slice(0, QUEST_LIMITS.TITLE_MAX),
    firstStep: firstStep.trim().slice(0, QUEST_LIMITS.STEP_MAX),
    durationMin,
    durationMs,
    status: 'running',
    remainingMs: durationMs,
    elapsedMs: 0,
    lastUpdatedAtMs: nowMs,
    startedAtMs: nowMs,
    clockWarning: false,
  };
}

/**
 * Timestamp-based advancement. Safely handles backgrounded tabs, page reloads,
 * and backwards/huge system clock jumps without producing negative time.
 */
export function syncActiveQuest(quest: ActiveQuest, nowMs = Date.now()): ActiveQuest {
  if (quest.status !== 'running') {
    return { ...quest, lastUpdatedAtMs: nowMs };
  }
  const rawDelta = nowMs - quest.lastUpdatedAtMs;
  if (rawDelta < 0) {
    // System clock moved backward: freeze elapsed delta, warn softly, never create negative time.
    return { ...quest, lastUpdatedAtMs: nowMs, clockWarning: true };
  }
  const deltaMs = Math.min(rawDelta, quest.remainingMs);
  const remainingMs = Math.max(0, quest.remainingMs - deltaMs);
  const elapsedMs = Math.min(quest.durationMs, quest.elapsedMs + deltaMs);
  const completedTimer = remainingMs === 0;
  return {
    ...quest,
    remainingMs,
    elapsedMs,
    lastUpdatedAtMs: nowMs,
    status: completedTimer ? 'checkin' : 'running',
  };
}

export function pauseActiveQuest(quest: ActiveQuest, nowMs = Date.now()): ActiveQuest {
  const synced = syncActiveQuest(quest, nowMs);
  if (synced.status !== 'running') return synced;
  return { ...synced, status: 'paused', lastUpdatedAtMs: nowMs };
}

export function resumeActiveQuest(quest: ActiveQuest, nowMs = Date.now()): ActiveQuest {
  if (quest.status !== 'paused') return quest;
  return { ...quest, status: 'running', lastUpdatedAtMs: nowMs };
}

export function formatCountdown(ms: number): string {
  const clamped = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatQuestDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins}m`;
  return `${mins}m ${secs}s`;
}

export function getOutcomeFeedback(outcome: QuestOutcome): { label: string; message: string } {
  switch (outcome) {
    case 'completed':
      return {
        label: 'Yes, I completed it',
        message: 'Nice work taking that first step in the real world. Starting is usually the hardest part.',
      };
    case 'progress':
      return {
        label: 'I made some progress',
        message: 'Progress counts. You stepped away from autopilot and moved the task forward.',
      };
    case 'not_yet':
      return {
        label: 'Not yet',
        message: 'Thank you for answering honestly. Showing up for the timer still builds the habit—you can make the first step even smaller next time.',
      };
    case 'early_exit':
      return {
        label: 'Ended early',
        message: 'Ending early is okay. We recorded the actual time honestly without marking the quest complete.',
      };
  }
}

function isValidQuest(v: unknown): v is ActiveQuest {
  if (!v || typeof v !== 'object') return false;
  const q = v as ActiveQuest;
  return (
    typeof q.id === 'string' &&
    q.id.length > 0 &&
    typeof q.task === 'string' &&
    q.task.trim().length > 0 &&
    typeof q.firstStep === 'string' &&
    q.firstStep.trim().length > 0 &&
    QUEST_DURATIONS.includes(q.durationMin) &&
    Number.isFinite(q.durationMs) &&
    q.durationMs > 0 &&
    (q.status === 'running' || q.status === 'paused' || q.status === 'checkin') &&
    Number.isFinite(q.remainingMs) &&
    q.remainingMs >= 0 &&
    q.remainingMs <= q.durationMs &&
    Number.isFinite(q.elapsedMs) &&
    q.elapsedMs >= 0 &&
    q.elapsedMs <= q.durationMs &&
    Number.isFinite(q.lastUpdatedAtMs) &&
    Number.isFinite(q.startedAtMs)
  );
}

export function loadActiveQuest(
  get: () => string | null = () => localStorage.getItem(QUEST_STORAGE_KEY),
  nowMs = Date.now()
): ActiveQuest | null {
  try {
    const raw = get();
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidQuest(parsed)) return null;
    return syncActiveQuest(parsed, nowMs);
  } catch {
    return null;
  }
}

export function saveActiveQuest(quest: ActiveQuest | null): boolean {
  try {
    if (!quest) {
      localStorage.removeItem(QUEST_STORAGE_KEY);
    } else {
      localStorage.setItem(QUEST_STORAGE_KEY, JSON.stringify(quest));
    }
    return true;
  } catch {
    return false;
  }
}
