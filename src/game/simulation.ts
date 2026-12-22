import { BALANCE, type TaskDefinition } from '../config/balance';
import { createInitialState, gameReducer } from './reducer';
import type { GameState, TimelineSegment } from './types';

export interface SimulatedDayResult {
  timeline: TimelineSegment[];
  tasksCompleted: number;
  sleptOnTime: boolean;
  finalState: GameState;
}

/**
 * Simulates the exact same seeded day with a focused player who keeps their
 * phone away, uses abilities sensibly, dismisses distractions, and sleeps at 10:30 PM.
 */
export function simulateFocusedDay(seed: number, demoMode = false, tasks?: readonly TaskDefinition[]): SimulatedDayResult {
  let state = createInitialState(seed, demoMode);
  state = gameReducer(state, { type: 'START_DAY', seed, demoMode, tasks });
  state = gameReducer(state, { type: 'SKIP_INTRO' });

  const dt = 0.05;
  const maxSteps = Math.ceil((state.dayDurationSec + 30) / dt);

  for (let i = 0; i < maxSteps; i += 1) {
    if (state.screen === 'results') break;

    if (state.screen === 'decision') {
      state = gameReducer(state, { type: 'CHOOSE_SLEEP' });
      break;
    }

    if (state.screen === 'game') {
      // Dismiss any notification immediately
      while (state.notifications.length > 0) {
        state = gameReducer(state, { type: 'DISMISS_NOTIFICATION' });
      }

      // Select earliest-deadline incomplete task if none selected
      if (!state.selectedTaskId) {
        const nextTask = state.tasks
          .filter((t) => !t.completed)
          .sort((a, b) => a.deadlineMin - b.deadlineMin)[0];
        if (nextTask) {
          state = gameReducer(state, { type: 'SELECT_TASK', taskId: nextTask.id });
        }
      }

      // Use Two-Minute Start on active task
      const active = state.tasks.find((t) => t.id === state.selectedTaskId);
      if (active && !active.completed && !active.usedTwoMinuteStart && state.breakRemainingSec <= 0) {
        state = gameReducer(state, { type: 'USE_TWO_MINUTE_START' });
      }

      // Use Phone Away once the evening ramp starts
      if (!state.phoneAwayUsed && state.gameMinutes >= BALANCE.AFTERNOON_END_MIN && state.breakRemainingSec <= 0) {
        state = gameReducer(state, { type: 'USE_PHONE_AWAY' });
      }

      // Use Focus Mode whenever off cooldown
      if (
        state.focusModeCooldownSec <= 0 &&
        state.focusModeRemainingSec <= 0 &&
        state.selectedTaskId &&
        state.breakRemainingSec <= 0
      ) {
        state = gameReducer(state, { type: 'USE_FOCUS_MODE' });
      }

      // Take a Controlled Break if energy dips near the low threshold
      if (
        state.energy <= BALANCE.ENERGY_LOW_THRESHOLD + 4 &&
        state.breakCooldownSec <= 0 &&
        state.breakRemainingSec <= 0 &&
        state.tasks.some((t) => !t.completed)
      ) {
        state = gameReducer(state, { type: 'USE_CONTROLLED_BREAK' });
      }

      // Hold Work if there's an active task and not on break
      if (state.selectedTaskId && state.breakRemainingSec <= 0 && !state.isHoldingWork) {
        state = gameReducer(state, { type: 'SET_HOLDING_WORK', holding: true });
      }
    }

    state = gameReducer(state, { type: 'TICK', dt });
  }

  return {
    timeline: state.timeline,
    tasksCompleted: state.tasks.filter((t) => t.completed).length,
    sleptOnTime: state.finalDecisionChoice === 'sleep',
    finalState: state,
  };
}
