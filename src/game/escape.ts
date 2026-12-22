import { ESCAPE_BALANCE } from '../config/escapeBalance';
import { pickRandomIndex } from './rng';
import type { DayBand, FeedRevealData } from './types';
import { getDayBand } from './selectors';
import { EXTRA_SCENARIOS } from './customScenario';

export type EscapeScenarioId =
  | 'exam'
  | 'internship'
  | 'coding'
  | 'fitness'
  | 'creative'
  | 'chores'
  | 'jobs'
  | 'reading'
  | 'custom';

export type MiniChallengeKind = 'priority_sort' | 'focus_sequence' | 'distraction_detective';

export interface PriorityOption {
  id: string;
  label: string;
}

export interface PriorityChallenge {
  kind: 'priority_sort';
  id: string;
  title: string;
  prompt: string;
  context: string;
  options: PriorityOption[];
  correctId: string;
  explanation: string;
  hint: string;
}

export interface SequenceChallenge {
  kind: 'focus_sequence';
  id: string;
  title: string;
  prompt: string;
  steps: string[]; // ordered sequence of 3 actions to memorize then rebuild
  distractor: string; // extra option so it's genuinely engaging
  explanation: string;
}

export interface DetectiveOption {
  id: string;
  sender: string;
  preview: string;
}

export interface DetectiveChallenge {
  kind: 'distraction_detective';
  id: string;
  title: string;
  prompt: string;
  options: DetectiveOption[];
  correctId: string;
  explanation: string;
  hint: string;
}

export type MiniChallenge = PriorityChallenge | SequenceChallenge | DetectiveChallenge;

export interface NotificationRound {
  id: string;
  sender: string;
  title: string;
  body: string;
  isImportant: boolean;
  clueLabel?: string;
  readNote: string;
  readProgressBonus: number;
  readFocusBonus: number;
  dismissNote: string;
  dismissMissesImportant: boolean;
  feedStartCardIndex: number;
}

export interface EscapeScenario {
  id: EscapeScenarioId;
  title: string;
  goal: string;
  startMin: number;
  deadlineMin: number;
  deadlineLabel: string;
  description: string;
  challengePool: MiniChallenge[];
  notifications: NotificationRound[];
}

export interface EscapeEventLog {
  label: string;
  detail: string;
  kind: 'win' | 'retry' | 'feed' | 'read' | 'dismiss' | 'final';
}

export type FinalChoiceId = 'ship_and_rest' | 'final_sprint' | 'quick_scroll';

export interface EscapeRunResult {
  outcome: 'achieved' | 'partial' | 'not_achieved';
  outcomeLabel: string;
  score: number;
  breakdown: {
    challenges: number;
    firstTry: number;
    goal: number;
    importantHandled: number;
    importantMissedPenalty: number;
    feedPenalty: number;
    restfulBonus: number;
  };
  coinsEarned: number;
  takeaway: string;
}

export type EscapePhase =
  | 'pick'
  | 'challenge'
  | 'notification'
  | 'feed'
  | 'reveal'
  | 'final'
  | 'results';

export interface EscapeState {
  runId: string;
  demoMode: boolean;
  seed: number;
  rngState: number;
  phase: EscapePhase;
  scenarioId: EscapeScenarioId;
  customScenario: EscapeScenario | null;
  roundIndex: number; // 0..2 (3 challenge+notification cycles -> final choice)
  rounds: {
    challenge: MiniChallenge;
    notification: NotificationRound;
  }[];

  gameMinutes: number;
  deadlineMin: number;
  deadlineLabel: string;
  progress: number; // 0..100
  focus: number;    // 0..100
  energy: number;   // 0..100

  // Challenge tracking
  attemptCount: number;
  challengeFeedback: { ok: boolean; text: string } | null;
  challengesSolved: number;
  firstTrySolves: number;
  mistakes: number;

  // Notifications / clue mechanic
  importantHandled: number;
  importantMissed: number;
  clueUnlocked: boolean;
  lastNotice: string | null;

  // Feed tracking (playable trap, explicit Leave button)
  feedVisits: number;
  feedStartMin: number;
  feedCardIndex: number;
  feedSwipesThisVisit: number;
  totalFeedMin: number;
  reveal: FeedRevealData | null;

  // Final decision
  finalChoice: FinalChoiceId | null;
  log: EscapeEventLog[];
}

