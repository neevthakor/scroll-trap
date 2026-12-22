export type TaskId = 'bug' | 'internship' | 'assignment' | 'study' | 'exercise';

export interface TaskDefinition {
  id: TaskId;
  title: string;
  workSeconds: number;
  deadlineMin: number;
  deadlineLabel: string;
  firstStep: string;
  icon: 'bug' | 'briefcase' | 'file-text' | 'book-open' | 'dumbbell';
}

export const BALANCE = {
  // Day timeline (8:00 AM -> 12:00 AM = 960 game minutes)
  DAY_START_MIN: 8 * 60,
  DAY_END_MIN: 24 * 60,
  DAY_TOTAL_GAME_MIN: 16 * 60,
  FINAL_DECISION_MIN: 22 * 60 + 30,
  MORNING_END_MIN: 12 * 60,
  AFTERNOON_END_MIN: 18 * 60,

  // Real-time pacing
  DAY_DURATION_SEC: 150,
  DEMO_DAY_DURATION_SEC: 75,
  FEED_SPEED_MULTIPLIER: 4,
  INTRO_DURATION_SEC: 4.6,
  INTRO_LINE_SPLIT_SEC: 2.2,
  HEARTBEAT_LAST_SEC: 20,
  MAX_DT_SEC: 0.1,
  DEFAULT_SEED: 20261222,

  // Hold & switch controls
  PUT_IT_DOWN_HOLD_SEC: 1.5,
  REFOCUS_DURATION_SEC: 2.0,
  WORK_ONBOARDING_HOLD_SEC: 0.35,
  DISMISS_HOLD_MIN_SEC: 0.25,
  DISMISS_HOLD_MAX_SEC: 1.25,

  // Resources: Focus (0-100)
  FOCUS_START: 75,
  FOCUS_MIN: 0,
  FOCUS_MAX: 100,
  FOCUS_FEED_COST: 30,
  FOCUS_RECOVERY_PER_SEC: 1.3,
  FOCUS_DISMISS_BONUS: 0,
  FOCUS_BUZZ_DRAIN_PER_SEC: 2.8,
  FOCUS_IMPORTANT_MISSED_COST: 12,
  FOCUS_SPEED_BASE: 0.5,
  FOCUS_SPEED_DIVISOR: 200,

  // Tempting low-energy / low-focus Feed offer
  FEED_TEMPT_ENERGY_THRESHOLD: 62,
  FEED_TEMPT_FOCUS_THRESHOLD: 58,
  FEED_TEMPT_ENERGY_BOOST: 14,
  FEED_TEMPT_FOCUS_BOOST: 10,

  // Resources: Energy (0-100)
  ENERGY_START: 100,
  ENERGY_MIN: 0,
  ENERGY_MAX: 100,
  ENERGY_DRAIN_PER_SEC: 0.7,
  ENERGY_LOW_THRESHOLD: 25,
  ENERGY_LOW_SPEED_MULT: 0.5,

  // Abilities
  TWO_MINUTE_START_BOOST: 0.15,
  FOCUS_MODE_DURATION_SEC: 10,
  FOCUS_MODE_COOLDOWN_SEC: 25,
  FOCUS_MODE_SPEED_MULT: 1.3,
  CONTROLLED_BREAK_ENERGY_GAIN: 25,
  CONTROLLED_BREAK_GAME_MIN_COST: 30,
  CONTROLLED_BREAK_COOLDOWN_SEC: 20,
  CONTROLLED_BREAK_VISUAL_SEC: 2.2,
  PHONE_AWAY_SILENCE_SEC: 20,

  // Notifications
  FIRST_NOTIFICATION_SEC: 6,
  MAX_NOTIFICATIONS: 3,
  NOTIFICATION_BUZZ_AFTER_SEC: 6,
  NOTIFICATION_INTERVAL_MORNING_SEC: 12,
  NOTIFICATION_INTERVAL_AFTERNOON_SEC: 7,
  NOTIFICATION_INTERVAL_EVENING_SEC: 4,
  NOTIFICATION_INTERVAL_JITTER: 0.15,
  FEED_REBOUND_DELAY_SEC: 4.5,
  FEED_REBOUND_WINDOW_SEC: 25,
  IMPORTANT_MENTOR_MIN: 10 * 60 + 20,
  IMPORTANT_RUBRIC_MIN: 13 * 60 + 30,
  IMPORTANT_DEADLINE_SHIFT_MIN: 120,
  IMPORTANT_MISSED_PROGRESS_PENALTY: 0.15,
  IMPORTANT_MISSED_EXTRA_WORK_SEC: 4,
  IMPORTANT_RUBRIC_HANDLED_BOOST: 0.08,

  // Scoring & Ranks (no points for merely dismissing or streaks)
  SCORE_TASK_COMPLETED: 240,
  SCORE_TASK_ON_TIME_BONUS: 100,
  SCORE_IMPORTANT_HANDLED: 120,
  SCORE_IMPORTANT_MISSED_PENALTY: 220,
  SCORE_FEED_MINUTE_PENALTY: 3.5,
  SCORE_FEED_ENTRY_PENALTY: 80,
  SCORE_SLEEP_BONUS: 240,
  SCORE_ONE_MORE_EPISODE_PENALTY: 140,
  SCORE_TASK_SWITCH_PENALTY: 15,

  RANK_RECOVERING_MIN: 400,
  RANK_FIGHTER_MIN: 1100,
  RANK_MASTER_MIN: 1950,

  // Takeaway thresholds
  TAKEAWAY_MANY_SWITCHES: 4,
  TAKEAWAY_MANY_BREAKS: 3,
  TAKEAWAY_GOOD_FOCUS_TASKS: 4,

  // Storage keys
  STORAGE_BEST_SCORE_KEY: 'scroll_trap_best_score_v1',
  STORAGE_MUTED_KEY: 'scroll_trap_muted_v1',
  STORAGE_TRIGGER_KEY: 'scroll_trap_trigger_v1',
} as const;

export const TASK_DEFINITIONS: readonly TaskDefinition[] = [
  {
    id: 'bug',
    title: 'Fix project bug',
    workSeconds: 18,
    deadlineMin: 15 * 60,
    deadlineLabel: '3 PM',
    firstStep: 'Reproduce it',
    icon: 'bug',
  },
  {
    id: 'internship',
    title: 'Internship task',
    workSeconds: 24,
    deadlineMin: 18 * 60,
    deadlineLabel: '6 PM',
    firstStep: 'Read the ticket',
    icon: 'briefcase',
  },
  {
    id: 'assignment',
    title: 'Assignment',
    workSeconds: 28,
    deadlineMin: 21 * 60,
    deadlineLabel: '9 PM',
    firstStep: 'Write the title',
    icon: 'file-text',
  },
  {
    id: 'study',
    title: 'Study for exam',
    workSeconds: 30,
    deadlineMin: 24 * 60,
    deadlineLabel: '12 AM',
    firstStep: 'Open chapter 1',
    icon: 'book-open',
  },
  {
    id: 'exercise',
    title: 'Exercise',
    workSeconds: 12,
    deadlineMin: 24 * 60,
    deadlineLabel: '12 AM',
    firstStep: 'Wear shoes',
    icon: 'dumbbell',
  },
] as const;

export const STORAGE_VERSION = 1;
