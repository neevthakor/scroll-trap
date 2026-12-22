import { BALANCE } from '../config/balance';
import type { DayBand, FeedRevealData } from './types';
import { getDayBand } from './selectors';

export type StoryScenarioId = 'internship' | 'exam' | 'coding';

export interface StoryScenario {
  id: StoryScenarioId;
  title: string;
  goal: string;
  startMin: number;
  deadlineMin: number;
  deadlineLabel: string;
  description: string;
  beats: StoryBeat[];
}

export interface StoryBeat {
  id: string;
  timeAdvanceMin: number;
  sender: string;
  title: string;
  body: string;
  category: 'video' | 'chat' | 'personal' | 'offer' | 'social';
  isImportant: boolean;
  importantHint?: string; // Subtle realistic cue so choice is fair without killing uncertainty
  dismissEffect: {
    label: string;
    note: string;
    deadlinePenaltyMin?: number;
    timeCostMin?: number;
  };
  readEffect?: {
    label: string;
    note: string;
    deadlineShiftMin?: number;
    progressBonus?: number;
  };
  feedCtaLabel: string;
  feedStartCardIndex: number;
}

export interface StoryLogEntry {
  beatTitle: string;
  choice: 'feed' | 'dismiss' | 'read';
  note: string;
  lostFeedMin: number;
}

export interface StoryState {
  phase: 'pick' | 'playing' | 'feed' | 'reveal' | 'done';
  scenarioId: StoryScenarioId;
  beatIndex: number;
  gameMinutes: number;
  deadlineMin: number;
  deadlineLabel: string;
  taskProgress: number; // 0..100, simulated
  feedVisits: number;
  totalFeedLostMin: number;
  feedStartMin: number;
  feedCardIndex: number;
  feedCardsSwiped: number;
  putItDownHoldSec: number;
  isHoldingPutItDown: boolean;
  importantRead: number;
  importantMissed: number;
  dismissedCount: number;
  lastFeedback: string | null;
  reveal: FeedRevealData | null;
  log: StoryLogEntry[];
}