export const ESCAPE_SCENARIOS: readonly EscapeScenario[] = [
  {
    id: 'exam',
    title: 'Exam Tomorrow',
    goal: 'Finish reviewing Chapter 1 before evening mock quiz',
    startMin: 16 * 60, // 4:00 PM
    deadlineMin: 19 * 60 + 30, // 7:30 PM
    deadlineLabel: '7:30 PM',
    description: '3.5 simulated hours before the practice quiz locks.',
    challengePool: [
      {
        kind: 'priority_sort',
        id: 'ex_p1',
        title: 'Priority Sort',
        prompt: 'Pick the clearest first step to start studying right now.',
        context: 'You only have 10 minutes of energy to get rolling on Chapter 1.',
        options: [
          { id: 'a', label: 'Reorganize all class folders by color' },
          { id: 'b', label: 'Open Chapter 1 and list 3 weak topics' },
          { id: 'c', label: 'Watch a 2-hour full semester recap' },
          { id: 'd', label: 'Search for the best note-taking app' },
        ],
        correctId: 'b',
        explanation: 'Listing 3 weak topics is concrete, fast, and directly starts revision.',
        hint: 'Look for the smallest step that actually touches Chapter 1.',
      },
      {
        kind: 'focus_sequence',
        id: 'ex_s1',
        title: 'Focus Sequence',
        prompt: 'Memorize this 3-step study loop, then rebuild it in order.',
        steps: ['Open Notes', 'Read 1 Page', 'Write 1 Summary'],
        distractor: 'Check Group Chat',
        explanation: 'Short, ordered study loops beat jumping around.',
      },
      {
        kind: 'distraction_detective',
        id: 'ex_d1',
        title: 'Distraction Detective',
        prompt: 'Which notification actually matters for tonight’s quiz?',
        options: [
          { id: 'a', sender: 'ClipLoop', preview: '“Top 5 study desk lamps (watch now!)”' },
          { id: 'b', sender: 'Course Portal', preview: '“Formula sheet allowed in Section 1.2 quiz.”' },
          { id: 'c', sender: 'Meme Chat', preview: '“Who else is procrastinating rn lol”' },
        ],
        correctId: 'b',
        explanation: 'The portal notice changes what you need to memorize right now.',
        hint: 'Check which sender affects the actual quiz rules.',
      },
    ],
    notifications: [
      {
        id: 'ex_n1',
        sender: 'ClipLoop',
        title: 'New short video',
        body: '“I studied 10 hours straight — part 2 pinned.”',
        isImportant: false,
        readNote: 'It was just a cliffhanger teaser. Minor time lost.',
        readProgressBonus: 0,
        readFocusBonus: -4,
        dismissNote: 'Skipped the clip and stayed sharp.',
        dismissMissesImportant: false,
        feedStartCardIndex: 0,
      },
      {
        id: 'ex_n2',
        sender: 'Course Portal',
        title: 'Quiz scope update',
        body: 'Instructor trimmed Section 1.4 from tonight’s mock test.',
        isImportant: true,
        clueLabel: 'School notice',
        readNote: 'Awesome catch! Skipping Section 1.4 boosts progress +12% and saves focus.',
        readProgressBonus: 12,
        readFocusBonus: 8,
        dismissNote: 'You dismissed the portal update and studied extra material unnecessarily.',
        dismissMissesImportant: true,
        feedStartCardIndex: 5,
      },
      {
        id: 'ex_n3',
        sender: 'For You',
        title: 'Quick break? Just 5 min',
        body: 'You earned a little scroll before the last push.',
        isImportant: false,
        readNote: 'Checked the alert and closed it right away.',
        readProgressBonus: 0,
        readFocusBonus: -2,
        dismissNote: 'Held steady and kept your evening buffer.',
        dismissMissesImportant: false,
        feedStartCardIndex: 9,
      },
    ],
  },
  {
    id: 'internship',
    title: 'Internship Deadline',
    goal: 'Submit your dataset summary before team standup',
    startMin: 9 * 60 + 30, // 9:30 AM
    deadlineMin: 13 * 60, // 1:00 PM
    deadlineLabel: '1:00 PM',
    description: '3.5 simulated hours before your mentor reviews the summary.',
    challengePool: [
      {
        kind: 'priority_sort',
        id: 'in_p1',
        title: 'Priority Sort',
        prompt: 'Pick the smartest first step to unblock your assignment.',
        context: 'You received a raw CSV and a brief Slack prompt from your mentor.',
        options: [
          { id: 'a', label: 'Build custom chart themes first' },
          { id: 'b', label: 'Open the dataset and inspect 5 rows' },
          { id: 'c', label: 'Rewrite the company style guide' },
          { id: 'd', label: 'Check unread social notifications' },
        ],
        correctId: 'b',
        explanation: 'Inspecting real data first stops you from polishing the wrong thing.',
        hint: 'Pick the smallest step that checks the actual input.',
      },
      {
        kind: 'focus_sequence',
        id: 'in_s1',
        title: 'Focus Sequence',
        prompt: 'Memorize the 3-step delivery sequence, then rebuild it.',
        steps: ['Read Ticket', 'Draft Key Metric', 'Share Link'],
        distractor: 'Scroll Reactions',
        explanation: 'Reading before drafting saves time on revisions.',
      },
      {
        kind: 'distraction_detective',
        id: 'in_d1',
        title: 'Distraction Detective',
        prompt: 'Which message deserves attention before you keep working?',
        options: [
          { id: 'a', sender: 'Maya · Mentor', preview: '“Ignore column B — it has duplicate test rows.”' },
          { id: 'b', sender: 'Drop Alert', preview: '“Flash sale ends in 8 minutes!”' },
          { id: 'c', sender: 'Group Chat', preview: '“47 new messages about weekend plans”' },
        ],
        correctId: 'a',
        explanation: 'Maya’s message prevents inaccurate numbers in your report.',
        hint: 'Look for the note about the dataset itself.',
      },
    ],
    notifications: [
      {
        id: 'in_n1',
        sender: 'Maya · Mentor',
        title: 'Quick column tip',
        body: 'Sent the updated metric definition for your summary.',
        isImportant: true,
        clueLabel: 'Work message',
        readNote: 'Read Maya’s tip — saved rework (+12% progress, +8 focus)!',
        readProgressBonus: 12,
        readFocusBonus: 8,
        dismissNote: 'Skipped Maya’s update — missed the updated definition.',
        dismissMissesImportant: true,
        feedStartCardIndex: 4,
      },
      {
        id: 'in_n2',
        sender: 'Hot Takes',
        title: 'Everyone is arguing',
        body: '“Remote vs office interns — read the top reply.”',
        isImportant: false,
        readNote: 'Just noise — closed quickly after glancing.',
        readProgressBonus: 0,
        readFocusBonus: -4,
        dismissNote: 'Left the debate alone and kept shipping.',
        dismissMissesImportant: false,
        feedStartCardIndex: 1,
      },
      {
        id: 'in_n3',
        sender: 'Autoplay',
        title: 'One quick clip?',
        body: '5-minute desk reset? You made good progress.',
        isImportant: false,
        readNote: 'Closed before autoplay hooked you.',
        readProgressBonus: 0,
        readFocusBonus: -2,
        dismissNote: 'Skipped autoplay and kept your standup buffer.',
        dismissMissesImportant: false,
        feedStartCardIndex: 7,
      },
    ],
  },
  {
    id: 'coding',
    title: 'Coding Challenge',
    goal: 'Fix the failing checkout bug before the evening demo',
    startMin: 17 * 60, // 5:00 PM
    deadlineMin: 20 * 60 + 30, // 8:30 PM
    deadlineLabel: '8:30 PM',
    description: '3.5 simulated hours before you push the final build.',
    challengePool: [
      {
        kind: 'priority_sort',
        id: 'co_p1',
        title: 'Priority Sort',
        prompt: 'Pick the best first debugging move.',
        context: 'A checkout test fails intermittently on the demo branch.',
        options: [
          { id: 'a', label: 'Install a brand new editor theme' },
          { id: 'b', label: 'Reproduce the failure with the exact input' },
          { id: 'c', label: 'Refactor every unrelated component' },
          { id: 'd', label: 'Post a poll asking what broke' },
        ],
        correctId: 'b',
        explanation: 'Reproducing the bug gives you evidence instead of guesses.',
        hint: 'What gets you proof of the bug fastest?',
      },
      {
        kind: 'focus_sequence',
        id: 'co_s1',
        title: 'Focus Sequence',
        prompt: 'Memorize the 3-step bugfix flow, then rebuild it.',
        steps: ['Check Stack Trace', 'Write Minimal Fix', 'Re-run Test'],
        distractor: 'Open Video Feed',
        explanation: 'Re-running the test verifies the fix before you demo.',
      },
      {
        kind: 'distraction_detective',
        id: 'co_d1',
        title: 'Distraction Detective',
        prompt: 'Which ping actually helps you ship tonight?',
        options: [
          { id: 'a', sender: 'Dev Clips', preview: '“Watch this 1 HP gaming clutch!”' },
          { id: 'b', sender: 'Shop Drop', preview: '“Keyboard keycaps 50% off!”' },
          { id: 'c', sender: 'Arjun · Teammate', preview: '“Empty cart triggers the crash — log attached.”' },
        ],
        correctId: 'c',
        explanation: 'Arjun gave you the exact repro condition.',
        hint: 'Which ping points straight at the bug?',
      },
    ],
    notifications: [
      {
        id: 'co_n1',
        sender: 'Tech Clips',
        title: 'New short video',
        body: '“One shortcut that changed how I code.”',
        isImportant: false,
        readNote: 'Cute clip, no help for tonight’s bug.',
        readProgressBonus: 0,
        readFocusBonus: -4,
        dismissNote: 'Stayed in the editor and kept focus.',
        dismissMissesImportant: false,
        feedStartCardIndex: 2,
      },
      {
        id: 'co_n2',
        sender: 'Arjun · Repo',
        title: 'Repro log attached',
        body: 'Sent the failing test case for the demo branch.',
        isImportant: true,
        clueLabel: 'Team update',
        readNote: 'Found the root cause faster (+12% progress, +8 focus)!',
        readProgressBonus: 12,
        readFocusBonus: 8,
        dismissNote: 'Dismissed Arjun’s log — debugged longer without it.',
        dismissMissesImportant: true,
        feedStartCardIndex: 6,
      },
      {
        id: 'co_n3',
        sender: 'For You',
        title: 'Quick break? Just 5 min',
        body: 'Wait for part 2 of that viral post.',
        isImportant: false,
        readNote: 'Closed before falling into the loop.',
        readProgressBonus: 0,
        readFocusBonus: -2,
        dismissNote: 'Resisted the cliffhanger and stayed ready for the demo.',
        dismissMissesImportant: false,
        feedStartCardIndex: 0,
      },
    ],
  },
];

