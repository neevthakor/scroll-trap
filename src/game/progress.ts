import {
  achievements,
  allAchievementIds,
  challenges,
  defaults,
  items,
  questAchievements,
  rewards,
  type Slot,
} from '../config/rewards';
import type { QuestDistraction, QuestOutcome } from './quest';
import type { GameState } from './types';

export const key = 'scroll_trap_progress_v1';
export const INTRO_SEEN_KEY = 'scroll_trap_intro_seen_v1';

export interface QuestHistoryEntry {
  id: string;
  task: string;
  firstStep: string;
  plannedMin: number;
  actualMs: number;
  outcome: QuestOutcome;
  distraction: QuestDistraction | null;
  coinsAwarded: number;
  localDay: number;
}

export interface Progress {
  version: 3;
  coins: number;

  // Legacy simulation fields preserved cleanly from v1/v2 saves (separate from Focus Quest streak!)
  streak: number;
  lastDay: number | null;
  paidRuns: number;
  challenged: boolean;
  runs: number;

  // Escape the Day game mode
  gamesPlayed: number;
  bestGameScore: number;
  awardedGameRunIds: string[];

  // Real Focus Quest progression
  questStreak: number;
  questLastDay: number | null;
  totalQuests: number;
  honestCheckIns: number;
  awardedQuestIds: string[];
  questHistory: QuestHistoryEntry[];

  unlocked: string[];
  owned: string[];
  equipped: Record<Slot, string>;
}

export function initialProgress(): Progress {
  return {
    version: 3,
    coins: 0,
    streak: 0,
    lastDay: null,
    paidRuns: 0,
    challenged: false,
    runs: 0,
    gamesPlayed: 0,
    bestGameScore: 0,
    awardedGameRunIds: [],
    questStreak: 0,
    questLastDay: null,
    totalQuests: 0,
    honestCheckIns: 0,
    awardedQuestIds: [],
    questHistory: [],
    unlocked: [],
    owned: Object.values(defaults),
    equipped: { ...defaults },
  };
}

// Count local calendar dates, independent of how many hours a DST day contains.
export function localDay(date = new Date()): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function challenge(day: number) {
  return challenges[((day % challenges.length) + challenges.length) % challenges.length];
}

export function currentStreak(p: Pick<Progress, 'lastDay' | 'streak'>, today: number): number {
  return p.lastDay !== null && (p.lastDay === today || p.lastDay === today - 1) ? p.streak : 0;
}

export function currentQuestStreak(p: Pick<Progress, 'questLastDay' | 'questStreak'>, today: number): number {
  return p.questLastDay !== null && (p.questLastDay === today || p.questLastDay === today - 1)
    ? p.questStreak
    : 0;
}

function validCommon(p: Record<string, unknown>): boolean {
  const nums = [p.coins, p.streak, p.paidRuns, p.runs];
  if (!nums.every((n) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n < 1e12)) {
    return false;
  }
  if (typeof p.challenged !== 'boolean') return false;
  if ((p.paidRuns as number) > rewards.paidRuns) return false;
  if ((p.runs as number) < (p.streak as number)) return false;

  const validDay =
    p.lastDay === null
      ? !(p.streak as number) && !p.challenged && !(p.paidRuns as number)
      : typeof p.lastDay === 'number' &&
        Number.isInteger(p.lastDay) &&
        Math.abs(p.lastDay) <= 1e8 &&
        (p.streak as number) > 0 &&
        (p.paidRuns as number) > 0;
  if (!validDay) return false;

  if (!Array.isArray(p.unlocked) || !p.unlocked.every((id) => typeof id === 'string' && allAchievementIds.has(id))) {
    return false;
  }
  if (new Set(p.unlocked).size !== p.unlocked.length) return false;

  if (!Array.isArray(p.owned) || !p.owned.every((id) => typeof id === 'string' && items.some((i) => i.id === id))) {
    return false;
  }
  if (new Set(p.owned).size !== p.owned.length) return false;
  if (!Object.values(defaults).every((id) => (p.owned as string[]).includes(id))) return false;

  const equipped = p.equipped as Record<string, unknown> | null;
  if (!equipped || typeof equipped !== 'object') return false;
  return (Object.keys(defaults) as Slot[]).every((slot) =>
    items.some(
      (i) =>
        i.slot === slot &&
        i.id === equipped[slot] &&
        (p.owned as string[]).includes(i.id)
    )
  );
}

