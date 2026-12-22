import assert from 'node:assert/strict';
import {
  initialProgress,
  loadProgress,
  currentStreak,
  currentQuestStreak,
  localDay,
  finish,
  finishQuest,
  equip,
  challenge,
} from '../src/game/progress';
import { createInitialState, gameReducer } from '../src/game/reducer';
import { simulateFocusedDay } from '../src/game/simulation';
import { planTasks, scenarios } from '../src/config/scenarios';
import { rewards } from '../src/config/rewards';

const date = (s: string) => localDay(new Date(s + 'T23:59:00'));
const day = date('2026-12-31');
const blank = initialProgress();
const state = simulateFocusedDay(42).finalState;
assert.equal(state.dayFinished, true);
assert.equal(finish(blank, createInitialState(), 1, day), null);

// Legacy classic progression checks
const first = finish(blank, state, 1, day)!;
assert.equal(first.next.streak, 1);
assert.equal(first.next.coins, 30 + 25 + 25 + 25 + 25 + 50 + 25);
assert.equal(finish(first.next, state, 1, day), null);
const second = finish(first.next, state, 2, day)!;
assert.equal(second.next.coins - first.next.coins, 55);
assert.equal(second.next.streak, 1);
const third = finish(second.next, state, 3, day)!;
const capped = finish(third.next, state, 4, day)!;
assert.equal(capped.next.coins, third.next.coins);
const next = finish(capped.next, state, 5, date('2027-01-01'))!;
assert.equal(next.next.streak, 2);
assert.equal(next.next.coins - capped.next.coins, rewards.day + rewards.task * 5 + rewards.challenge);
assert.ok(finish(next.next, state, 6, day + 2)!.next.unlocked.includes('streak'));
assert.equal(currentStreak(next.next, day + 3), 0);
const reset = finish(next.next, state, 6, day + 3)!;
assert.ok(reset.receipt.reset);
assert.equal(reset.next.streak, 1);

// DST / month / leap-year calendar arithmetic
for (const [a, b] of [
  ['2026-04-30', '2026-05-01'],
  ['2028-02-29', '2028-03-01'],
  ['2026-03-08', '2026-03-09'],
]) {
  assert.equal(date(b) - date(a), 1);
}

const noTools = { ...state, phoneAwayUsed: false, focusModesUsed: 0, twoMinuteStartsUsed: 0 };
assert.equal(challenge(day).met(noTools), false);

// Shop purchases & ownership
assert.equal(equip(blank, 'lime'), blank);
assert.equal(equip(blank, 'unknown'), blank);
const bought = equip({ ...blank, coins: 50 }, 'lime');
assert.equal(bought.coins, 0);
assert.equal(bought.equipped.phone, 'lime');
assert.equal(equip(bought, 'lime'), bought);
assert.deepEqual(equip(equip(bought, 'berry'), 'lime'), bought);
assert.deepEqual(loadProgress(() => JSON.stringify(bought)), bought);

// --- Version 1 -> Version 2 migration tests ---
const legacyV1Save = {
  version: 1,
  coins: 135,
  streak: 2,
  lastDay: day,
  paidRuns: 2,
  challenged: true,
  runs: 3,
  unlocked: ['day', 'away'],
  owned: ['ocean', 'bare', 'berry', 'warm', 'dust', 'lime', 'sprout'],
  equipped: { desk: 'ocean', plant: 'sprout', phone: 'lime', light: 'warm', effect: 'dust' },
};
const migrated = loadProgress(() => JSON.stringify(legacyV1Save));
assert.equal(migrated.version, 3);
assert.equal(migrated.coins, 135, 'Migration must preserve coins');
assert.deepEqual(migrated.owned, legacyV1Save.owned, 'Migration must preserve owned cosmetics');
assert.deepEqual(migrated.equipped, legacyV1Save.equipped, 'Migration must preserve equipped cosmetics');
assert.deepEqual(migrated.unlocked, legacyV1Save.unlocked, 'Migration must preserve legacy unlocked badges');
assert.equal(migrated.streak, 2, 'Migration keeps legacy simulation streak separately');
assert.equal(migrated.questStreak, 0, 'Focus Quest streak starts fresh at 0');

// Corrupted / invalid / inaccessible storage safety
for (const raw of [
  '{',
  'null',
  '[]',
  '{}',
  JSON.stringify({ ...blank, version: 99 }),
  JSON.stringify({ ...blank, coins: -1 }),
  JSON.stringify({ ...blank, owned: null }),
  JSON.stringify({ ...blank, equipped: { ...blank.equipped, phone: 'lime' } }),
  JSON.stringify({ ...blank, unlocked: ['bad'] }),
  JSON.stringify({ ...blank, streak: 2 }),
  JSON.stringify({ ...blank, questStreak: 3, questLastDay: null }),
]) {
  assert.deepEqual(loadProgress(() => raw), blank);
}
assert.deepEqual(
  loadProgress(() => {
    throw new Error('blocked');
  }),
  blank
);

