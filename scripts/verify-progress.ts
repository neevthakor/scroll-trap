import assert from 'node:assert/strict';
import { initialProgress, loadProgress, currentStreak, localDay, finish, equip, challenge } from '../src/game/progress';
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
const first = finish(blank, state, 1, day)!;
assert.equal(first.next.streak, 1);
assert.equal(first.next.coins, 30 + 25 + 25 + 25 + 25 + 50 + 25);
assert.equal(finish(first.next, state, 1, day), null);
const second = finish(first.next, state, 2, day)!;
assert.equal(second.next.coins - first.next.coins, 55);
assert.equal(second.next.streak, 1);
assert.ok(!second.receipt.lines.some(l => l.name.startsWith('Daily')));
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
for (const [a,b] of [['2026-04-30','2026-05-01'],['2028-02-29','2028-03-01'],['2026-03-08','2026-03-09']]) {
  assert.equal(date(b) - date(a), 1);
}
const noTools = { ...state, phoneAwayUsed: false, focusModesUsed: 0, twoMinuteStartsUsed: 0 };
assert.equal(challenge(day).met(noTools), false);
const missed = finish(first.next, noTools, 2, day + 1)!;
assert.equal(missed.next.challenged, false);
assert.ok(finish(missed.next, state, 3, day + 1)!.next.challenged);

assert.equal(equip(blank, 'lime'), blank);
assert.equal(equip(blank, 'unknown'), blank);
const bought = equip({ ...blank, coins: 50 }, 'lime');
assert.equal(bought.coins, 0);
assert.equal(bought.equipped.phone, 'lime');
assert.equal(equip(bought, 'lime'), bought);
assert.deepEqual(equip(equip(bought, 'berry'), 'lime'), bought);
assert.deepEqual(loadProgress(() => JSON.stringify(bought)), bought);
assert.deepEqual(loadProgress(() => JSON.stringify(next.next)), next.next);
for (const raw of ['{', 'null', '[]', '{}', ...[{ version: 2 }, { coins: -1 }, { owned: null },
  { equipped: { ...blank.equipped, phone: 'lime' } }, { unlocked: ['bad'] }, { streak: 2 }]
  .map(change => JSON.stringify({ ...blank, ...change }))]) {
  assert.deepEqual(loadProgress(() => raw), blank);
}
assert.deepEqual(loadProgress(() => { throw Error('blocked'); }), blank);

for (const scenario of scenarios.keys()) {
  const tasks = planTasks({ scenario, title: '', step: '' });
  const sim = simulateFocusedDay(17, false, tasks);
  assert.equal(sim.finalState.screen, 'results');
  const replay = gameReducer(sim.finalState, { type: 'PLAY_AGAIN' });
  assert.deepEqual(replay.tasks.map(t => t.title), tasks.map(t => t.title));
  assert.ok(replay.tasks.every(t => !t.completed && t.progress === 0));
  assert.deepEqual(sim.timeline, simulateFocusedDay(17, false, tasks).timeline);
}
const custom = planTasks({ scenario: 1, title: 'a'.repeat(40), step: 'b'.repeat(40) });
assert.equal(custom[0].title.length, 24);
assert.equal(custom[0].firstStep.length, 32);
console.log('Progress, rewards, storage, shop, scenarios and replay assertions passed.');
