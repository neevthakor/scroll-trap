import type { TaskId, TaskDefinition } from '../config/balance';

export type ScreenMode =
  | 'landing'
  | 'intro'
  | 'game'
  | 'feed'
  | 'reveal'
  | 'decision'
  | 'pause'
  | 'results';

export type DayBand = 'morning' | 'afternoon' | 'evening' | 'night';

export type OnboardingStep = 'pick_task' | 'hold_work' | 'dismiss_notif' | 'done';

export interface TaskState {
  id: TaskId;
  title: string;
  firstStep: string;
  icon: 'bug' | 'briefcase' | 'file-text' | 'book-open' | 'dumbbell';
  workSeconds: number;
  progress: number; // 0..1
  deadlineMin: number;
  deadlineLabel: string;
  completed: boolean;
  completedAtMin: number | null;
  missed: boolean; // deadline passed before completion
  usedTwoMinuteStart: boolean;
}

export interface NotificationItem {
  id: number;
  title: string;
  body: string;
  category: 'video' | 'social' | 'chat' | 'debate' | 'offer' | 'episode' | 'personal';
  ageSec: number;
  buzzing: boolean;
  band: DayBand;
  isRebound: boolean;
}

export type TimelineKind = 'work' | 'feed' | 'break' | 'idle' | 'sleep';

export interface TimelineSegment {
  kind: TimelineKind;
  startMin: number;
  endMin: number;
  taskId?: TaskId;
}

export interface FeedRevealData {
  enteredAtMin: number;
  exitedAtMin: number;
  lostGameMin: number;
  cardsSwiped: number;
  missedDeadlines: { id: TaskId; title: string; deadlineLabel: string }[];
  startBand: DayBand;
  endBand: DayBand;
  fromFinalDecision: boolean;
}

export type SoundCue =
  | { type: 'notif_spawn'; band: DayBand; id: number }
  | { type: 'notif_buzz'; id: number }
  | { type: 'notif_dismiss' }
  | { type: 'feed_enter' }
  | { type: 'feed_swipe'; count: number }
  | { type: 'feed_reveal' }
  | { type: 'task_complete'; taskId: TaskId }
  | { type: 'ability_two_min' }
  | { type: 'ability_focus' }
  | { type: 'ability_break' }
  | { type: 'ability_phone_away' }
  | { type: 'task_switch' }
  | { type: 'final_decision' }
  | { type: 'day_end'; slept: boolean }
  | { type: 'click' };

export interface GameState {
  screen: ScreenMode;
  previousScreen: Exclude<ScreenMode, 'pause'>;
  demoMode: boolean;
  seed: number;
  rngState: number;

  // Time
  gameMinutes: number; // 480..1440
  elapsedRealSec: number;
  introElapsedSec: number;
  dayDurationSec: number;

  // Resources
  focus: number; // 0..100
  energy: number; // 0..100
  streak: number;
  longestStreak: number;

  // Tasks
  tasks: TaskState[];
  selectedTaskId: TaskId | null;
  refocusRemainingSec: number;
  isHoldingWork: boolean;
  onboardingWorkHeldSec: number;

  // Abilities
  focusModeRemainingSec: number;
  focusModeCooldownSec: number;
  breakRemainingSec: number;
  breakCooldownSec: number;
  phoneAwayRemainingSec: number;
  phoneAwayUsed: boolean;

  // Notifications
  notifications: NotificationItem[];
  nextNotificationId: number;
  nextNotificationInSec: number;
  firstNotificationSpawned: boolean;
  reboundWindowSec: number;
  reboundPending: boolean;

  // The Feed
  feedStartMin: number;
  feedCardIndex: number;
  feedCardsSwipedThisVisit: number;
  totalFeedCardsSwiped: number;
  putItDownHoldSec: number;
  isHoldingPutItDown: boolean;
  feedFromFinalDecision: boolean;
  reveal: FeedRevealData | null;

  // Final Decision
  finalDecisionShown: boolean;
  finalDecisionChoice: 'sleep' | 'episode' | null;

  // Onboarding
  onboardingStep: OnboardingStep;
  hasPickedTask: boolean;

  // Telemetry & Timeline
  timeline: TimelineSegment[];
  feedEntries: number;
  feedReboundEntries: number;
  totalFeedGameMin: number;
  distractionsResisted: number;
  notificationsIgnoredToBuzz: number;
  taskSwitches: number;
  breaksTaken: number;
  twoMinuteStartsUsed: number;
  focusModesUsed: number;

  // Ephemeral UI / Audio signals
  soundCueSeq: number;
  lastSoundCue: SoundCue | null;
  justCompletedTaskId: TaskId | null;
  toastMessage: string | null;
  toastRemainingSec: number;
  endedByMidnight: boolean;
  dayFinished: boolean;
}

export type GameAction =
  | { type: 'START_DAY'; tasks?: readonly TaskDefinition[]; seed?: number; demoMode?: boolean }
  | { type: 'SKIP_INTRO' }
  | { type: 'TICK'; dt: number }
  | { type: 'SELECT_TASK'; taskId: TaskId }
  | { type: 'SET_HOLDING_WORK'; holding: boolean }
  | { type: 'USE_TWO_MINUTE_START' }
  | { type: 'USE_FOCUS_MODE' }
  | { type: 'USE_CONTROLLED_BREAK' }
  | { type: 'USE_PHONE_AWAY' }
  | { type: 'DISMISS_NOTIFICATION'; id?: number }
  | { type: 'ENTER_FEED'; notificationId?: number }
  | { type: 'SWIPE_FEED'; direction?: 'next' | 'prev' }
  | { type: 'SET_HOLDING_PUT_IT_DOWN'; holding: boolean }
  | { type: 'EXIT_REVEAL' }
  | { type: 'CHOOSE_SLEEP' }
  | { type: 'CHOOSE_ONE_MORE_EPISODE' }
  | { type: 'TOGGLE_PAUSE' }
  | { type: 'FORCE_PAUSE' }
  | { type: 'RESUME' }
  | { type: 'RETURN_LANDING' }
  | { type: 'PLAY_AGAIN' };

export type RankId = 'feed_captive' | 'recovering_scroller' | 'focus_fighter' | 'attention_master';

export interface ScoreSummary {
  score: number;
  rankId: RankId;
  rankLabel: string;
  rankDescription: string;
  tasksCompleted: number;
  totalTasks: number;
  tasksOnTime: number;
  timeLostGameMin: number;
  distractionsResisted: number;
  longestStreak: number;
  sleptOnTime: boolean;
  takeawayTitle: string;
  takeawayText: string;
  actionTonight: string;
  breakdown: {
    tasks: number;
    onTimeBonus: number;
    distractions: number;
    streak: number;
    sleepBonus: number;
    feedPenalty: number;
    switchPenalty: number;
    episodePenalty: number;
  };
}
