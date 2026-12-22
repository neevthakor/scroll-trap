import assert from 'node:assert/strict';
import {
  getStorySummary,
  startStory,
  storyChooseDismiss,
  storyChooseRead,
  storyExitReveal,
  storyOpenFeed,
  storySwipeFeed,
  storyTickFeed,
} from '../src/game/story';
import {
  formatCountdown,
  loadActiveQuest,
  pauseActiveQuest,
  resumeActiveQuest,
  startActiveQuest,
  syncActiveQuest,
  validateQuestDraft,
} from '../src/game/quest';

// 1. Story path: avoid Feed completely & read important update -> meets deadline
let sGood = startStory('internship');
assert.equal(sGood.phase, 'playing');
sGood = storyChooseDismiss(sGood); // beat 1: short video
sGood = storyChooseRead(sGood); // beat 2: mentor deadline shift
assert.equal(sGood.importantRead, 1);
sGood = storyChooseDismiss(sGood); // beat 3: group chat
sGood = storyChooseDismiss(sGood); // beat 4: quick break offer
assert.equal(sGood.phase, 'done');
assert.equal(sGood.feedVisits, 0);
assert.equal(sGood.totalFeedLostMin, 0);
const goodSummary = getStorySummary(sGood);
assert.equal(goodSummary.metDeadline, true);

// 2. Story path: open Feed -> clock advances 4x -> hold Put it down 1.5s -> Reveal -> done
let sFeed = startStory('exam');
const beforeFeedMin = sFeed.gameMinutes;
sFeed = storyOpenFeed(sFeed);
assert.equal(sFeed.phase, 'feed');
sFeed = storySwipeFeed(sFeed, 'next');
assert.equal(sFeed.feedCardsSwiped, 1);
for (let i = 0; i < 60; i += 1) {
  sFeed = storyTickFeed(sFeed, 0.1);
}
assert.ok(sFeed.gameMinutes - beforeFeedMin > 150, '6s in story Feed must lose >150 simulated min at 4x');
sFeed = { ...sFeed, isHoldingPutItDown: true };
for (let i = 0; i < 16; i += 1) {
  sFeed = storyTickFeed(sFeed, 0.1);
}
assert.equal(sFeed.phase, 'reveal', 'Holding Put it down 1.5s must reveal time lost');
assert.ok((sFeed.reveal?.lostGameMin ?? 0) > 180);
sFeed = storyExitReveal(sFeed);
assert.equal(sFeed.phase, 'playing');
assert.ok(sFeed.totalFeedLostMin > 180);

// 3. Story path: dismiss important message records miss
let sMiss = startStory('coding');
sMiss = storyChooseDismiss(sMiss); // beat 1
sMiss = storyChooseDismiss(sMiss); // beat 2 (Arjun teammate stack trace)
assert.equal(sMiss.importantMissed, 1);

// 4. Quest form validation
assert.equal(validateQuestDraft('', 'Open doc').valid, false);
assert.equal(validateQuestDraft('   ', '   ').valid, false);
assert.equal(validateQuestDraft('Task', '   ').valid, false);
assert.equal(validateQuestDraft('A'.repeat(65), 'Step').valid, false);
assert.equal(validateQuestDraft('Task', 'B'.repeat(95)).valid, false);
const okDraft = validateQuestDraft('  Study Ch 1  ', '  Open page 1  ');
assert.equal(okDraft.valid, true);
assert.equal(okDraft.cleanTask, 'Study Ch 1');
assert.equal(okDraft.cleanStep, 'Open page 1');

// 5. Timestamp-based Quest timer: start, pause, resume, background/refresh, clock jump backwards
const t0 = 1_700_000_000_000;
let q = startActiveQuest('Study Ch 1', 'Open page 1', 2, t0);
assert.equal(formatCountdown(q.remainingMs), '02:00');

// Advance 30s while running
q = syncActiveQuest(q, t0 + 30_000);
assert.equal(q.remainingMs, 90_000);
assert.equal(q.elapsedMs, 30_000);

// Pause freezes remaining time even if wall clock moves forward 5 min
q = pauseActiveQuest(q, t0 + 30_000);
q = syncActiveQuest(q, t0 + 330_000);
assert.equal(q.status, 'paused');
assert.equal(q.remainingMs, 90_000);

// Resume and test backwards clock jump (must NOT produce negative elapsed or >durationMs remaining)
q = resumeActiveQuest(q, t0 + 330_000);
q = syncActiveQuest(q, t0 + 200_000);
assert.equal(q.clockWarning, true);
assert.equal(q.remainingMs, 90_000);
assert.equal(q.elapsedMs, 30_000);

// Reload restores paused/running quest and reaches check-in when time expires while tab is hidden
const serialized = JSON.stringify(q);
const restored = loadActiveQuest(() => serialized, t0 + 300_000);
assert.ok(restored !== null);
assert.equal(restored!.status, 'checkin', 'Timer reaching zero while hidden transitions to checkin');
assert.equal(restored!.remainingMs, 0);
assert.equal(restored!.elapsedMs, 120_000);

// Corrupted active quest storage safely returns null
assert.equal(loadActiveQuest(() => '{bad json'), null);
assert.equal(
  loadActiveQuest(() => {
    throw new Error('blocked');
  }),
  null
);

console.log('Story flow, Feed 4x reveal, Quest validation, timestamp timer, clock-jump safety, and reload restore assertions passed.');
