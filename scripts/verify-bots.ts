import { BALANCE } from '../src/config/balance';
import { createInitialState, gameReducer } from '../src/game/reducer';
import { computeScoreSummary, formatDuration } from '../src/game/selectors';
import type { GameState } from '../src/game/types';

interface BotResult {
  name: string;
  tasksCompleted: number;
  score: number;
  rank: string;
  timeLostMin: number;
  feedEntries: number;
  sleptOnTime: boolean;
  resisted: number;
  switches: number;
  takeaway: string;
}

function runBot(
  name: string,
  policy: (state: GameState, t: number) => GameState,
  seed = BALANCE.DEFAULT_SEED,
  demoMode = false
): BotResult {
  let state = createInitialState(seed, demoMode);
  state = gameReducer(state, { type: 'START_DAY', seed, demoMode });
  state = gameReducer(state, { type: 'SKIP_INTRO' });

  const dt = 0.05;
  const maxSteps = Math.ceil((state.dayDurationSec + 40) / dt);
  for (let i = 0; i < maxSteps; i += 1) {
    if (state.screen === 'results') break;
    state = policy(state, i * dt);
    if (state.screen === 'results') break;
    state = gameReducer(state, { type: 'TICK', dt });
  }

  const summary = computeScoreSummary(state);
  return {
    name,
    tasksCompleted: summary.tasksCompleted,
    score: summary.score,
    rank: summary.rankLabel,
    timeLostMin: summary.timeLostGameMin,
    feedEntries: state.feedEntries,
    sleptOnTime: summary.sleptOnTime,
    resisted: summary.distractionsResisted,
    switches: state.taskSwitches,
    takeaway: summary.takeawayTitle,
  };
}

// Focused bot: picks by deadline, uses Two-Minute Start, Focus Mode, Phone Away, Controlled Break, dismisses all, sleeps at 10:30 PM.
function focusedPolicy(state: GameState): GameState {
  if (state.screen === 'decision') {
    return gameReducer(state, { type: 'CHOOSE_SLEEP' });
  }
  if (state.screen === 'reveal') {
    return gameReducer(state, { type: 'EXIT_REVEAL' });
  }
  if (state.screen !== 'game') return state;

  let s = state;
  while (s.notifications.length > 0) {
    s = gameReducer(s, { type: 'DISMISS_NOTIFICATION' });
  }
  if (!s.selectedTaskId) {
    const next = s.tasks.filter((t) => !t.completed).sort((a, b) => a.deadlineMin - b.deadlineMin)[0];
    if (next) s = gameReducer(s, { type: 'SELECT_TASK', taskId: next.id });
  }
  const active = s.tasks.find((t) => t.id === s.selectedTaskId);
  if (active && !active.completed && !active.usedTwoMinuteStart && s.breakRemainingSec <= 0) {
    s = gameReducer(s, { type: 'USE_TWO_MINUTE_START' });
  }
  if (!s.phoneAwayUsed && s.gameMinutes >= BALANCE.AFTERNOON_END_MIN && s.breakRemainingSec <= 0) {
    s = gameReducer(s, { type: 'USE_PHONE_AWAY' });
  }
  if (s.focusModeCooldownSec <= 0 && s.focusModeRemainingSec <= 0 && s.selectedTaskId && s.breakRemainingSec <= 0) {
    s = gameReducer(s, { type: 'USE_FOCUS_MODE' });
  }
  if (s.energy <= BALANCE.ENERGY_LOW_THRESHOLD + 4 && s.breakCooldownSec <= 0 && s.breakRemainingSec <= 0) {
    s = gameReducer(s, { type: 'USE_CONTROLLED_BREAK' });
  }
  if (s.selectedTaskId && s.breakRemainingSec <= 0 && !s.isHoldingWork) {
    s = gameReducer(s, { type: 'SET_HOLDING_WORK', holding: true });
  }
  return s;
}