function validV2Fields(p: Record<string, unknown>): boolean {
  if (
    ![p.questStreak, p.totalQuests, p.honestCheckIns].every(
      (n) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n < 1e9
    )
  ) {
    return false;
  }
  const qDayValid =
    p.questLastDay === null
      ? (p.questStreak as number) === 0
      : typeof p.questLastDay === 'number' &&
        Number.isInteger(p.questLastDay) &&
        Math.abs(p.questLastDay) <= 1e8 &&
        (p.questStreak as number) > 0;
  if (!qDayValid) return false;
  if (!Array.isArray(p.awardedQuestIds) || !p.awardedQuestIds.every((id) => typeof id === 'string')) {
    return false;
  }
  if (!Array.isArray(p.questHistory)) return false;
  if (!p.questHistory.every((entry) => entry && typeof entry === 'object' && typeof (entry as QuestHistoryEntry).id === 'string')) {
    return false;
  }
  return true;
}

function validV3(value: unknown): value is Progress {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  if (p.version !== 3 || !validCommon(p) || !validV2Fields(p)) return false;
  if (
    ![p.gamesPlayed, p.bestGameScore].every(
      (n) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n < 1e9
    )
  ) {
    return false;
  }
  if (!Array.isArray(p.awardedGameRunIds) || !p.awardedGameRunIds.every((id) => typeof id === 'string')) {
    return false;
  }
  return true;
}

function migrateToV3(value: unknown): Progress | null {
  if (!value || typeof value !== 'object') return null;
  const p = value as Record<string, unknown>;
  if (p.version === 2 && validCommon(p) && validV2Fields(p)) {
    return {
      version: 3,
      coins: p.coins as number,
      streak: p.streak as number,
      lastDay: p.lastDay as number | null,
      paidRuns: p.paidRuns as number,
      challenged: p.challenged as boolean,
      runs: p.runs as number,
      gamesPlayed: 0,
      bestGameScore: 0,
      awardedGameRunIds: [],
      questStreak: p.questStreak as number,
      questLastDay: p.questLastDay as number | null,
      totalQuests: p.totalQuests as number,
      honestCheckIns: p.honestCheckIns as number,
      awardedQuestIds: [...(p.awardedQuestIds as string[])],
      questHistory: [...(p.questHistory as QuestHistoryEntry[])],
      unlocked: [...(p.unlocked as string[])],
      owned: [...(p.owned as string[])],
      equipped: { ...(p.equipped as Record<Slot, string>) },
    };
  }
  if (p.version === 1 && validCommon(p)) {
    // Preserve coins, owned/equipped cosmetics, legacy unlocked badges, and legacy run stats.
    return {
      version: 3,
      coins: p.coins as number,
      streak: p.streak as number,
      lastDay: p.lastDay as number | null,
      paidRuns: p.paidRuns as number,
      challenged: p.challenged as boolean,
      runs: p.runs as number,
      gamesPlayed: 0,
      bestGameScore: 0,
      awardedGameRunIds: [],
      questStreak: 0,
      questLastDay: null,
      totalQuests: 0,
      honestCheckIns: 0,
      awardedQuestIds: [],
      questHistory: [],
      unlocked: [...(p.unlocked as string[])],
      owned: [...(p.owned as string[])],
      equipped: { ...(p.equipped as Record<Slot, string>) },
    };
  }
  return null;
}

export function loadProgress(get: () => string | null = () => localStorage.getItem(key)): Progress {
  try {
    const value: unknown = JSON.parse(get() ?? 'null');
    if (validV3(value)) return value;
    const migrated = migrateToV3(value);
    if (migrated) return migrated;
  } catch {
    // Private mode or malformed JSON falls back safely.
  }
  return initialProgress();
}

export function finishEscapeRun(
  p: Progress,
  input: { runId: string; score: number; coinsEarned: number; demoMode: boolean }
): { next: Progress; awarded: boolean } {
  if (input.demoMode || p.awardedGameRunIds.includes(input.runId)) {
    return { next: p, awarded: false };
  }
  return {
    awarded: true,
    next: {
      ...p,
      coins: p.coins + Math.max(0, Math.round(input.coinsEarned)),
      gamesPlayed: p.gamesPlayed + 1,
      bestGameScore: Math.max(p.bestGameScore, Math.round(input.score)),
      awardedGameRunIds: [...p.awardedGameRunIds, input.runId].slice(-200),
    },
  };
}

export function saveProgress(p: Progress): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}

export function loadIntroSeen(): boolean {
  try {
    return localStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveIntroSeen(): void {
  try {
    localStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Ignore storage limits
  }
}

export type Receipt = { lines: { name: string; coins: number }[]; reset: boolean; capped: boolean };

/**
 * Legacy classic simulation reward handler (kept compatible with existing verify-progress checks).
 */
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
    const done = state.tasks.filter((t) => t.completed).length;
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
    ...p,
    runs: run,
    streak,
    lastDay: day,
    paidRuns: Math.min(rewards.paidRuns, paid + 1),
    challenged,
    unlocked,
    coins: p.coins + lines.reduce((sum, line) => sum + line.coins, 0),
  };
  return { next, receipt: { lines, reset: p.lastDay !== null && !same && streak === 1, capped } };
}

