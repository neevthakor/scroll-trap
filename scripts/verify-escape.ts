import assert from 'node:assert/strict';
import { ESCAPE_BALANCE } from '../src/config/escapeBalance';
import {
  computeEscapeResult,
  escapeChooseFinal,
  escapeDismissNotification,
  escapeExitReveal,
  escapeLeaveFeed,
  escapeOpenFeed,
  escapeReadNotification,
  escapeSwipeFeed,
  escapeTickFeed,
  getAllEscapeScenarios,
  solveEscapeChallenge,
  startEscapeRun,
} from '../src/game/escape';
import { buildCustomScenario } from '../src/game/customScenario';
import { finishEscapeRun, initialProgress, loadProgress } from '../src/game/progress';

// 1. Every scenario (all 8 + custom generated) & every mini-challenge has a valid deterministic solution
const customTest = buildCustomScenario({
  goal: 'Practice guitar 30 minutes',
  theme: 'creative',
  distraction: 'shopping',
  vibe: 'realistic',
  deadlineHour: 20,
});
for (const scenario of [...getAllEscapeScenarios(), customTest]) {
  for (const ch of scenario.challengePool) {
    if (ch.kind === 'focus_sequence') {
      assert.equal(ch.steps.length, 3, `${ch.id} must have 3 steps`);
      assert.ok(ch.distractor.length > 0 && !ch.steps.includes(ch.distractor));
    } else {
      assert.ok(
        ch.options.some((o) => o.id === ch.correctId),
        `${ch.id} correctId must exist in options`
      );
    }
  }
}

// Verify custom generated story runs end-to-end
let custRun = startEscapeRun('custom', 42, false, customTest);
assert.equal(custRun.rounds.length, 3);
custRun = solveEscapeChallenge(custRun, true);
custRun = escapeDismissNotification(custRun);
custRun = solveEscapeChallenge(custRun, true);
custRun = escapeReadNotification(custRun);
custRun = solveEscapeChallenge(custRun, true);
custRun = escapeDismissNotification(custRun);
custRun = escapeChooseFinal(custRun, 'ship_and_rest');
assert.equal(custRun.phase, 'results');

// 2. Full no-Feed perfect run -> Goal achieved, high score, awards coins ONCE
let perfect = startEscapeRun('exam', ESCAPE_BALANCE.DEMO_SEED, false);
for (let r = 0; r < perfect.rounds.length; r += 1) {
  assert.equal(perfect.phase, 'challenge');
  perfect = solveEscapeChallenge(perfect, true);
  assert.equal(perfect.phase, 'notification');
  const notif = perfect.rounds[perfect.roundIndex].notification;
  perfect = notif.isImportant
    ? escapeReadNotification(perfect)
    : escapeDismissNotification(perfect);
}
assert.equal(perfect.phase, 'final');
perfect = escapeChooseFinal(perfect, 'ship_and_rest');
assert.equal(perfect.phase, 'results');
const perfectRes = computeEscapeResult(perfect);
assert.equal(perfectRes.outcome, 'achieved');
assert.ok(perfectRes.score >= 900, `Expected high score on perfect run (got ${perfectRes.score})`);
assert.ok(perfectRes.coinsEarned > 0);
assert.equal(perfect.feedVisits, 0);

// Idempotent coin award
const blank = initialProgress();
const a1 = finishEscapeRun(blank, {
  runId: perfect.runId,
  score: perfectRes.score,
  coinsEarned: perfectRes.coinsEarned,
  demoMode: false,
});
assert.equal(a1.awarded, true);
assert.equal(a1.next.coins, perfectRes.coinsEarned);
assert.equal(a1.next.gamesPlayed, 1);
const a2 = finishEscapeRun(a1.next, {
  runId: perfect.runId,
  score: perfectRes.score,
  coinsEarned: perfectRes.coinsEarned,
  demoMode: false,
});
assert.equal(a2.awarded, false);
assert.equal(a2.next.coins, a1.next.coins);