// Beginner bot: starts slowly, falls into Feed ONCE for ~4.5s, misses a couple notifications until buzzing, uses some abilities, finishes tasks steadily.
let beginnerFeedTimer = 0;
function beginnerPolicy(state: GameState, t: number): GameState {
  if (t === 0) beginnerFeedTimer = 0;
  if (state.screen === 'decision') {
    return gameReducer(state, { type: 'CHOOSE_SLEEP' });
  }
  if (state.screen === 'reveal') {
    return gameReducer(state, { type: 'EXIT_REVEAL' });
  }
  if (state.screen === 'feed') {
    beginnerFeedTimer += 0.05;
    if (beginnerFeedTimer >= 4.0) {
      return gameReducer(state, { type: 'SET_HOLDING_PUT_IT_DOWN', holding: true });
    }
    return state;
  }
  if (state.screen !== 'game') return state;

  let s = state;
  // Wait 3s before picking first task
  if (!s.selectedTaskId && t >= 3.0) {
    const next = s.tasks.filter((task) => !task.completed)[0];
    if (next) s = gameReducer(s, { type: 'SELECT_TASK', taskId: next.id });
  }

  // Accidentally tap the very first notification into the Feed once
  if (s.feedEntries === 0 && s.notifications.length > 0 && t >= 6.5) {
    return gameReducer(s, { type: 'ENTER_FEED', notificationId: s.notifications[0].id });
  }

  // Dismiss buzzing notifications lazily (after 6s)
  for (const n of s.notifications) {
    if (n.buzzing && n.ageSec >= 7.5) {
      s = gameReducer(s, { type: 'DISMISS_NOTIFICATION', id: n.id });
    }
  }

  // Occasionally use Two-Minute Start on early tasks
  const active = s.tasks.find((task) => task.id === s.selectedTaskId);
  if (active && !active.completed && !active.usedTwoMinuteStart && s.twoMinuteStartsUsed < 2 && s.breakRemainingSec <= 0) {
    s = gameReducer(s, { type: 'USE_TWO_MINUTE_START' });
  }

  // Hold work most of the time (small pauses mimic a new player reading the UI)
  if (s.selectedTaskId && s.breakRemainingSec <= 0) {
    const shouldHold = Math.floor(t) % 9 !== 0;
    if (s.isHoldingWork !== shouldHold) {
      s = gameReducer(s, { type: 'SET_HOLDING_WORK', holding: shouldHold });
    }
  }
  return s;
}

// Click-everything bot: taps notifications into the Feed, swipes eagerly, holds Put It Down only after ~5s, chooses One more episode.
let clickerFeedTimer = 0;
let clickerLastSwitchBucket = -1;
function clickEverythingPolicy(state: GameState, t: number): GameState {
  if (t === 0) {
    clickerFeedTimer = 0;
    clickerLastSwitchBucket = -1;
  }
  if (state.screen === 'decision') {
    return gameReducer(state, { type: 'CHOOSE_ONE_MORE_EPISODE' });
  }
  if (state.screen === 'reveal') {
    clickerFeedTimer = 0;
    return gameReducer(state, { type: 'EXIT_REVEAL' });
  }
  if (state.screen === 'feed') {
    clickerFeedTimer += 0.05;
    if (Math.abs((clickerFeedTimer % 0.9) - 0.05) < 0.03) {
      state = gameReducer(state, { type: 'SWIPE_FEED', direction: 'next' });
    }
    if (clickerFeedTimer >= 5.0) {
      return gameReducer(state, { type: 'SET_HOLDING_PUT_IT_DOWN', holding: true });
    }
    return state;
  }
  if (state.screen !== 'game') return state;

  let s = state;
  if (s.notifications.length > 0) {
    return gameReducer(s, { type: 'ENTER_FEED', notificationId: s.notifications[0].id });
  }
  const bucket = Math.floor(t / 5);
  if (!s.selectedTaskId) {
    const next = s.tasks.filter((task) => !task.completed)[0];
    if (next) s = gameReducer(s, { type: 'SELECT_TASK', taskId: next.id });
  } else if (bucket !== clickerLastSwitchBucket && bucket > 0) {
    clickerLastSwitchBucket = bucket;
    // Impulsively switch tasks once every 5s
    const other = s.tasks.find((task) => !task.completed && task.id !== s.selectedTaskId);
    if (other) s = gameReducer(s, { type: 'SELECT_TASK', taskId: other.id });
  }
  if (s.selectedTaskId && s.breakRemainingSec <= 0 && !s.isHoldingWork) {
    s = gameReducer(s, { type: 'SET_HOLDING_WORK', holding: true });
  }
  return s;
}

const results = [
  runBot('Focused', focusedPolicy),
  runBot('Beginner', beginnerPolicy),
  runBot('Click-everything', clickEverythingPolicy),
];

const demoFocused = runBot('Focused (demo)', focusedPolicy, BALANCE.DEFAULT_SEED, true);
console.log('\n=== Scroll Trap Bot Verification (150s day, seed ' + BALANCE.DEFAULT_SEED + ') ===');
for (const r of [...results, demoFocused]) {
  console.log(
    `${r.name.padEnd(18)} | tasks: ${r.tasksCompleted}/5 | score: ${String(r.score).padStart(4)} | rank: ${r.rank.padEnd(19)} | lost: ${formatDuration(r.timeLostMin).padStart(6)} | feeds: ${r.feedEntries} | slept: ${r.sleptOnTime} | switches: ${r.switches} | takeaway: ${r.takeaway}`
  );
}

const focused = results[0];
const beginner = results[1];
const clicker = results[2];

const errors: string[] = [];
if (beginner.tasksCompleted < 2) {
  errors.push(`Beginner bot finished ${beginner.tasksCompleted} tasks (required >= 2).`);
}
if (focused.tasksCompleted < 4) {
  errors.push(`Focused bot finished ${focused.tasksCompleted} tasks (required >= 4).`);
}
if (clicker.tasksCompleted > 1) {
  errors.push(`Click-everything bot finished ${clicker.tasksCompleted} tasks (required <= 1).`);
}

if (errors.length > 0) {
  console.error('\nBOT CHECK FAILED:');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}

// --- Additional reducer state-machine assertions ---
function assert(cond: boolean, msg: string): void {
  if (!cond) {
    console.error(`STATE TEST FAILED: ${msg}`);
    process.exit(1);
  }
}

