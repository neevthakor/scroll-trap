import type { GameState } from '../game/types';

export const rewards = { day: 30, task: 5, challenge: 25, paidRuns: 3 };

export const challenges = [
  { label: 'Use Focus Mode', met: (s: GameState) => s.focusModesUsed > 0 },
  { label: 'Use Phone Away', met: (s: GameState) => s.phoneAwayUsed },
  { label: 'Use Two-Minute Start', met: (s: GameState) => s.twoMinuteStartsUsed > 0 },
];

export const achievements = [
  { id: 'day', name: 'First Day Complete', goal: 'Finish your first day', coins: 25, met: () => true },
  { id: 'away', name: 'Put the Phone Down', goal: 'Use Phone Away', coins: 25, met: (s: GameState) => s.phoneAwayUsed },
  { id: 'three', name: 'Three Tasks Complete', goal: 'Finish 3 tasks in a run', coins: 50,
    met: (s: GameState) => s.tasks.filter(t => t.completed).length >= 3 },
  { id: 'focus', name: 'Focus Mode Used', goal: 'Activate Focus Mode', coins: 25, met: (s: GameState) => s.focusModesUsed > 0 },
  { id: 'streak', name: 'Three-Day Streak', goal: 'Finish days on 3 consecutive dates', coins: 100,
    met: (_: GameState, streak: number) => streak >= 3 },
];

export const defaults = { desk: 'ocean', plant: 'bare', phone: 'berry', light: 'warm', effect: 'dust' };
export type Slot = keyof typeof defaults;
export const items: { id: string; slot: Slot; name: string; cost: number; color: string }[] = [
  { id: 'ocean', slot: 'desk', name: 'Ocean', cost: 0, color: '#60e3d4' },
  { id: 'plum', slot: 'desk', name: 'Plum', cost: 75, color: '#c7a2ff' },
  { id: 'maple', slot: 'desk', name: 'Maple', cost: 90, color: '#ff9766' },
  { id: 'bare', slot: 'plant', name: 'Plain', cost: 0, color: '#b6cfe8' },
  { id: 'sprout', slot: 'plant', name: 'Sprout', cost: 45, color: '#71e78f' },
  { id: 'berry', slot: 'phone', name: 'Berry', cost: 0, color: '#fd81b5' },
  { id: 'lime', slot: 'phone', name: 'Lime', cost: 50, color: '#baff59' },
  { id: 'lemon', slot: 'phone', name: 'Lemon', cost: 60, color: '#ffdb49' },
  { id: 'warm', slot: 'light', name: 'Warm', cost: 0, color: '#ffb141' },
  { id: 'aurora', slot: 'light', name: 'Aurora', cost: 100, color: '#45fadc' },
  { id: 'dust', slot: 'effect', name: 'Dust', cost: 0, color: '#ffecc0' },
  { id: 'stars', slot: 'effect', name: 'Starlight', cost: 80, color: '#d6bcff' },
];