export const STORY_SCENARIOS: readonly StoryScenario[] = [
  {
    id: 'internship',
    title: 'Internship assignment',
    goal: 'Submit your dataset summary before standup',
    startMin: 9 * 60 + 30,
    deadlineMin: 12 * 60 + 30,
    deadlineLabel: '12:30 PM',
    description: '3 simulated hours left before your mentor reviews your work.',
    beats: [
      {
        id: 'i1',
        timeAdvanceMin: 15,
        sender: 'Short Clips',
        title: 'New short video',
        body: '“One trick seniors wish juniors knew — watch till the end.”',
        category: 'video',
        isImportant: false,
        dismissEffect: {
          label: 'Dismiss',
          note: 'Skipped the clip and stayed on your summary (+25% progress).',
          timeCostMin: 5,
        },
        feedCtaLabel: 'Open Feed',
        feedStartCardIndex: 0,
      },
      {
        id: 'i2',
        timeAdvanceMin: 20,
        sender: 'Maya · Mentor',
        title: 'Standup moved earlier',
        body: 'Quick heads-up: can you share your draft 45 min sooner today?',
        category: 'chat',
        isImportant: true,
        importantHint: 'Direct message · work',
        dismissEffect: {
          label: 'Dismiss',
          note: 'Missed Maya’s note — you kept working toward the old deadline.',
          deadlinePenaltyMin: 45,
          timeCostMin: 10,
        },
        readEffect: {
          label: 'Read Message',
          note: 'Read early and trimmed scope cleanly (+25% progress, deadline adjusted).',
          deadlineShiftMin: -45,
          progressBonus: 25,
        },
        feedCtaLabel: 'Open Feed',
        feedStartCardIndex: 4,
      },
      {
        id: 'i3',
        timeAdvanceMin: 15,
        sender: 'Group chat',
        title: 'Group chat: 34 new',
        body: '“Someone dropped a meme about your team’s deck.”',
        category: 'social',
        isImportant: false,
        dismissEffect: {
          label: 'Dismiss',
          note: 'Left the chat muted for now and wrapped the key numbers (+30% progress).',
          timeCostMin: 5,
        },
        feedCtaLabel: 'Open Feed',
        feedStartCardIndex: 2,
      },
      {
        id: 'i4',
        timeAdvanceMin: 20,
        sender: 'For You',
        title: 'Quick break? Just 5 min',
        body: 'You’ve been staring at rows — scroll a bit to reset?',
        category: 'offer',
        isImportant: false,
        dismissEffect: {
          label: 'Dismiss',
          note: 'Stretched for a moment instead of scrolling and submitted the summary (+25% progress).',
          timeCostMin: 5,
        },
        feedCtaLabel: 'Open Feed',
        feedStartCardIndex: 5,
      },
    ],
  },
  {
    id: 'exam',
    title: 'Exam prep',
    goal: 'Finish reviewing Chapter 1 before your mock quiz',
    startMin: 14 * 60,
    deadlineMin: 17 * 60,
    deadlineLabel: '5:00 PM',
    description: '3 simulated hours left before the afternoon quiz opens.',
    beats: [
      {
        id: 'e1',
        timeAdvanceMin: 15,
        sender: 'Loop Feed',
        title: 'Wait for part 2',
        body: '“I tried deleting every app before finals — day 4 shocked me.”',
        category: 'video',
        isImportant: false,
        dismissEffect: {
          label: 'Dismiss',
          note: 'Closed the preview and outlined the key formulas (+25% progress).',
          timeCostMin: 5,
        },
        feedCtaLabel: 'Open Feed',
        feedStartCardIndex: 0,
      },
      {
        id: 'e2',
        timeAdvanceMin: 20,
        sender: 'Course portal',
        title: 'Updated quiz syllabus',
        body: 'Section 1.3 was added to today’s mock quiz checklist.',
        category: 'personal',
        isImportant: true,
        importantHint: 'Portal notice · class',
        dismissEffect: {
          label: 'Dismiss',
          note: 'Skipped the notice — missed Section 1.3 on the checklist.',
          deadlinePenaltyMin: 30,
          timeCostMin: 10,
        },
        readEffect: {
          label: 'Read Message',
          note: 'Noted Section 1.3 immediately and stayed on schedule (+25% progress).',
          progressBonus: 25,
        },
        feedCtaLabel: 'Open Feed',
        feedStartCardIndex: 6,
      },
      {
        id: 'e3',
        timeAdvanceMin: 15,
        sender: 'Everyone is arguing',
        title: 'Hot take thread',
        body: '“Flashcards are overrated — read the replies.”',
        category: 'social',
        isImportant: false,
        dismissEffect: {
          label: 'Dismiss',
          note: 'Ignored the debate and solved two practice problems (+30% progress).',
          timeCostMin: 5,
        },
        feedCtaLabel: 'Open Feed',
        feedStartCardIndex: 1,
      },
      {
        id: 'e4',
        timeAdvanceMin: 15,
        sender: 'Autoplay',
        title: 'Quick break? Just 5 min',
        body: 'You read half a chapter — take a quick scroll?',
        category: 'offer',
        isImportant: false,
        dismissEffect: {
          label: 'Dismiss',
          note: 'Drank water instead and finished reviewing your notes (+25% progress).',
          timeCostMin: 5,
        },
        feedCtaLabel: 'Open Feed',
        feedStartCardIndex: 9,
      },
    ],
  },
  {
    id: 'coding',
    title: 'Coding task',
    goal: 'Fix the failing checkout bug before the evening demo',
    startMin: 17 * 60,
    deadlineMin: 20 * 60,
    deadlineLabel: '8:00 PM',
    description: '3 simulated hours left before you push your build.',
    beats: [
      {
        id: 'c1',
        timeAdvanceMin: 15,
        sender: 'Tech Clips',
        title: 'New short video',
        body: '“This 10-second keyboard shortcut changes everything.”',
        category: 'video',
        isImportant: false,
        dismissEffect: {
          label: 'Dismiss',
          note: 'Kept your editor open and reproduced the failing test (+25% progress).',
          timeCostMin: 5,
        },
        feedCtaLabel: 'Open Feed',
        feedStartCardIndex: 1,
      },
      {
        id: 'c2',
        timeAdvanceMin: 20,
        sender: 'Arjun · Teammate',
        title: 'Found the stack trace',
        body: 'The bug only happens when the cart is empty — sent the log.',
        category: 'chat',
        isImportant: true,
        importantHint: 'Direct message · repo',
        dismissEffect: {
          label: 'Dismiss',
          note: 'Dismissed the trace and spent extra time chasing the wrong file.',
          timeCostMin: 25,
        },
        readEffect: {
          label: 'Read Message',
          note: 'Reproduced it right away using Arjun’s trace (+30% progress).',
          progressBonus: 30,
        },
        feedCtaLabel: 'Open Feed',
        feedStartCardIndex: 6,
      },
      {
        id: 'c3',
        timeAdvanceMin: 15,
        sender: 'Flash drop',
        title: 'Desk lamp 62% off',
        body: 'Timer expires in 9 minutes — check the colors.',
        category: 'offer',
        isImportant: false,
        dismissEffect: {
          label: 'Dismiss',
          note: 'Closed the sale tab and wrote the fix (+25% progress).',
          timeCostMin: 5,
        },
        feedCtaLabel: 'Open Feed',
        feedStartCardIndex: 8,
      },
      {
        id: 'c4',
        timeAdvanceMin: 15,
        sender: 'Group chat',
        title: 'Everyone’s replying',
        body: '“Wait until you see what happens in part 2.”',
        category: 'social',
        isImportant: false,
        dismissEffect: {
          label: 'Dismiss',
          note: 'Shipped the fix and pushed before the evening demo (+25% progress).',
          timeCostMin: 5,
        },
        feedCtaLabel: 'Open Feed',
        feedStartCardIndex: 3,
      },
    ],
  },
];