let s = createInitialState(BALANCE.DEFAULT_SEED, false);
assert(s.screen === 'landing', 'Initial screen should be landing');
s = gameReducer(s, { type: 'START_DAY' });
assert(s.screen === 'intro', 'START_DAY should enter intro');
s = gameReducer(s, { type: 'SKIP_INTRO' });
assert(s.screen === 'game' && s.onboardingStep === 'pick_task', 'SKIP_INTRO should enter game at pick_task');

// First task selection has 0 refocus penalty
s = gameReducer(s, { type: 'SELECT_TASK', taskId: 'bug' });
assert(s.selectedTaskId === 'bug' && s.refocusRemainingSec === 0 && s.onboardingStep === 'hold_work', 'First task pick free & advances onboarding');

// Switching incomplete tasks costs 2s refocus
s = gameReducer(s, { type: 'SELECT_TASK', taskId: 'assignment' });
assert(s.refocusRemainingSec === BALANCE.REFOCUS_DURATION_SEC && s.taskSwitches === 1, 'Task switch incurs 2s refocus');

// Pause freezes time
const frozenMin = s.gameMinutes;
s = gameReducer(s, { type: 'TOGGLE_PAUSE' });
assert(s.screen === 'pause', 'TOGGLE_PAUSE pauses');
s = gameReducer(s, { type: 'TICK', dt: 0.1 });
assert(s.gameMinutes === frozenMin, 'TICK while paused does not advance clock');
s = gameReducer(s, { type: 'RESUME' });
assert(s.screen === 'game', 'RESUME returns to game');

// Advance until first notification arrives at 6s
s = gameReducer(s, { type: 'SET_HOLDING_WORK', holding: true });
for (let i = 0; i < 65; i += 1) s = gameReducer(s, { type: 'TICK', dt: 0.1 });
assert(s.notifications.length >= 1, 'First notification should arrive at ~6s');

// Enter Feed -> focus drops 30, clock runs at 4x speed
const focusBeforeFeed = s.focus;
const minBeforeFeed = s.gameMinutes;
s = gameReducer(s, { type: 'ENTER_FEED', notificationId: s.notifications[0].id });
assert(s.screen === 'feed' && Math.abs(s.focus - (focusBeforeFeed - BALANCE.FOCUS_FEED_COST)) < 0.01, 'ENTER_FEED drops focus by 30');
s = gameReducer(s, { type: 'SWIPE_FEED', direction: 'next' });
assert(s.feedCardsSwipedThisVisit === 1, 'SWIPE_FEED increments swipe counter');

// Spend 6s in Feed -> ~2h 34m (153.6 min) lost!
for (let i = 0; i < 60; i += 1) s = gameReducer(s, { type: 'TICK', dt: 0.1 });
const lostInFeed = s.gameMinutes - minBeforeFeed;
assert(lostInFeed > 150 && lostInFeed < 156, `6s in Feed should lose ~153.6m (got ${lostInFeed.toFixed(1)}m)`);

// Hold Put it down for 1.5s -> triggers Reveal
s = gameReducer(s, { type: 'SET_HOLDING_PUT_IT_DOWN', holding: true });
for (let i = 0; i < 16; i += 1) s = gameReducer(s, { type: 'TICK', dt: 0.1 });
assert(s.screen === 'reveal' && s.reveal !== null && s.reveal.lostGameMin > 180, 'Holding Put it down 1.5s triggers reveal');
s = gameReducer(s, { type: 'EXIT_REVEAL' });
assert(s.screen === 'game' && s.reboundPending === true, 'EXIT_REVEAL returns to desk with rebound window');

// Controlled break +25 energy, +30 game min
const minBeforeBreak = s.gameMinutes;
s = gameReducer(s, { type: 'USE_CONTROLLED_BREAK' });
assert(Math.abs(s.gameMinutes - (minBeforeBreak + 30)) < 0.01 && s.breakRemainingSec > 0, 'Controlled break costs 30 game min');
for (let i = 0; i < 25; i += 1) s = gameReducer(s, { type: 'TICK', dt: 0.1 });
assert(s.breakRemainingSec === 0, 'Controlled break ends by itself');

// Phone away clears all notifications and is once per day
s = gameReducer(s, { type: 'USE_PHONE_AWAY' });
assert(s.phoneAwayUsed && s.notifications.length === 0 && s.phoneAwayRemainingSec === BALANCE.PHONE_AWAY_SILENCE_SEC, 'Phone away clears alerts & gives 20s silence');

// Play Again resets everything cleanly
s = gameReducer(s, { type: 'PLAY_AGAIN' });
assert(
  s.screen === 'intro' &&
    s.gameMinutes === BALANCE.DAY_START_MIN &&
    s.feedEntries === 0 &&
    !s.phoneAwayUsed &&
    s.tasks.every((t) => t.progress === 0 && !t.completed),
  'PLAY_AGAIN fully resets state'
);

console.log('\nALL BOT CHECKS & REDUCER ASSERTIONS PASSED.');