// 3. Wrong challenge answer costs simulated time & focus, stays on challenge for retry
let retryRun = startEscapeRun('coding', 12345, false);
const minBeforeWrong = retryRun.gameMinutes;
const focusBeforeWrong = retryRun.focus;
retryRun = solveEscapeChallenge(retryRun, false);
assert.equal(retryRun.phase, 'challenge', 'Mistake must be recoverable on same round');
assert.equal(retryRun.gameMinutes, minBeforeWrong + ESCAPE_BALANCE.CHALLENGE_WRONG_COST_MIN);
assert.equal(retryRun.focus, focusBeforeWrong - ESCAPE_BALANCE.CHALLENGE_WRONG_FOCUS_COST);
retryRun = solveEscapeChallenge(retryRun, true);
assert.equal(retryRun.phase, 'notification');

// 4. Feed path: swipe adds simulated time, explicit Leave triggers Reveal, continues cleanly to Results
let feedRun = startEscapeRun('internship', ESCAPE_BALANCE.DEMO_SEED, false);
feedRun = solveEscapeChallenge(feedRun, true);
const minBeforeFeed = feedRun.gameMinutes;
feedRun = escapeOpenFeed(feedRun);
assert.equal(feedRun.phase, 'feed');
feedRun = escapeSwipeFeed(feedRun, 'next');
feedRun = escapeSwipeFeed(feedRun, 'next');
for (let i = 0; i < 20; i += 1) feedRun = escapeTickFeed(feedRun, 0.1);
feedRun = escapeLeaveFeed(feedRun);
assert.equal(feedRun.phase, 'reveal');
assert.ok(
  feedRun.gameMinutes - minBeforeFeed >= ESCAPE_BALANCE.FEED_SWIPE_COST_MIN * 2,
  'Swipes inside Feed must accumulate simulated time'
);
feedRun = escapeExitReveal(feedRun);
assert.equal(feedRun.phase, 'challenge');
feedRun = solveEscapeChallenge(feedRun, true);
feedRun = escapeDismissNotification(feedRun);
feedRun = solveEscapeChallenge(feedRun, true);
feedRun = escapeDismissNotification(feedRun);
assert.equal(feedRun.phase, 'final');
feedRun = escapeChooseFinal(feedRun, 'final_sprint');
assert.equal(feedRun.phase, 'results');
assert.ok(computeEscapeResult(feedRun).breakdown.feedPenalty > 0);

// 5. Demo mode awards 0 permanent coins and does NOT increment gamesPlayed
let demo = startEscapeRun('exam', ESCAPE_BALANCE.DEMO_SEED, true);
for (let r = 0; r < demo.rounds.length; r += 1) {
  demo = solveEscapeChallenge(demo, true);
  demo = escapeDismissNotification(demo);
}
demo = escapeChooseFinal(demo, 'ship_and_rest');
assert.equal(computeEscapeResult(demo).coinsEarned, 0);
const demoSettle = finishEscapeRun(a1.next, {
  runId: demo.runId,
  score: computeEscapeResult(demo).score,
  coinsEarned: 0,
  demoMode: true,
});
assert.equal(demoSettle.awarded, false);
assert.equal(demoSettle.next.gamesPlayed, a1.next.gamesPlayed);

// 6. v2 -> v3 migration preserves questStreak, coins, cosmetics & history
const v2Save = {
  version: 2,
  coins: 95,
  streak: 1,
  lastDay: 20000,
  paidRuns: 1,
  challenged: false,
  runs: 2,
  questStreak: 3,
  questLastDay: 20000,
  totalQuests: 4,
  honestCheckIns: 4,
  awardedQuestIds: ['q1', 'q2'],
  questHistory: [{ id: 'q1', task: 'Study', firstStep: 'Open ch 1', plannedMin: 5, actualMs: 300000, outcome: 'completed', distraction: null, coinsAwarded: 30, localDay: 20000 }],
  unlocked: ['quest_first', 'quest_days_3'],
  owned: ['ocean', 'bare', 'berry', 'warm', 'dust', 'sprout'],
  equipped: { desk: 'ocean', plant: 'sprout', phone: 'berry', light: 'warm', effect: 'dust' },
};
const migV2 = loadProgress(() => JSON.stringify(v2Save));
assert.equal(migV2.version, 3);
assert.equal(migV2.coins, 95);
assert.equal(migV2.questStreak, 3);
assert.equal(migV2.totalQuests, 4);
assert.equal(migV2.gamesPlayed, 0);
assert.deepEqual(migV2.owned, v2Save.owned);

console.log('Escape the Day challenges, Feed/no-Feed paths, scoring, demo zero-reward, idempotency, and v2->v3 migration assertions passed.');