export function getAllEscapeScenarios(): EscapeScenario[] {
  return [...ESCAPE_SCENARIOS, ...EXTRA_SCENARIOS];
}

export function getEscapeScenario(
  id: EscapeScenarioId,
  customScenario?: EscapeScenario | null
): EscapeScenario {
  if (id === 'custom' && customScenario) return customScenario;
  return (
    ESCAPE_SCENARIOS.find((s) => s.id === id) ??
    EXTRA_SCENARIOS.find((s) => s.id === id) ??
    ESCAPE_SCENARIOS[0]
  );
}

export function formatEscapeClock(min: number): string {
  const normalized = ((Math.floor(min) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function createEscapeState(
  scenarioId: EscapeScenarioId = 'exam',
  seed: number = ESCAPE_BALANCE.DEMO_SEED,
  demoMode = false,
  customScenario: EscapeScenario | null = null
): EscapeState {
  const scenario = getEscapeScenario(scenarioId, customScenario);
  return {
    runId: `run_${Date.now().toString(36)}_${seed.toString(36)}`,
    demoMode,
    seed,
    rngState: seed | 0,
    phase: 'pick',
    scenarioId,
    customScenario,
    roundIndex: 0,
    rounds: scenario.challengePool.map((challenge, i) => ({
      challenge,
      notification: scenario.notifications[i],
    })),
    gameMinutes: scenario.startMin,
    deadlineMin: scenario.deadlineMin,
    deadlineLabel: scenario.deadlineLabel,
    progress: 0,
    focus: ESCAPE_BALANCE.START_FOCUS,
    energy: ESCAPE_BALANCE.START_ENERGY,
    attemptCount: 0,
    challengeFeedback: null,
    challengesSolved: 0,
    firstTrySolves: 0,
    mistakes: 0,
    importantHandled: 0,
    importantMissed: 0,
    clueUnlocked: false,
    lastNotice: null,
    feedVisits: 0,
    feedStartMin: scenario.startMin,
    feedCardIndex: 0,
    feedSwipesThisVisit: 0,
    totalFeedMin: 0,
    reveal: null,
    finalChoice: null,
    log: [],
  };
}

export function startEscapeRun(
  scenarioId: EscapeScenarioId,
  seed: number = ESCAPE_BALANCE.DEMO_SEED,
  demoMode = false,
  customScenario: EscapeScenario | null = null
): EscapeState {
  const scenario = getEscapeScenario(scenarioId, customScenario);
  let rng = seed | 0;

  // Deterministic seeded shuffle of notification order (except demo keeps canonical order)
  const pool = scenario.challengePool.slice();
  const notifs = scenario.notifications.slice();
  if (!demoMode) {
    const r = pickRandomIndex(rng, pool.length);
    rng = r.nextState;
    if (r.index === 1) {
      [pool[0], pool[1]] = [pool[1], pool[0]];
    }
  }

  return {
    ...createEscapeState(scenarioId, seed, demoMode, customScenario),
    rngState: rng,
    phase: 'challenge',
    rounds: pool.map((challenge, i) => ({
      challenge,
      notification: notifs[i],
    })),
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function solveEscapeChallenge(state: EscapeState, correct: boolean): EscapeState {
  if (state.phase !== 'challenge') return state;
  const round = state.rounds[state.roundIndex];
  if (!round) return { ...state, phase: 'final' };

  if (correct) {
    const firstTry = state.attemptCount === 0;
    const progressBoost = firstTry ? 28 : 22;
    const focusBoost = firstTry ? 6 : 2;
    return {
      ...state,
      progress: clamp(state.progress + progressBoost, 0, 100),
      focus: clamp(state.focus + focusBoost, 0, 100),
      energy: clamp(state.energy - ESCAPE_BALANCE.CHALLENGE_WIN_ENERGY_COST, 0, 100),
      gameMinutes: state.gameMinutes + 25,
      challengesSolved: state.challengesSolved + 1,
      firstTrySolves: state.firstTrySolves + (firstTry ? 1 : 0),
      attemptCount: 0,
      challengeFeedback: { ok: true, text: round.challenge.explanation },
      phase: 'notification',
      lastNotice: firstTry
        ? `${round.challenge.title} cleared on the first try! (+${progressBoost}% progress)`
        : `${round.challenge.title} cleared! (+${progressBoost}% progress)`,
      log: [
        ...state.log,
        {
          label: round.challenge.title,
          detail: firstTry ? 'Solved first try' : 'Solved after retry',
          kind: 'win',
        },
      ],
    };
  }

  // Recoverable mistake: small transparent time & focus cost, player can retry!
  return {
    ...state,
    attemptCount: state.attemptCount + 1,
    mistakes: state.mistakes + 1,
    gameMinutes: state.gameMinutes + ESCAPE_BALANCE.CHALLENGE_WRONG_COST_MIN,
    focus: clamp(state.focus - ESCAPE_BALANCE.CHALLENGE_WRONG_FOCUS_COST, 0, 100),
    challengeFeedback: {
      ok: false,
      text:
        round.challenge.kind === 'focus_sequence'
          ? 'Not quite — peek at the order again and try once more (−10m simulated).'
          : `${round.challenge.hint} (−10m simulated, try again!)`,
    },
    log: [
      ...state.log,
      {
        label: round.challenge.title,
        detail: 'Wrong pick (−10m simulated, retried)',
        kind: 'retry',
      },
    ],
  };
}

function advanceAfterNotification(state: EscapeState, note: string, entry: EscapeEventLog): EscapeState {
  const nextIndex = state.roundIndex + 1;
  const log = [...state.log, entry];
  if (nextIndex >= state.rounds.length) {
    return {
      ...state,
      roundIndex: nextIndex,
      phase: 'final',
      lastNotice: note,
      challengeFeedback: null,
      reveal: null,
      log,
    };
  }
  return {
    ...state,
    roundIndex: nextIndex,
    phase: 'challenge',
    attemptCount: 0,
    challengeFeedback: null,
    lastNotice: note,
    reveal: null,
    log,
  };
}

export function escapeDismissNotification(state: EscapeState): EscapeState {
  if (state.phase !== 'notification') return state;
  const notif = state.rounds[state.roundIndex]?.notification;
  if (!notif) return { ...state, phase: 'final' };

  const next: EscapeState = {
    ...state,
    gameMinutes: state.gameMinutes + ESCAPE_BALANCE.DISMISS_COST_MIN,
    importantMissed: state.importantMissed + (notif.dismissMissesImportant ? 1 : 0),
    focus: clamp(state.focus + (notif.dismissMissesImportant ? -6 : 2), 0, 100),
  };

  return advanceAfterNotification(next, notif.dismissNote, {
    label: notif.title,
    detail: notif.dismissMissesImportant ? 'Dismissed important update' : 'Dismissed distraction',
    kind: 'dismiss',
  });
}

export function escapeReadNotification(state: EscapeState): EscapeState {
  if (state.phase !== 'notification') return state;
  const notif = state.rounds[state.roundIndex]?.notification;
  if (!notif) return { ...state, phase: 'final' };

  const next: EscapeState = {
    ...state,
    gameMinutes: state.gameMinutes + ESCAPE_BALANCE.READ_MESSAGE_COST_MIN,
    progress: clamp(state.progress + notif.readProgressBonus, 0, 100),
    focus: clamp(state.focus + notif.readFocusBonus, 0, 100),
    importantHandled: state.importantHandled + (notif.isImportant ? 1 : 0),
    clueUnlocked: state.clueUnlocked || notif.isImportant,
  };

  return advanceAfterNotification(next, notif.readNote, {
    label: notif.title,
    detail: notif.isImportant ? 'Read important update (−10m sim)' : 'Glanced at alert (−10m sim)',
    kind: 'read',
  });
}

export function escapeOpenFeed(state: EscapeState): EscapeState {
  if (state.phase !== 'notification' && state.phase !== 'final') return state;
  const notif = state.rounds[state.roundIndex]?.notification;
  return {
    ...state,
    phase: 'feed',
    feedVisits: state.feedVisits + 1,
    feedStartMin: state.gameMinutes,
    feedCardIndex: notif?.feedStartCardIndex ?? 9,
    feedSwipesThisVisit: 0,
    focus: clamp(state.focus - ESCAPE_BALANCE.FEED_FOCUS_COST, 0, 100),
    importantMissed: state.importantMissed + (state.phase === 'notification' && notif?.isImportant ? 1 : 0),
  };
}

export function escapeTickFeed(state: EscapeState, dtSec: number): EscapeState {
  if (state.phase !== 'feed') return state;
  const dt = Math.max(0, Math.min(0.1, dtSec));
  return {
    ...state,
    gameMinutes: state.gameMinutes + dt * ESCAPE_BALANCE.FEED_PASSIVE_MIN_PER_SEC,
  };
}

export function escapeSwipeFeed(state: EscapeState, direction: 'next' | 'prev' = 'next'): EscapeState {
  if (state.phase !== 'feed') return state;
  return {
    ...state,
    feedCardIndex: state.feedCardIndex + (direction === 'prev' ? -1 : 1),
    feedSwipesThisVisit: state.feedSwipesThisVisit + 1,
    gameMinutes: state.gameMinutes + ESCAPE_BALANCE.FEED_SWIPE_COST_MIN,
  };
}

export function escapeLeaveFeed(state: EscapeState): EscapeState {
  if (state.phase !== 'feed') return state;
  const lostGameMin = Math.max(0, Math.round(state.gameMinutes - state.feedStartMin));
  const scenario = getEscapeScenario(state.scenarioId, state.customScenario);
  const startBand: DayBand = getDayBand(state.feedStartMin);
  const endBand: DayBand = getDayBand(state.gameMinutes);
  const missedDeadlines =
    state.gameMinutes > state.deadlineMin
      ? [{ id: 'assignment' as const, title: scenario.title, deadlineLabel: state.deadlineLabel }]
      : [];

  return {
    ...state,
    phase: 'reveal',
    totalFeedMin: state.totalFeedMin + lostGameMin,
    reveal: {
      enteredAtMin: state.feedStartMin,
      exitedAtMin: state.gameMinutes,
      lostGameMin,
      cardsSwiped: state.feedSwipesThisVisit,
      missedDeadlines,
      startBand,
      endBand,
      fromFinalDecision: state.finalChoice === 'quick_scroll',
      fromTemptingOffer: false,
      energyBoostGiven: 0,
      focusBoostGiven: 0,
    },
  };
}

export function escapeExitReveal(state: EscapeState): EscapeState {
  if (state.phase !== 'reveal') return state;
  const lost = state.reveal?.lostGameMin ?? 0;
  const note = `Left the Feed after ${lost}m of simulated time.`;
  const entry: EscapeEventLog = {
    label: 'The Feed',
    detail: `Scrolled ${state.feedSwipesThisVisit} posts (−${lost}m sim)`,
    kind: 'feed',
  };
  if (state.finalChoice === 'quick_scroll') {
    return {
      ...state,
      phase: 'results',
      reveal: null,
      lastNotice: note,
      log: [...state.log, entry],
    };
  }
  return advanceAfterNotification(state, note, entry);
}

export function escapeChooseFinal(state: EscapeState, choice: FinalChoiceId): EscapeState {
  if (state.phase !== 'final') return state;
  if (choice === 'quick_scroll') {
    return escapeOpenFeed({ ...state, finalChoice: 'quick_scroll' });
  }
  if (choice === 'ship_and_rest') {
    return {
      ...state,
      finalChoice: 'ship_and_rest',
      phase: 'results',
      gameMinutes: state.gameMinutes + 20,
      log: [...state.log, { label: 'Final choice', detail: 'Shipped clean draft & rested', kind: 'final' }],
    };
  }
  // final_sprint: trade energy for +18% progress
  return {
    ...state,
    finalChoice: 'final_sprint',
    phase: 'results',
    progress: clamp(state.progress + 18, 0, 100),
    energy: clamp(state.energy - 20, 0, 100),
    gameMinutes: state.gameMinutes + 35,
    log: [...state.log, { label: 'Final choice', detail: 'Final sprint (+18% progress, −20 energy)', kind: 'final' }],
  };
}

export function computeEscapeResult(state: EscapeState): EscapeRunResult {
  const onTime = state.gameMinutes <= state.deadlineMin;
  let outcome: EscapeRunResult['outcome'];
  let outcomeLabel: string;
  if (onTime && state.progress >= 75) {
    outcome = 'achieved';
    outcomeLabel = 'Goal achieved';
  } else if (state.progress >= 50) {
    outcome = 'partial';
    outcomeLabel = 'Partly achieved';
  } else {
    outcome = 'not_achieved';
    outcomeLabel = 'Not achieved';
  }

  const challenges = state.challengesSolved * ESCAPE_BALANCE.SCORE_CHALLENGE_SOLVED;
  const firstTry = state.firstTrySolves * ESCAPE_BALANCE.SCORE_FIRST_TRY_BONUS;
  const goal =
    outcome === 'achieved'
      ? ESCAPE_BALANCE.SCORE_GOAL_ACHIEVED
      : outcome === 'partial'
        ? ESCAPE_BALANCE.SCORE_GOAL_PARTIAL
        : 0;
  const importantHandled = state.importantHandled * ESCAPE_BALANCE.SCORE_IMPORTANT_HANDLED;
  const importantMissedPenalty = state.importantMissed * ESCAPE_BALANCE.SCORE_IMPORTANT_MISSED;
  const feedPenalty = Math.round(state.totalFeedMin * ESCAPE_BALANCE.SCORE_FEED_MIN_PENALTY);
  const restfulBonus = state.finalChoice === 'ship_and_rest' ? ESCAPE_BALANCE.SCORE_RESTFUL_FINISH : 0;

  const score = Math.max(
    0,
    challenges + firstTry + goal + importantHandled + restfulBonus - importantMissedPenalty - feedPenalty
  );

  const coinsEarned = state.demoMode
    ? 0
    : ESCAPE_BALANCE.COINS_BASE_RUN +
      (outcome === 'achieved'
        ? ESCAPE_BALANCE.COINS_ACHIEVED_BONUS
        : outcome === 'partial'
          ? ESCAPE_BALANCE.COINS_PARTIAL_BONUS
          : 0);

  let takeaway: string;
  if (state.feedVisits > 0 && state.totalFeedMin >= 60) {
    takeaway = 'One detour into the Feed ate a large slice of your simulated buffer—stopping early made the difference.';
  } else if (state.importantMissed > 0) {
    takeaway = 'Skipping the Feed saved time, and glancing at real messages prevents missing helpful context.';
  } else if (outcome === 'achieved' && state.feedVisits === 0) {
    takeaway = 'Clean choices and quick task steps finished your goal with room to rest.';
  } else {
    takeaway = 'Breaking a goal into tiny steps beats rushing when distractions pop up.';
  }

  return {
    outcome,
    outcomeLabel,
    score,
    breakdown: {
      challenges,
      firstTry,
      goal,
      importantHandled,
      importantMissedPenalty,
      feedPenalty,
      restfulBonus,
    },
    coinsEarned,
    takeaway,
  };
}
