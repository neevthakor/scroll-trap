import { achievements, challenges, defaults, items, rewards, type Slot } from '../config/rewards';
import type { GameState } from './types';

export const key = 'scroll_trap_progress_v1';
export interface Progress {
  version: 1;
  coins: number;
  streak: number;
  lastDay: number | null;
  paidRuns: number;
  challenged: boolean;
  runs: number;
  unlocked: string[];
  owned: string[];
  equipped: Record<Slot, string>;
}

export function initialProgress(): Progress {
  return {
    version: 1, coins: 0, streak: 0, lastDay: null, paidRuns: 0, challenged: false, runs: 0,
    unlocked: [], owned: Object.values(defaults), equipped: { ...defaults },
  };
}

// Count local calendar dates, independent of how many hours a DST day contains.
export function localDay(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function challenge(day: number) {
  return challenges[((day % challenges.length) + challenges.length) % challenges.length];
}

export function currentStreak(p: Progress, today: number) {
  return p.lastDay !== null && (p.lastDay === today || p.lastDay === today - 1) ? p.streak : 0;
}

function valid(value: unknown): value is Progress {
  if (!value || typeof value !== 'object') return false;
  const p = value as Progress;
  return p.version === 1 && [p.coins, p.streak, p.paidRuns, p.runs].every(n => Number.isSafeInteger(n) && n >= 0 && n < 1e12)
    && typeof p.challenged === 'boolean' && p.paidRuns <= rewards.paidRuns && p.runs >= p.streak
    && (p.lastDay === null ? !p.streak && !p.challenged && !p.paidRuns :
      Number.isInteger(p.lastDay) && Math.abs(p.lastDay) <= 1e8 && p.streak > 0 && p.paidRuns > 0)
    && Array.isArray(p.unlocked) && p.unlocked.every(id => achievements.some(a => a.id === id))
    && new Set(p.unlocked).size === p.unlocked.length
    && Array.isArray(p.owned) && p.owned.every(id => items.some(i => i.id === id))
    && new Set(p.owned).size === p.owned.length && Object.values(defaults).every(id => p.owned.includes(id))
    && !!p.equipped && (Object.keys(defaults) as Slot[]).every(slot =>
      items.some(i => i.slot === slot && i.id === p.equipped[slot] && p.owned.includes(i.id)));
}

export function loadProgress(get = () => localStorage.getItem(key)): Progress {
  try {
    const value: unknown = JSON.parse(get() ?? 'null');
    if (valid(value)) return value;
  } catch { /* Private mode or malformed JSON. */ }
  return initialProgress();
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(key, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}

export type Receipt = { lines: { name: string; coins: number }[]; reset: boolean; capped: boolean };

export function finish(p: Progress, state: GameState, run: number, day: number) {
  if (!state.dayFinished || state.screen !== 'results' || run !== p.runs + 1) return null;
  const same = day === p.lastDay;
  const streak = currentStreak(p, day) + Number(!same);
  const paid = same ? p.paidRuns : 0;
  const capped = paid >= rewards.paidRuns;
  const lines: Receipt['lines'] = [];
  const unlocked = [...p.unlocked];
  if (!capped) {
    lines.push({ name: 'Day complete', coins: rewards.day });
    const done = state.tasks.filter(t => t.completed).length;
    if (done) lines.push({ name: 'Tasks × ' + done, coins: rewards.task * done });
  }
  let challenged = same && p.challenged;
  if (!challenged && challenge(day).met(state)) {
    lines.push({ name: 'Daily · ' + challenge(day).label, coins: rewards.challenge });
    challenged = true;
  }
  for (const a of achievements) {
    if (!unlocked.includes(a.id) && a.met(state, streak)) {
      lines.push({ name: a.name, coins: a.coins });
      unlocked.push(a.id);
    }
  }
  const next: Progress = {
    ...p, runs: run, streak, lastDay: day, paidRuns: Math.min(rewards.paidRuns, paid + 1), challenged,
    unlocked, coins: p.coins + lines.reduce((sum, line) => sum + line.coins, 0),
  };
  return { next, receipt: { lines, reset: p.lastDay !== null && !same && streak === 1, capped } };
}

export function equip(p: Progress, id: string): Progress {
  const item = items.find(i => i.id === id);
  if (!item || p.equipped[item.slot] === id) return p;
  const owned = p.owned.includes(id);
  const cost = owned ? 0 : item.cost;
  if (cost > p.coins) return p;
  return {
    ...p, coins: p.coins - cost, owned: owned ? p.owned : [...p.owned, id],
    equipped: { ...p.equipped, [item.slot]: id },
  };
}