// --- Real Focus Quest progression, idempotency, same-day streak cap, early exit, achievements ---
const q1 = finishQuest(
  migrated,
  {
    id: 'quest_1',
    task: 'Read Chapter 1',
    firstStep: 'Open page 1',
    plannedMin: 5,
    actualMs: 5 * 60 * 1000,
    outcome: 'not_yet',
    distraction: 'boredom',
  },
  day
);
assert.equal(q1.receipt.totalCoins, rewards.questSession + 30, 'Not yet earns base + First Focus Quest achievement');
assert.equal(q1.next.questStreak, 1);
assert.equal(q1.next.totalQuests, 1);
assert.equal(q1.next.honestCheckIns, 1);
assert.ok(q1.next.unlocked.includes('quest_first'));

// Duplicate submit of same quest ID must NOT pay twice
const q1Dup = finishQuest(
  q1.next,
  {
    id: 'quest_1',
    task: 'Read Chapter 1',
    firstStep: 'Open page 1',
    plannedMin: 5,
    actualMs: 5 * 60 * 1000,
    outcome: 'completed',
    distraction: null,
  },
  day
);
assert.equal(q1Dup.receipt.alreadyAwarded, true);
assert.equal(q1Dup.receipt.totalCoins, 0);
assert.equal(q1Dup.next.coins, q1.next.coins);

// Second quest on SAME local date must NOT inflate streak
const q2SameDay = finishQuest(
  q1.next,
  {
    id: 'quest_2',
    task: 'Fix checkout bug',
    firstStep: 'Run failing test',
    plannedMin: 2,
    actualMs: 2 * 60 * 1000,
    outcome: 'progress',
    distraction: 'nothing',
  },
  day
);
assert.equal(q2SameDay.next.questStreak, 1, 'Same-day quest must not increment quest streak');
assert.equal(q2SameDay.receipt.streakIncremented, false);
assert.equal(q2SameDay.receipt.totalCoins, rewards.questSession + rewards.questProgressBonus);

// Early exit records honestly without reward or streak increment
const qEarly = finishQuest(
  q2SameDay.next,
  {
    id: 'quest_early',
    task: 'Write report',
    firstStep: 'Add heading',
    plannedMin: 10,
    actualMs: 90 * 1000,
    outcome: 'early_exit',
    distraction: null,
  },
  day + 1
);
assert.equal(qEarly.receipt.totalCoins, 0);
assert.equal(qEarly.next.questStreak, 1, 'Early exit must not extend streak');
assert.equal(qEarly.next.totalQuests, 2);

// Day 2 & Day 3 quests build streak and unlock Three Focus Days
const qDay2 = finishQuest(
  qEarly.next,
  {
    id: 'quest_d2',
    task: 'Internship doc',
    firstStep: 'Open doc',
    plannedMin: 5,
    actualMs: 5 * 60 * 1000,
    outcome: 'completed',
    distraction: 'notifications',
  },
  day + 1
);
assert.equal(qDay2.next.questStreak, 2);
const qDay3 = finishQuest(
  qDay2.next,
  {
    id: 'quest_d3',
    task: 'Algorithms',
    firstStep: 'Open problem 1',
    plannedMin: 5,
    actualMs: 5 * 60 * 1000,
    outcome: 'completed',
    distraction: 'nothing',
  },
  day + 2
);
assert.equal(qDay3.next.questStreak, 3);
assert.ok(qDay3.next.unlocked.includes('quest_days_3'), 'Should unlock Three Focus Days');

// 5th honest check-in unlocks Five Honest Check-ins
const q5 = finishQuest(
  qDay3.next,
  {
    id: 'quest_5',
    task: 'Review notes',
    firstStep: 'Read page 1',
    plannedMin: 2,
    actualMs: 2 * 60 * 1000,
    outcome: 'not_yet',
    distraction: 'stress',
  },
  day + 2
);
assert.ok(q5.next.unlocked.includes('quest_checkins_5'), 'Should unlock Five Honest Check-ins');

// Missing a day resets quest streak cleanly with reset flag
assert.equal(currentQuestStreak(q5.next, day + 4), 0);
const qRestart = finishQuest(
  q5.next,
  {
    id: 'quest_restart',
    task: 'Fresh start',
    firstStep: 'Open notebook',
    plannedMin: 2,
    actualMs: 2 * 60 * 1000,
    outcome: 'completed',
    distraction: 'nothing',
  },
  day + 4
);
assert.equal(qRestart.receipt.streakReset, true);
assert.equal(qRestart.next.questStreak, 1);

// Scenario replay integrity
for (const scenario of scenarios.keys()) {
  const tasks = planTasks({ scenario, title: '', step: '' });
  const sim = simulateFocusedDay(17, false, tasks);
  assert.equal(sim.finalState.screen, 'results');
  const replay = gameReducer(sim.finalState, { type: 'PLAY_AGAIN' });
  assert.deepEqual(replay.tasks.map((t) => t.title), tasks.map((t) => t.title));
  assert.ok(replay.tasks.every((t) => !t.completed && t.progress === 0));
}

console.log('Progress v1/v2->v3 migration, quest rewards, idempotency, streak, storage, and scenario assertions passed.');
