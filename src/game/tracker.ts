/**
 * Honest, browser-local real-time activity & distraction tracker.
 * Measures ONLY what a web app can genuinely observe:
 *   - focused: page visible & active in Story or Focus Quest
 *   - feed:    user actively inside the simulated in-app Feed
 *   - away:    browser tab hidden / window unfocused (e.g. switched tab or screen off)
 *   - idle:    no interaction on Story/Landing for > 12 seconds while tab is visible
 * Never fabricates activity or claims OS-level monitoring.
 */

export const ACTIVITY_STORAGE_KEY = 'scroll_trap_activity_v1';

export type ActivityMode = 'focused' | 'feed' | 'away' | 'idle';

export interface ActivitySegment {
  mode: ActivityMode;
  startMs: number;
  endMs: number;
}

export interface ActivityEvent {
  id: number;
  atMs: number;
  label: string;
  mode: ActivityMode;
}

export interface LiveActivityState {
  dayKey: number;
  mode: ActivityMode;
  focusedMs: number;
  feedMs: number;
  awayMs: number;
  idleMs: number;
  tabSwitches: number;
  feedOpens: number;
  lastTickMs: number;
  lastInteractionMs: number;
  segments: ActivitySegment[];
  events: ActivityEvent[];
  nextEventId: number;
}

export const IDLE_THRESHOLD_MS = 12_000;
const MAX_SEGMENTS = 120;
const MAX_EVENTS = 25;
const MAX_STEP_MS = 5 * 60 * 1000; // Guard against sleep/clock jumps

export function localDayKey(date = new Date()): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function createActivityState(nowMs = Date.now(), dayKey = localDayKey()): LiveActivityState {
  return {
    dayKey,
    mode: 'focused',
    focusedMs: 0,
    feedMs: 0,
    awayMs: 0,
    idleMs: 0,
    tabSwitches: 0,
    feedOpens: 0,
    lastTickMs: nowMs,
    lastInteractionMs: nowMs,
    segments: [],
    events: [
      {
        id: 1,
        atMs: nowMs,
        label: 'Session tracking started (local browser only)',
        mode: 'focused',
      },
    ],
    nextEventId: 2,
  };
}

function appendSegment(
  segments: ActivitySegment[],
  mode: ActivityMode,
  startMs: number,
  endMs: number
): ActivitySegment[] {
  if (endMs <= startMs) return segments;
  const last = segments[segments.length - 1];
  if (last && last.mode === mode && startMs - last.endMs <= 2000) {
    const next = segments.slice();
    next[next.length - 1] = { ...last, endMs };
    return next;
  }
  return [...segments, { mode, startMs, endMs }].slice(-MAX_SEGMENTS);
}

export function pushActivityEvent(
  state: LiveActivityState,
  label: string,
  mode: ActivityMode,
  atMs = Date.now()
): LiveActivityState {
  const event: ActivityEvent = { id: state.nextEventId, atMs, label, mode };
  return {
    ...state,
    events: [event, ...state.events].slice(0, MAX_EVENTS),
    nextEventId: state.nextEventId + 1,
  };
}

export function advanceActivity(
  state: LiveActivityState,
  opts: {
    nowMs: number;
    dayKey: number;
    isVisible: boolean;
    inFeed: boolean;
    trackIdle: boolean;
  }
): LiveActivityState {
  // Roll over cleanly at local midnight
  if (opts.dayKey !== state.dayKey) {
    return createActivityState(opts.nowMs, opts.dayKey);
  }

  const rawDelta = opts.nowMs - state.lastTickMs;
  if (rawDelta <= 0) {
    // Clock moved backwards: never create negative durations
    return { ...state, lastTickMs: opts.nowMs };
  }
  const deltaMs = Math.min(rawDelta, MAX_STEP_MS);

  let mode: ActivityMode;
  if (!opts.isVisible) {
    mode = 'away';
  } else if (opts.inFeed) {
    mode = 'feed';
  } else if (opts.trackIdle && opts.nowMs - state.lastInteractionMs >= IDLE_THRESHOLD_MS) {
    mode = 'idle';
  } else {
    mode = 'focused';
  }

  const switchedToAway = mode === 'away' && state.mode !== 'away';
  const switchedToFeed = mode === 'feed' && state.mode !== 'feed';
  const returnedFromAway = state.mode === 'away' && mode !== 'away';

  let next: LiveActivityState = {
    ...state,
    mode,
    focusedMs: state.focusedMs + (mode === 'focused' ? deltaMs : 0),
    feedMs: state.feedMs + (mode === 'feed' ? deltaMs : 0),
    awayMs: state.awayMs + (mode === 'away' ? deltaMs : 0),
    idleMs: state.idleMs + (mode === 'idle' ? deltaMs : 0),
    tabSwitches: state.tabSwitches + (switchedToAway ? 1 : 0),
    feedOpens: state.feedOpens + (switchedToFeed ? 1 : 0),
    lastTickMs: opts.nowMs,
    segments: appendSegment(state.segments, mode, opts.nowMs - deltaMs, opts.nowMs),
  };

  if (switchedToAway) {
    next = pushActivityEvent(next, 'Tab hidden / switched away', 'away', opts.nowMs);
  } else if (switchedToFeed) {
    next = pushActivityEvent(next, 'Entered the Feed (distraction)', 'feed', opts.nowMs);
  } else if (returnedFromAway) {
    next = pushActivityEvent(next, 'Returned to Scroll Trap', 'focused', opts.nowMs);
  }

  return next;
}

export function markInteraction(state: LiveActivityState, nowMs = Date.now()): LiveActivityState {
  return {
    ...state,
    lastInteractionMs: nowMs,
  };
}

export function formatActivityMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}

export function getActivityTotals(state: LiveActivityState): {
  totalMs: number;
  distractedMs: number;
  focusPct: number;
} {
  const totalMs = state.focusedMs + state.feedMs + state.awayMs + state.idleMs;
  const distractedMs = state.feedMs + state.awayMs;
  const focusPct = totalMs > 0 ? Math.round((state.focusedMs / totalMs) * 100) : 100;
  return { totalMs, distractedMs, focusPct };
}

function isValidActivity(v: unknown): v is LiveActivityState {
  if (!v || typeof v !== 'object') return false;
  const s = v as LiveActivityState;
  return (
    Number.isInteger(s.dayKey) &&
    (s.mode === 'focused' || s.mode === 'feed' || s.mode === 'away' || s.mode === 'idle') &&
    [s.focusedMs, s.feedMs, s.awayMs, s.idleMs, s.tabSwitches, s.feedOpens].every(
      (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0
    ) &&
    Number.isFinite(s.lastTickMs) &&
    Array.isArray(s.segments) &&
    Array.isArray(s.events)
  );
}

export function loadActivityState(
  get: () => string | null = () => localStorage.getItem(ACTIVITY_STORAGE_KEY),
  nowMs = Date.now(),
  dayKey = localDayKey()
): LiveActivityState {
  try {
    const raw = get();
    if (!raw) return createActivityState(nowMs, dayKey);
    const parsed: unknown = JSON.parse(raw);
    if (isValidActivity(parsed) && parsed.dayKey === dayKey) {
      return { ...parsed, lastTickMs: nowMs, lastInteractionMs: nowMs };
    }
  } catch {
    // Ignore restricted/corrupted storage
  }
  return createActivityState(nowMs, dayKey);
}

export function saveActivityState(state: LiveActivityState): boolean {
  try {
    localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
