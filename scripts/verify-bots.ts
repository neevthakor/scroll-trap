import { BALANCE } from '../src/config/balance';
import { createInitialState, gameReducer } from '../src/game/reducer';
import { computeScoreSummary, formatDuration, getDismissHoldSec } from '../src/game/selectors';
import type { GameState } from '../src/game/types';

interface BotResult {
  name: string;
  tasksCompleted: number;
  score: number;
  rank: string;
  timeLostMin: number;
  feedEntries: number;
  offerEntries: number;
  importantHandled: number;
  importantMissed: number;
  sleptOnTime: boolean;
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
  const maxSteps = Math.ceil((state.dayDurationSec + 45) / dt);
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
    offerEntries: state.feedOfferEntries,
    importantHandled: state.importantHandled,
    importantMissed: state.importantMissed,
    sleptOnTime: summary.sleptOnTime,
    switches: state.taskSwitches,
    takeaway: summary.takeawayTitle,
  };
}

// Ideal day (bot): reads important messages, holds X on ordinary pings, uses tools, never enters Feed, sleeps at 10:30 PM.
function focusedPolicy(state: GameState): GameState {
  if (state.screen === 'decision') {
    return gameReducer(state, { type: 'CHOOSE_SLEEP' });
  }
  if (state.screen === 'reveal') {
    return gameReducer(state, { type: 'EXIT_REVEAL' });
  }
  if (state.screen === 'message') {
    return gameReducer(state, { type: 'CLOSE_MESSAGE' });
  }
  if (state.screen !== 'game') return state;

  let s = state;
  const important = s.notifications.find((n) => n.importantKind);
  if (important) {
    return gameReducer(s, { type: 'OPEN_NOTIFICATION', notificationId: important.id });
  }
  if (s.dismissHoldTargetId !== null) {
    return s;
  }
  if (s.notifications.length > 0 && s.breakRemainingSec <= 0) {
    const allImportantSpawned = s.mentorDeadlineSpawned && s.rubricUpdateSpawned;
    if (!s.phoneAwayUsed && allImportantSpawned && s.gameMinutes >= BALANCE.AFTERNOON_END_MIN) {
      s = gameReducer(s, { type: 'USE_PHONE_AWAY' });
    } else {
      return gameReducer(s, {
        type: 'START_DISMISS_HOLD',
        id: s.notifications[s.notifications.length - 1].id,
      });
    }
  }
  if (!s.selectedTaskId) {
    const next = s.tasks.filter((t) => !t.completed).sort((a, b) => a.deadlineMin - b.deadlineMin)[0];
    if (next) s = gameReducer(s, { type: 'SELECT_TASK', taskId: next.id });
  }
  const active = s.tasks.find((t) => t.id === s.selectedTaskId);
  if (active && !active.completed && !active.usedTwoMinuteStart && s.breakRemainingSec <= 0) {
    s = gameReducer(s, { type: 'USE_TWO_MINUTE_START' });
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

// Always-dismiss bot: blindly holds X on EVERY notification (including important messages) and uses Phone Away early.
// Should NO LONGER win automatically or earn Attention Master.
function alwaysDismissPolicy(state: GameState): GameState {
  if (state.screen === 'decision') {
    return gameReducer(state, { type: 'CHOOSE_SLEEP' });
  }
  if (state.screen === 'reveal') {
    return gameReducer(state, { type: 'EXIT_REVEAL' });
  }
  if (state.screen !== 'game') return state;

  let s = state;
  if (s.dismissHoldTargetId !== null) {
    return s;
  }
  if (s.notifications.length > 0 && s.breakRemainingSec <= 0) {
    if (!s.phoneAwayUsed && s.gameMinutes >= 10 * 60 + 25) {
      s = gameReducer(s, { type: 'USE_PHONE_AWAY' });
    } else {
      return gameReducer(s, {
        type: 'START_DISMISS_HOLD',
        id: s.notifications[s.notifications.length - 1].id,
      });
    }
  }
  if (!s.selectedTaskId) {
    const next = s.tasks.filter((t) => !t.completed).sort((a, b) => a.deadlineMin - b.deadlineMin)[0];
    if (next) s = gameReducer(s, { type: 'SELECT_TASK', taskId: next.id });
  }
  const active = s.tasks.find((t) => t.id === s.selectedTaskId);
  if (active && !active.completed && !active.usedTwoMinuteStart && s.breakRemainingSec <= 0) {
    s = gameReducer(s, { type: 'USE_TWO_MINUTE_START' });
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

// Beginner bot: starts slow, opens one regular ping into the Feed for ~4s, handles 1 important update, lazily dismisses buzzing pings.
let beginnerFeedTimer = 0;
function beginnerPolicy(state: GameState, t: number): GameState {
  if (t === 0) beginnerFeedTimer = 0;
  if (state.screen === 'decision') {
    return gameReducer(state, { type: 'CHOOSE_SLEEP' });
  }
  if (state.screen === 'reveal') {
    return gameReducer(state, { type: 'EXIT_REVEAL' });
  }
  if (state.screen === 'message') {
    return gameReducer(state, { type: 'CLOSE_MESSAGE' });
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
  if (!s.selectedTaskId && t >= 3.0) {
    const next = s.tasks.filter((task) => !task.completed)[0];
    if (next) s = gameReducer(s, { type: 'SELECT_TASK', taskId: next.id });
  }

  // Accidentally tap one ordinary notification into the Feed once
  const regular = s.notifications.find((n) => !n.importantKind);
  if (s.feedEntries === 0 && regular && t >= 6.5) {
    return gameReducer(s, { type: 'OPEN_NOTIFICATION', notificationId: regular.id });
  }

  // Read the first important update if spotted, leave the rest buzzing
  const mentor = s.notifications.find((n) => n.importantKind === 'mentor_deadline');
  if (mentor && mentor.ageSec >= 2.0) {
    return gameReducer(s, { type: 'OPEN_NOTIFICATION', notificationId: mentor.id });
  }

  if (s.dismissHoldTargetId !== null) {
    return s;
  }
  const buzzing = s.notifications.find((n) => n.buzzing && n.ageSec >= 7.5 && !n.importantKind);
  if (buzzing && s.breakRemainingSec <= 0) {
    return gameReducer(s, { type: 'START_DISMISS_HOLD', id: buzzing.id });
  }

  const active = s.tasks.find((task) => task.id === s.selectedTaskId);
  if (active && !active.completed && !active.usedTwoMinuteStart && s.twoMinuteStartsUsed < 2 && s.breakRemainingSec <= 0) {
    s = gameReducer(s, { type: 'USE_TWO_MINUTE_START' });
  }

  if (s.selectedTaskId && s.breakRemainingSec <= 0) {
    const shouldHold = Math.floor(t) % 9 !== 0;
    if (s.isHoldingWork !== shouldHold) {
      s = gameReducer(s, { type: 'SET_HOLDING_WORK', holding: shouldHold });
    }
  }
  return s;
}

// Click-everything bot: taps notifications (and Feed links inside messages!), chooses One more episode.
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
  if (state.screen === 'message') {
    return gameReducer(state, { type: 'OPEN_FEED_FROM_MESSAGE' });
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
    return gameReducer(s, { type: 'OPEN_NOTIFICATION', notificationId: s.notifications[0].id });
  }
  const bucket = Math.floor(t / 5);
  if (!s.selectedTaskId) {
    const next = s.tasks.filter((task) => !task.completed)[0];
    if (next) s = gameReducer(s, { type: 'SELECT_TASK', taskId: next.id });
  } else if (bucket !== clickerLastSwitchBucket && bucket > 0) {
    clickerLastSwitchBucket = bucket;
    const other = s.tasks.find((task) => !task.completed && task.id !== s.selectedTaskId);
    if (other) s = gameReducer(s, { type: 'SELECT_TASK', taskId: other.id });
  }
  if (s.selectedTaskId && s.breakRemainingSec <= 0 && !s.isHoldingWork) {
    s = gameReducer(s, { type: 'SET_HOLDING_WORK', holding: true });
  }
  return s;
}

const results = [
  runBot('Ideal day (bot)', focusedPolicy),
  runBot('Always-dismiss', alwaysDismissPolicy),
  runBot('Beginner', beginnerPolicy),
  runBot('Click-everything', clickEverythingPolicy),
];

const demoFocused = runBot('Ideal (demo 75s)', focusedPolicy, BALANCE.DEFAULT_SEED, true);
console.log('\n=== Scroll Trap Bot Verification (150s day, seed ' + BALANCE.DEFAULT_SEED + ') ===');
for (const r of [...results, demoFocused]) {
  console.log(
    `${r.name.padEnd(18)} | tasks: ${r.tasksCompleted}/5 | score: ${String(r.score).padStart(4)} | rank: ${r.rank.padEnd(19)} | imp: ${r.importantHandled}/${r.importantHandled + r.importantMissed} (miss ${r.importantMissed}) | lost: ${formatDuration(r.timeLostMin).padStart(6)} | feeds: ${r.feedEntries} | slept: ${r.sleptOnTime}`
  );
}

const focused = results[0];
const alwaysDismiss = results[1];
const beginner = results[2];
const clicker = results[3];

const errors: string[] = [];
if (focused.tasksCompleted < 4) {
  errors.push(`Ideal day (bot) finished ${focused.tasksCompleted} tasks (required >= 4).`);
}
if (focused.importantHandled !== 2 || focused.importantMissed !== 0) {
  errors.push(`Ideal day (bot) should handle 2/2 important updates (got ${focused.importantHandled} handled, ${focused.importantMissed} missed).`);
}
if (focused.rank !== 'Attention Master') {
  errors.push(`Ideal day (bot) should earn Attention Master (got ${focused.rank}, ${focused.score} pts).`);
}
if (alwaysDismiss.importantMissed < 2) {
  errors.push(`Always-dismiss bot should miss both important updates (missed ${alwaysDismiss.importantMissed}).`);
}
if (alwaysDismiss.rank === 'Attention Master') {
  errors.push(`Always-dismiss bot MUST NOT earn Attention Master (score ${alwaysDismiss.score}).`);
}
if (alwaysDismiss.score >= focused.score - 350) {
  errors.push(`Always-dismiss bot scored too close to Ideal day (bot) (${alwaysDismiss.score} vs ${focused.score}).`);
}
if (beginner.tasksCompleted < 2) {
  errors.push(`Beginner bot finished ${beginner.tasksCompleted} tasks (required >= 2).`);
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

// Hold-to-dismiss grows as focus drops
assert(
  getDismissHoldSec(100) < getDismissHoldSec(50) &&
    getDismissHoldSec(50) < getDismissHoldSec(0),
  'Dismiss hold duration must grow as focus drops'
);

let s = createInitialState(BALANCE.DEFAULT_SEED, false);
assert(s.screen === 'landing', 'Initial screen should be landing');
s = gameReducer(s, { type: 'START_DAY' });
s = gameReducer(s, { type: 'SKIP_INTRO' });
s = gameReducer(s, { type: 'SELECT_TASK', taskId: 'bug' });
assert(s.selectedTaskId === 'bug' && s.refocusRemainingSec === 0, 'First task pick free');

// Switching incomplete tasks costs 2s refocus
s = gameReducer(s, { type: 'SELECT_TASK', taskId: 'assignment' });
assert(s.refocusRemainingSec === BALANCE.REFOCUS_DURATION_SEC && s.taskSwitches === 1, 'Task switch incurs 2s refocus');

// Pause freezes time
const frozenMin = s.gameMinutes;
s = gameReducer(s, { type: 'TOGGLE_PAUSE' });
s = gameReducer(s, { type: 'TICK', dt: 0.1 });
assert(s.gameMinutes === frozenMin, 'TICK while paused does not advance clock');
s = gameReducer(s, { type: 'RESUME' });

// Advance until first notification arrives at 6s
s = gameReducer(s, { type: 'SET_HOLDING_WORK', holding: true });
for (let i = 0; i < 65; i += 1) s = gameReducer(s, { type: 'TICK', dt: 0.1 });
assert(s.notifications.length >= 1, 'First notification should arrive at ~6s');

// Holding X dismisses ordinary ping with 0 focus gain and 0 score
const firstId = s.notifications[0].id;
const focusBeforeDismiss = s.focus;
const scoreBeforeDismiss = computeScoreSummary(s).score;
s = gameReducer(s, { type: 'START_DISMISS_HOLD', id: firstId });
// Releasing early cancels without dismissing
s = gameReducer(s, { type: 'TICK', dt: 0.1 });
assert(s.notifications.some((n) => n.id === firstId), 'Short hold must not dismiss notification');
s = gameReducer(s, { type: 'STOP_DISMISS_HOLD' });
assert(s.dismissHoldTargetId === null, 'STOP_DISMISS_HOLD clears target');
// Full hold completes dismissal
s = gameReducer(s, { type: 'START_DISMISS_HOLD', id: firstId });
const needed = getDismissHoldSec(s.focus);
for (let i = 0; i < Math.ceil((needed + 0.2) / 0.05); i += 1) {
  s = gameReducer(s, { type: 'TICK', dt: 0.05 });
}
assert(!s.notifications.some((n) => n.id === firstId), 'Full hold dismisses notification');
assert(s.focus <= focusBeforeDismiss, 'Dismissing ordinary ping must not grant focus');
assert(computeScoreSummary(s).score === scoreBeforeDismiss, 'Dismissing ordinary ping must grant 0 score');

// Test tempting low-energy offer: instant boost on enter, delayed focus crash + hidden time on exit
s = { ...s, energy: 40, focus: 50 };
const beforeOfferEnergy = s.energy;
const beforeOfferFocus = s.focus;
const minBeforeOffer = s.gameMinutes;
s = gameReducer(s, { type: 'ENTER_FEED', fromOffer: true });
assert(
  s.screen === 'feed' &&
    s.feedFromTemptingOffer &&
    s.energy === beforeOfferEnergy + BALANCE.FEED_TEMPT_ENERGY_BOOST &&
    s.focus === beforeOfferFocus + BALANCE.FEED_TEMPT_FOCUS_BOOST,
  'Tempting offer must grant instant energy and focus boost on entry'
);
for (let i = 0; i < 60; i += 1) s = gameReducer(s, { type: 'TICK', dt: 0.1 });
assert(s.gameMinutes - minBeforeOffer > 150, '6s in Feed must lose >150 game min at 4x speed');
s = gameReducer(s, { type: 'SET_HOLDING_PUT_IT_DOWN', holding: true });
for (let i = 0; i < 16; i += 1) s = gameReducer(s, { type: 'TICK', dt: 0.1 });
assert(
  s.screen === 'reveal' &&
    s.reveal !== null &&
    s.reveal.fromTemptingOffer &&
    s.focus < beforeOfferFocus,
  'Reveal after tempting offer must apply delayed focus crash and flag offer'
);
s = gameReducer(s, { type: 'EXIT_REVEAL' });

// Test important notification spawn, open (handles + offers Feed route), and Phone Away miss penalty
let t2 = createInitialState(BALANCE.DEFAULT_SEED, false);
t2 = gameReducer(t2, { type: 'START_DAY' });
t2 = gameReducer(t2, { type: 'SKIP_INTRO' });
for (let i = 0; i < 240; i += 1) {
  if (t2.mentorDeadlineSpawned) break;
  t2 = gameReducer(t2, { type: 'TICK', dt: 0.1 });
}
const mentor = t2.notifications.find((n) => n.importantKind === 'mentor_deadline');
assert(Boolean(mentor), 'Mentor deadline notification should spawn');
const originalDeadline = t2.tasks.find((t) => t.id === 'internship')!.deadlineMin;
t2 = gameReducer(t2, { type: 'OPEN_NOTIFICATION', notificationId: mentor!.id });
assert(
  t2.screen === 'message' &&
    t2.importantHandled === 1 &&
    t2.tasks.find((t) => t.id === 'internship')!.deadlineMin < originalDeadline,
  'Opening mentor update must handle it and update task deadline'
);
// Tempting route inside message enters Feed
t2 = gameReducer(t2, { type: 'OPEN_FEED_FROM_MESSAGE' });
assert(t2.screen === 'feed', 'Feed link inside message must enter Feed');

// Phone Away wiping an important notification must penalize
let t3 = createInitialState(BALANCE.DEFAULT_SEED, false);
t3 = gameReducer(t3, { type: 'START_DAY' });
t3 = gameReducer(t3, { type: 'SKIP_INTRO' });
for (let i = 0; i < 240; i += 1) {
  if (t3.mentorDeadlineSpawned) break;
  t3 = gameReducer(t3, { type: 'TICK', dt: 0.1 });
}
t3 = gameReducer(t3, { type: 'USE_PHONE_AWAY' });
assert(t3.phoneAwayUsed && t3.importantMissed === 1, 'Phone Away wiping mentor message must record missed important update');

// Play Again resets deadlines back to baseTasks cleanly
const reset = gameReducer(t3, { type: 'PLAY_AGAIN' });
assert(
  reset.tasks.find((t) => t.id === 'internship')!.deadlineMin === originalDeadline &&
    reset.importantMissed === 0 &&
    reset.importantHandled === 0 &&
    !reset.phoneAwayUsed,
  'PLAY_AGAIN must restore original deadlines and clear counters'
);

console.log('\nALL BOT CHECKS & REDUCER ASSERTIONS PASSED.');