export interface QuestRewardReceipt {
  alreadyAwarded: boolean;
  totalCoins: number;
  lines: { name: string; coins: number }[];
  streakIncremented: boolean;
  streakReset: boolean;
  newQuestStreak: number;
}

/**
 * DailyQuest-inspired idempotent Focus Quest settlement.
 * Awards each quest session ID at most ONCE, never requires claiming "completed"
 * to earn the participation reward, and counts at most 1 streak day per local calendar date.
 */
export function finishQuest(
  p: Progress,
  input: {
    id: string;
    task: string;
    firstStep: string;
    plannedMin: number;
    actualMs: number;
    outcome: QuestOutcome;
    distraction: QuestDistraction | null;
  },
  day: number
): { next: Progress; receipt: QuestRewardReceipt } {
  if (p.awardedQuestIds.includes(input.id)) {
    return {
      next: p,
      receipt: {
        alreadyAwarded: true,
        totalCoins: 0,
        lines: [],
        streakIncremented: false,
        streakReset: false,
        newQuestStreak: currentQuestStreak(p, day),
      },
    };
  }

  // Ending early is recorded honestly without completion bonus or streak increment.
  if (input.outcome === 'early_exit') {
    const entry: QuestHistoryEntry = {
      id: input.id,
      task: input.task,
      firstStep: input.firstStep,
      plannedMin: input.plannedMin,
      actualMs: input.actualMs,
      outcome: 'early_exit',
      distraction: input.distraction,
      coinsAwarded: 0,
      localDay: day,
    };
    const next: Progress = {
      ...p,
      awardedQuestIds: [...p.awardedQuestIds, input.id].slice(-200),
      questHistory: [entry, ...p.questHistory].slice(0, 20),
    };
    return {
      next,
      receipt: {
        alreadyAwarded: false,
        totalCoins: 0,
        lines: [],
        streakIncremented: false,
        streakReset: false,
        newQuestStreak: currentQuestStreak(p, day),
      },
    };
  }

  const lines: { name: string; coins: number }[] = [
    { name: 'Focus Quest finished', coins: rewards.questSession },
  ];
  if (input.outcome === 'progress') {
    lines.push({ name: 'Honest progress bonus', coins: rewards.questProgressBonus });
  } else if (input.outcome === 'completed') {
    lines.push({ name: 'First step completed bonus', coins: rewards.questCompletedBonus });
  }

  // Streak increments at most once per local calendar date
  const sameDay = p.questLastDay === day;
  const activeBefore = currentQuestStreak(p, day);
  const newQuestStreak = sameDay ? activeBefore : activeBefore + 1;
  const streakReset = p.questLastDay !== null && !sameDay && newQuestStreak === 1;
  const totalQuests = p.totalQuests + 1;
  const honestCheckIns = p.honestCheckIns + 1;

  const unlocked = [...p.unlocked];
  for (const a of questAchievements) {
    if (!unlocked.includes(a.id) && a.met({ totalQuests, honestCheckIns, questStreak: newQuestStreak })) {
      lines.push({ name: `Achievement: ${a.name}`, coins: a.coins });
      unlocked.push(a.id);
    }
  }

  const totalCoins = lines.reduce((sum, l) => sum + l.coins, 0);
  const entry: QuestHistoryEntry = {
    id: input.id,
    task: input.task,
    firstStep: input.firstStep,
    plannedMin: input.plannedMin,
    actualMs: input.actualMs,
    outcome: input.outcome,
    distraction: input.distraction,
    coinsAwarded: totalCoins,
    localDay: day,
  };

  const next: Progress = {
    ...p,
    coins: p.coins + totalCoins,
    questStreak: newQuestStreak,
    questLastDay: day,
    totalQuests,
    honestCheckIns,
    unlocked,
    awardedQuestIds: [...p.awardedQuestIds, input.id].slice(-200),
    questHistory: [entry, ...p.questHistory].slice(0, 20),
  };

  return {
    next,
    receipt: {
      alreadyAwarded: false,
      totalCoins,
      lines,
      streakIncremented: !sameDay,
      streakReset,
      newQuestStreak,
    },
  };
}

export function equip(p: Progress, id: string): Progress {
  const item = items.find((i) => i.id === id);
  if (!item || p.equipped[item.slot] === id) return p;
  const owned = p.owned.includes(id);
  const cost = owned ? 0 : item.cost;
  if (cost > p.coins) return p;
  return {
    ...p,
    coins: p.coins - cost,
    owned: owned ? p.owned : [...p.owned, id],
    equipped: { ...p.equipped, [item.slot]: id },
  };
}
