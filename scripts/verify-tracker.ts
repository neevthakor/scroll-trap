import assert from 'node:assert/strict';
import {
  advanceActivity,
  createActivityState,
  formatActivityMs,
  getActivityTotals,
  IDLE_THRESHOLD_MS,
  loadActivityState,
  markInteraction,
} from '../src/game/tracker';

const day1 = 20000;
const t0 = 1_700_000_000_000;
let a = createActivityState(t0, day1);
assert.equal(a.mode, 'focused');

// 5s focused
a = advanceActivity(a, { nowMs: t0 + 5000, dayKey: day1, isVisible: true, inFeed: false, trackIdle: true });
assert.equal(a.mode, 'focused');
assert.equal(a.focusedMs, 5000);

// Enter Feed for 4s
a = advanceActivity(a, { nowMs: t0 + 9000, dayKey: day1, isVisible: true, inFeed: true, trackIdle: true });
assert.equal(a.mode, 'feed');
assert.equal(a.feedMs, 4000);
assert.equal(a.feedOpens, 1);

// Switch tab away for 6s
a = advanceActivity(a, { nowMs: t0 + 15000, dayKey: day1, isVisible: false, inFeed: true, trackIdle: true });
assert.equal(a.mode, 'away');
assert.equal(a.awayMs, 6000);
assert.equal(a.tabSwitches, 1);

// Return and go idle beyond threshold
a = markInteraction(a, t0 + 15000);
a = advanceActivity(a, {
  nowMs: t0 + 15000 + IDLE_THRESHOLD_MS + 1000,
  dayKey: day1,
  isVisible: true,
  inFeed: false,
  trackIdle: true,
});
assert.equal(a.mode, 'idle');

// Backwards clock jump must never create negative durations
const beforeBack = { ...a };
a = advanceActivity(a, { nowMs: t0 + 1000, dayKey: day1, isVisible: true, inFeed: false, trackIdle: true });
assert.equal(a.focusedMs, beforeBack.focusedMs);
assert.equal(a.awayMs, beforeBack.awayMs);

// Totals & formatting
const totals = getActivityTotals(a);
assert.ok(totals.distractedMs === 10000);
assert.equal(formatActivityMs(65_000), '1m 05s');
assert.equal(formatActivityMs(3_720_000), '1h 2m');

// Midnight rollover resets cleanly
a = advanceActivity(a, { nowMs: t0 + 86_400_000, dayKey: day1 + 1, isVisible: true, inFeed: false, trackIdle: true });
assert.equal(a.dayKey, day1 + 1);
assert.equal(a.focusedMs, 0);
assert.equal(a.feedMs, 0);

// Corrupted / blocked storage safety
assert.equal(loadActivityState(() => '{bad', t0, day1).focusedMs, 0);
assert.equal(
  loadActivityState(() => {
    throw new Error('blocked');
  }, t0, day1).focusedMs,
  0
);

console.log('Real-time activity tracker, Feed/Away/Idle transitions, clock-jump safety, rollover, and storage assertions passed.');