export function getStoryScenario(id: StoryScenarioId): StoryScenario {
  return STORY_SCENARIOS.find((s) => s.id === id) ?? STORY_SCENARIOS[0];
}

export function formatStoryClock(min: number): string {
  const normalized = ((Math.floor(min) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function createStoryState(scenarioId: StoryScenarioId = 'internship'): StoryState {
  const scenario = getStoryScenario(scenarioId);
  return {
    phase: 'pick',
    scenarioId: scenario.id,
    beatIndex: 0,
    gameMinutes: scenario.startMin,
    deadlineMin: scenario.deadlineMin,
    deadlineLabel: scenario.deadlineLabel,
    taskProgress: 0,
    feedVisits: 0,
    totalFeedLostMin: 0,
    feedStartMin: scenario.startMin,
    feedCardIndex: 0,
    feedCardsSwiped: 0,
    putItDownHoldSec: 0,
    isHoldingPutItDown: false,
    importantRead: 0,
    importantMissed: 0,
    dismissedCount: 0,
    lastFeedback: null,
    reveal: null,
    log: [],
  };
}

export function startStory(scenarioId: StoryScenarioId): StoryState {
  const s = createStoryState(scenarioId);
  return { ...s, phase: 'playing' };
}

function advanceBeat(state: StoryState, note: string, entry: StoryLogEntry): StoryState {
  const scenario = getStoryScenario(state.scenarioId);
  const nextIndex = state.beatIndex + 1;
  const log = [...state.log, entry];
  if (nextIndex >= scenario.beats.length) {
    return {
      ...state,
      beatIndex: nextIndex,
      phase: 'done',
      lastFeedback: note,
      log,
      reveal: null,
    };
  }
  const nextBeat = scenario.beats[nextIndex];
  return {
    ...state,
    phase: 'playing',
    beatIndex: nextIndex,
    gameMinutes: state.gameMinutes + nextBeat.timeAdvanceMin,
    lastFeedback: note,
    log,
    reveal: null,
  };
}

export function storyChooseDismiss(state: StoryState): StoryState {
  if (state.phase !== 'playing') return state;
  const scenario = getStoryScenario(state.scenarioId);
  const beat = scenario.beats[state.beatIndex];
  if (!beat) return { ...state, phase: 'done' };

  const deadlinePenalty = beat.dismissEffect.deadlinePenaltyMin ?? 0;
  const nextDeadlineMin = state.deadlineMin - deadlinePenalty;
  const progressGain = beat.isImportant ? 10 : 26;
  const updated: StoryState = {
    ...state,
    gameMinutes: state.gameMinutes + (beat.dismissEffect.timeCostMin ?? 0),
    deadlineMin: nextDeadlineMin,
    deadlineLabel: formatStoryClock(nextDeadlineMin).replace(':00 ', ' '),
    taskProgress: Math.min(100, state.taskProgress + progressGain),
    dismissedCount: state.dismissedCount + 1,
    importantMissed: state.importantMissed + (beat.isImportant ? 1 : 0),
  };

  return advanceBeat(updated, beat.dismissEffect.note, {
    beatTitle: beat.title,
    choice: 'dismiss',
    note: beat.dismissEffect.note,
    lostFeedMin: 0,
  });
}

export function storyChooseRead(state: StoryState): StoryState {
  if (state.phase !== 'playing') return state;
  const scenario = getStoryScenario(state.scenarioId);
  const beat = scenario.beats[state.beatIndex];
  if (!beat || !beat.isImportant || !beat.readEffect) return state;

  const shift = beat.readEffect.deadlineShiftMin ?? 0;
  const nextDeadlineMin = state.deadlineMin + shift;
  const updated: StoryState = {
    ...state,
    deadlineMin: nextDeadlineMin,
    deadlineLabel: formatStoryClock(nextDeadlineMin).replace(':00 ', ' '),
    taskProgress: Math.min(100, state.taskProgress + (beat.readEffect.progressBonus ?? 25)),
    importantRead: state.importantRead + 1,
  };

  return advanceBeat(updated, beat.readEffect.note, {
    beatTitle: beat.title,
    choice: 'read',
    note: beat.readEffect.note,
    lostFeedMin: 0,
  });
}

export function storyOpenFeed(state: StoryState): StoryState {
  if (state.phase !== 'playing') return state;
  const scenario = getStoryScenario(state.scenarioId);
  const beat = scenario.beats[state.beatIndex];
  if (!beat) return state;
  return {
    ...state,
    phase: 'feed',
    feedVisits: state.feedVisits + 1,
    feedStartMin: state.gameMinutes,
    feedCardIndex: beat.feedStartCardIndex,
    feedCardsSwiped: 0,
    putItDownHoldSec: 0,
    isHoldingPutItDown: false,
    importantMissed: state.importantMissed + (beat.isImportant ? 1 : 0),
  };
}

// Feed runs at 4x the existing game speed (6.4 * 4 = 25.6 game min per real second)
const STORY_FEED_MIN_PER_SEC = (BALANCE.DAY_TOTAL_GAME_MIN / BALANCE.DAY_DURATION_SEC) * BALANCE.FEED_SPEED_MULTIPLIER;

export function storyTickFeed(state: StoryState, dtSec: number): StoryState {
  if (state.phase !== 'feed') return state;
  const dt = Math.max(0, Math.min(BALANCE.MAX_DT_SEC, dtSec));
  const nextMinutes = state.gameMinutes + dt * STORY_FEED_MIN_PER_SEC;
  const nextHold = state.isHoldingPutItDown
    ? Math.min(BALANCE.PUT_IT_DOWN_HOLD_SEC, state.putItDownHoldSec + dt)
    : Math.max(0, state.putItDownHoldSec - dt * 2.5);

  const next: StoryState = {
    ...state,
    gameMinutes: nextMinutes,
    putItDownHoldSec: nextHold,
  };

  if (next.isHoldingPutItDown && next.putItDownHoldSec >= BALANCE.PUT_IT_DOWN_HOLD_SEC) {
    return buildStoryReveal(next);
  }
  return next;
}

export function buildStoryReveal(state: StoryState): StoryState {
  const lostGameMin = Math.max(0, Math.round(state.gameMinutes - state.feedStartMin));
  const scenario = getStoryScenario(state.scenarioId);
  const missedDeadlines =
    state.gameMinutes > state.deadlineMin
      ? [{ id: 'assignment' as const, title: scenario.title, deadlineLabel: state.deadlineLabel }]
      : [];
  const startBand: DayBand = getDayBand(state.feedStartMin);
  const endBand: DayBand = getDayBand(state.gameMinutes);

  return {
    ...state,
    phase: 'reveal',
    isHoldingPutItDown: false,
    putItDownHoldSec: 0,
    totalFeedLostMin: state.totalFeedLostMin + lostGameMin,
    reveal: {
      enteredAtMin: state.feedStartMin,
      exitedAtMin: state.gameMinutes,
      lostGameMin,
      cardsSwiped: state.feedCardsSwiped,
      missedDeadlines,
      startBand,
      endBand,
      fromFinalDecision: false,
      fromTemptingOffer: false,
      energyBoostGiven: 0,
      focusBoostGiven: 0,
    },
  };
}

export function storyExitReveal(state: StoryState): StoryState {
  if (state.phase !== 'reveal') return state;
  const scenario = getStoryScenario(state.scenarioId);
  const beat = scenario.beats[state.beatIndex];
  const lost = state.reveal?.lostGameMin ?? 0;
  const note =
    lost >= 60
      ? `The feed quietly took ${Math.floor(lost / 60)}h ${lost % 60}m from your afternoon.`
      : `The feed took ${lost}m before you put the phone down.`;
  const updated: StoryState = {
    ...state,
    taskProgress: Math.min(100, state.taskProgress + 8),
  };
  return advanceBeat(updated, note, {
    beatTitle: beat?.title ?? 'Feed check',
    choice: 'feed',
    note,
    lostFeedMin: lost,
  });
}

export function storySwipeFeed(state: StoryState, direction: 'next' | 'prev' = 'next'): StoryState {
  if (state.phase !== 'feed') return state;
  const delta = direction === 'prev' ? -1 : 1;
  return {
    ...state,
    feedCardIndex: state.feedCardIndex + delta,
    feedCardsSwiped: state.feedCardsSwiped + 1,
  };
}

export function getStorySummary(state: StoryState): {
  metDeadline: boolean;
  deadlineLabel: string;
  headline: string;
  takeaway: string;
} {
  const metDeadline = state.gameMinutes <= state.deadlineMin && state.taskProgress >= 65;
  if (state.feedVisits === 0 && state.importantMissed === 0) {
    return {
      metDeadline: true,
      deadlineLabel: state.deadlineLabel,
      headline: 'You kept your time and read what mattered.',
      takeaway: 'Avoiding the feed preserved hours of simulated calm. Now try protecting 2–15 real minutes.',
    };
  }
  if (state.feedVisits === 0 && state.importantMissed > 0) {
    return {
      metDeadline: state.gameMinutes <= state.deadlineMin,
      deadlineLabel: state.deadlineLabel,
      headline: 'You stayed off the feed—but missed a key update.',
      takeaway: 'Skipping distractions works best when you still glance at real messages from mentors or teammates.',
    };
  }
  if (metDeadline) {
    return {
      metDeadline: true,
      deadlineLabel: state.deadlineLabel,
      headline: 'Close call — you made it, but the feed squeezed your margin.',
      takeaway: 'Even one “five-minute” check shrunk your buffer dramatically. Try one short real-world step now.',
    };
  }
  return {
    metDeadline: false,
    deadlineLabel: state.deadlineLabel,
    headline: 'The feed quietly pushed you past the deadline.',
    takeaway: 'Notice how fast simulated time disappeared once the clock vanished. Take one small real step back right now.',
  };
}
