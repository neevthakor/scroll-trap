import { BALANCE, TASK_DEFINITIONS, type TaskId, type TaskDefinition } from '../config/balance';
import {
  getTemplatesForBand,
  IMPORTANT_NOTIFICATION_TEMPLATES,
  REBOUND_NOTIFICATION_TEMPLATES,
  TEMPTING_OFFER_TEMPLATES,
} from '../data/notifications';
import { nextRandom, pickRandomIndex } from './rng';
import {
  formatClock,
  getDayBand,
  getDismissHoldSec,
  getGameMinPerSec,
  getWorkSpeedMultiplier,
  isTemptingState,
} from './selectors';
import type {
  ActiveMessageData,
  GameAction,
  GameState,
  ImportantKind,
  NotificationItem,
  SoundCue,
  TaskState,
  TimelineKind,
  TimelineSegment,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function createInitialTasks(tasks: readonly TaskDefinition[] = TASK_DEFINITIONS): TaskState[] {
  return tasks.map((def) => ({
    id: def.id,
    title: def.title,
    firstStep: def.firstStep,
    icon: def.icon,
    workSeconds: def.workSeconds,
    progress: 0,
    deadlineMin: def.deadlineMin,
    deadlineLabel: def.deadlineLabel,
    completed: false,
    completedAtMin: null,
    missed: false,
    usedTwoMinuteStart: false,
  }));
}

function withCue(state: GameState, cue: SoundCue): GameState {
  return {
    ...state,
    soundCueSeq: state.soundCueSeq + 1,
    lastSoundCue: cue,
  };
}

function withToast(state: GameState, message: string, durationSec = 2.0): GameState {
  return {
    ...state,
    toastMessage: message,
    toastRemainingSec: durationSec,
  };
}

function appendTimeline(
  timeline: TimelineSegment[],
  kind: TimelineKind,
  startMin: number,
  endMin: number,
  taskId?: TaskId
): TimelineSegment[] {
  if (endMin <= startMin + 0.001) return timeline;
  const last = timeline[timeline.length - 1];
  if (last && last.kind === kind && last.taskId === taskId && Math.abs(last.endMin - startMin) < 1.5) {
    const next = timeline.slice();
    next[next.length - 1] = { ...last, endMin };
    return next;
  }
  return [...timeline, { kind, startMin, endMin, taskId }];
}

function getBaseIntervalForBand(gameMinutes: number): number {
  const band = getDayBand(gameMinutes);
  if (band === 'morning') return BALANCE.NOTIFICATION_INTERVAL_MORNING_SEC;
  if (band === 'afternoon') return BALANCE.NOTIFICATION_INTERVAL_AFTERNOON_SEC;
  return BALANCE.NOTIFICATION_INTERVAL_EVENING_SEC;
}

function scheduleNextNotification(
  rngState: number,
  gameMinutes: number
): { delaySec: number; nextRngState: number } {
  const base = getBaseIntervalForBand(gameMinutes);
  const { value, nextState } = nextRandom(rngState);
  const jitter = (value * 2 - 1) * BALANCE.NOTIFICATION_INTERVAL_JITTER;
  return {
    delaySec: Math.max(2.2, base * (1 + jitter)),
    nextRngState: nextState,
  };
}

function formatShortHour(min: number): string {
  const raw = formatClock(min);
  return raw.replace(':00 ', ' ');
}

function updateMissedDeadlines(tasks: TaskState[], gameMinutes: number): TaskState[] {
  let changed = false;
  const next = tasks.map((t) => {
    if (!t.completed && !t.missed && gameMinutes > t.deadlineMin) {
      changed = true;
      return { ...t, missed: true };
    }
    return t;
  });
  return changed ? next : tasks;
}

function getNextIncompleteTaskId(tasks: TaskState[], excludeId?: TaskId | null): TaskId | null {
  const upcoming = tasks
    .filter((t) => !t.completed && t.id !== excludeId)
    .sort((a, b) => a.deadlineMin - b.deadlineMin);
  return upcoming[0]?.id ?? null;
}

function insertNotification(
  current: NotificationItem[],
  notif: NotificationItem
): NotificationItem[] {
  if (current.length < BALANCE.MAX_NOTIFICATIONS) {
    return [...current, notif];
  }
  // Never evict an unread important notification when capping at 3
  const evictIndex = current.findIndex((n) => !n.importantKind);
  if (evictIndex >= 0) {
    return [...current.filter((_, idx) => idx !== evictIndex), notif];
  }
  return [...current.slice(1), notif];
}

function applyMissedImportantPenalty(
  state: GameState,
  notif: NotificationItem
): { state: GameState; label: string } {
  const kind = notif.importantKind;
  if (!kind) return { state, label: '' };

  const targetId = notif.targetTaskId ?? (kind === 'mentor_deadline' ? 'internship' : 'assignment');
  let label = notif.title;
  const tasks = state.tasks.map((t) => {
    if (t.id !== targetId) return t;
    if (kind === 'mentor_deadline') {
      const shiftedMin = Math.max(
        Math.min(t.deadlineMin, state.gameMinutes + 60),
        t.deadlineMin - BALANCE.IMPORTANT_DEADLINE_SHIFT_MIN
      );
      label = `${t.title} moved to ${formatShortHour(shiftedMin)} + rework`;
      if (t.completed) {
        return { ...t, deadlineMin: shiftedMin, deadlineLabel: formatShortHour(shiftedMin) };
      }
      const nextProgress = Math.max(0, t.progress - BALANCE.IMPORTANT_MISSED_PROGRESS_PENALTY);
      const extraWork = t.progress < BALANCE.IMPORTANT_MISSED_PROGRESS_PENALTY ? BALANCE.IMPORTANT_MISSED_EXTRA_WORK_SEC : 0;
      return {
        ...t,
        deadlineMin: shiftedMin,
        deadlineLabel: formatShortHour(shiftedMin),
        progress: nextProgress,
        workSeconds: t.workSeconds + extraWork,
        missed: state.gameMinutes > shiftedMin,
      };
    } else {
      label = `${t.title} checklist missed (+rework)`;
      if (t.completed) return t;
      const nextProgress = Math.max(0, t.progress - BALANCE.IMPORTANT_MISSED_PROGRESS_PENALTY);
      const extraWork = t.progress < BALANCE.IMPORTANT_MISSED_PROGRESS_PENALTY ? BALANCE.IMPORTANT_MISSED_EXTRA_WORK_SEC : 0;
      return {
        ...t,
        progress: nextProgress,
        workSeconds: t.workSeconds + extraWork,
      };
    }
  });

  const nextState: GameState = {
    ...state,
    tasks,
    focus: clamp(
      state.focus - BALANCE.FOCUS_IMPORTANT_MISSED_COST,
      BALANCE.FOCUS_MIN,
      BALANCE.FOCUS_MAX
    ),
    importantMissed: state.importantMissed + 1,
    importantMissedReasons: [...state.importantMissedReasons, label],
  };

  return { state: nextState, label };
}

function openImportantMessage(state: GameState, notif: NotificationItem): GameState {
  const kind = notif.importantKind as ImportantKind;
  const template = IMPORTANT_NOTIFICATION_TEMPLATES[kind];
  const targetId = notif.targetTaskId ?? template.targetTaskId;
  const remainingNotifs = state.notifications.filter((n) => n.id !== notif.id);

  let outcomeText = 'Handled with no penalty.';
  let nextTasks = state.tasks;

  if (kind === 'mentor_deadline') {
    nextTasks = state.tasks.map((t) => {
      if (t.id !== targetId) return t;
      const shiftedMin = Math.max(
        Math.min(t.deadlineMin, state.gameMinutes + 60),
        t.deadlineMin - BALANCE.IMPORTANT_DEADLINE_SHIFT_MIN
      );
      const newLabel = formatShortHour(shiftedMin);
      outcomeText = `${t.title} deadline updated to ${newLabel}. Because you read this early, you avoided rework.`;
      return {
        ...t,
        deadlineMin: shiftedMin,
        deadlineLabel: newLabel,
        missed: !t.completed && state.gameMinutes > shiftedMin,
      };
    });
  } else {
    nextTasks = state.tasks.map((t) => {
      if (t.id !== targetId) return t;
      if (t.completed) {
        outcomeText = `${t.title} already covers the updated checklist.`;
        return t;
      }
      const boosted = Math.min(0.99, t.progress + BALANCE.IMPORTANT_RUBRIC_HANDLED_BOOST);
      outcomeText = `Checklist noted for ${t.title} (+${Math.round(BALANCE.IMPORTANT_RUBRIC_HANDLED_BOOST * 100)}% clarity, no rework).`;
      return { ...t, progress: boosted };
    });
  }

  const activeMessage: ActiveMessageData = {
    kind,
    title: notif.title,
    body: notif.body,
    outcomeText,
    feedCtaTitle: template.feedCtaTitle,
    feedCtaSubtitle: template.feedCtaSubtitle,
  };

  return withCue(
    {
      ...state,
      screen: 'message',
      previousScreen: 'message',
      isHoldingWork: false,
      dismissHoldTargetId: null,
      dismissHoldSec: 0,
      notifications: remainingNotifs,
      tasks: nextTasks,
      importantHandled: state.importantHandled + 1,
      activeMessage,
      onboardingStep: state.onboardingStep === 'dismiss_notif' ? 'done' : state.onboardingStep,
    },
    { type: 'click' }
  );
}

function finalizeDismissNotification(state: GameState, targetId: number): GameState {
  const targetIndex = state.notifications.findIndex((n) => n.id === targetId);
  if (targetIndex < 0) {
    return { ...state, dismissHoldTargetId: null, dismissHoldSec: 0 };
  }
  const target = state.notifications[targetIndex];
  const nextNotifications = state.notifications.filter((_, idx) => idx !== targetIndex);

  let next: GameState = {
    ...state,
    notifications: nextNotifications,
    dismissHoldTargetId: null,
    dismissHoldSec: 0,
    onboardingStep:
      state.onboardingStep === 'dismiss_notif' ? 'done' : state.onboardingStep,
  };

  if (target.importantKind) {
    const penalized = applyMissedImportantPenalty(next, target);
    next = withToast(penalized.state, `Missed update: ${penalized.label}`, 3.0);
    return withCue(next, { type: 'notif_buzz', id: target.id });
  }

  // Ordinary distraction dismissed: no score and no free focus gain
  next.distractionsResisted += 1;
  return withCue(next, { type: 'notif_dismiss' });
}

function enterFeed(
  state: GameState,
  notificationId?: number,
  fromFinalDecision = false,
  explicitOffer = false
): GameState {
  const targetNotif =
    notificationId !== undefined
      ? state.notifications.find((n) => n.id === notificationId)
      : undefined;

  const isRebound = Boolean(targetNotif?.isRebound || state.reboundWindowSec > 0);
  const useTemptingOffer = Boolean(
    !fromFinalDecision &&
      (explicitOffer ||
        targetNotif?.isTemptingOffer ||
        isTemptingState(state.energy, state.focus))
  );

  const remainingNotifs = targetNotif
    ? state.notifications.filter((n) => n.id !== targetNotif.id)
    : state.notifications;

  const energyBoostGiven = useTemptingOffer ? BALANCE.FEED_TEMPT_ENERGY_BOOST : 0;
  const focusBoostGiven = useTemptingOffer ? BALANCE.FEED_TEMPT_FOCUS_BOOST : 0;

  // Tempting offer gives instant mood/energy relief now and applies the focus cost on exit
  const nextEnergy = useTemptingOffer
    ? clamp(state.energy + energyBoostGiven, BALANCE.ENERGY_MIN, BALANCE.ENERGY_MAX)
    : state.energy;
  const nextFocus = useTemptingOffer
    ? clamp(state.focus + focusBoostGiven, BALANCE.FOCUS_MIN, BALANCE.FOCUS_MAX)
    : clamp(state.focus - BALANCE.FOCUS_FEED_COST, BALANCE.FOCUS_MIN, BALANCE.FOCUS_MAX);

  const next: GameState = {
    ...state,
    screen: 'feed',
    previousScreen: 'feed',
    isHoldingWork: false,
    isHoldingPutItDown: false,
    putItDownHoldSec: 0,
    dismissHoldTargetId: null,
    dismissHoldSec: 0,
    activeMessage: null,
    focus: nextFocus,
    energy: nextEnergy,
    streak: 0,
    notifications: remainingNotifs,
    feedStartMin: state.gameMinutes,
    feedCardIndex: fromFinalDecision ? 9 : state.totalFeedCardsSwiped,
    feedCardsSwipedThisVisit: 0,
    feedFromFinalDecision: fromFinalDecision,
    feedFromTemptingOffer: useTemptingOffer,
    feedEnergyBoostGiven: energyBoostGiven,
    feedFocusBoostGiven: focusBoostGiven,
    feedEntries: state.feedEntries + 1,
    feedReboundEntries: state.feedReboundEntries + (isRebound ? 1 : 0),
    feedOfferEntries: state.feedOfferEntries + (useTemptingOffer ? 1 : 0),
    reboundPending: false,
    onboardingStep: 'done',
    justCompletedTaskId: null,
    reveal: null,
  };

  return withCue(next, { type: 'feed_enter' });
}

function buildRevealAndExitFeed(state: GameState): GameState {
  const lostGameMin = Math.max(0, state.gameMinutes - state.feedStartMin);
  const missedDeadlines = state.tasks
    .filter(
      (t) =>
        !t.completed &&
        t.deadlineMin > state.feedStartMin &&
        t.deadlineMin <= state.gameMinutes
    )
    .map((t) => ({ id: t.id, title: t.title, deadlineLabel: t.deadlineLabel }));

  const nextDelay = Math.min(state.nextNotificationInSec, BALANCE.FEED_REBOUND_DELAY_SEC);

  // Delayed focus crash if the player took the honest-looking tempting offer
  const nextFocus = state.feedFromTemptingOffer
    ? clamp(state.focus - BALANCE.FOCUS_FEED_COST, BALANCE.FOCUS_MIN, BALANCE.FOCUS_MAX)
    : state.focus;

  const next: GameState = {
    ...state,
    screen: 'reveal',
    previousScreen: 'reveal',
    focus: nextFocus,
    isHoldingPutItDown: false,
    putItDownHoldSec: 0,
    totalFeedGameMin: state.totalFeedGameMin + lostGameMin,
    nextNotificationInSec: Math.max(2.0, nextDelay),
    reboundWindowSec: BALANCE.FEED_REBOUND_WINDOW_SEC,
    reboundPending: true,
    tasks: updateMissedDeadlines(state.tasks, state.gameMinutes),
    reveal: {
      enteredAtMin: state.feedStartMin,
      exitedAtMin: state.gameMinutes,
      lostGameMin,
      cardsSwiped: state.feedCardsSwipedThisVisit,
      missedDeadlines,
      startBand: getDayBand(state.feedStartMin),
      endBand: getDayBand(state.gameMinutes),
      fromFinalDecision: state.feedFromFinalDecision,
      fromTemptingOffer: state.feedFromTemptingOffer,
      energyBoostGiven: state.feedEnergyBoostGiven,
      focusBoostGiven: state.feedFocusBoostGiven,
    },
  };

  return withCue(next, { type: 'feed_reveal' });
}

function spawnImportantNotification(state: GameState, kind: ImportantKind): GameState {
  const band = getDayBand(state.gameMinutes);
  const template = IMPORTANT_NOTIFICATION_TEMPLATES[kind];
  const notif: NotificationItem = {
    id: state.nextNotificationId,
    title: template.title,
    body: template.body,
    category: template.category,
    ageSec: 0,
    buzzing: false,
    band,
    isRebound: false,
    importantKind: kind,
    targetTaskId: template.targetTaskId,
  };

  return withCue(
    {
      ...state,
      notifications: insertNotification(state.notifications, notif),
      nextNotificationId: state.nextNotificationId + 1,
      mentorDeadlineSpawned: kind === 'mentor_deadline' ? true : state.mentorDeadlineSpawned,
      rubricUpdateSpawned: kind === 'rubric_update' ? true : state.rubricUpdateSpawned,
      firstNotificationSpawned: true,
    },
    { type: 'notif_spawn', band, id: notif.id }
  );
}

function spawnNotification(state: GameState): GameState {
  const band = getDayBand(state.gameMinutes);
  const temptingNow = isTemptingState(state.energy, state.focus);
  const pool =
    state.reboundPending && REBOUND_NOTIFICATION_TEMPLATES.length > 0
      ? REBOUND_NOTIFICATION_TEMPLATES
      : temptingNow
        ? TEMPTING_OFFER_TEMPLATES
        : getTemplatesForBand(band);

  const { index, nextState: rng1 } = pickRandomIndex(state.rngState, pool.length);
  const template = pool[index];

  const notif: NotificationItem = {
    id: state.nextNotificationId,
    title: template.title,
    body: template.body,
    category: template.category,
    ageSec: 0,
    buzzing: false,
    band,
    isRebound: state.reboundPending,
    isTemptingOffer: temptingNow && !state.reboundPending,
  };

  const { delaySec, nextRngState: rng2 } = scheduleNextNotification(rng1, state.gameMinutes);

  let onboardingStep = state.onboardingStep;
  if (!state.firstNotificationSpawned && onboardingStep === 'hold_work' && state.onboardingWorkHeldSec >= BALANCE.WORK_ONBOARDING_HOLD_SEC) {
    onboardingStep = 'dismiss_notif';
  } else if (!state.firstNotificationSpawned && state.hasPickedTask && onboardingStep === 'hold_work' && state.onboardingWorkHeldSec > 0) {
    onboardingStep = 'dismiss_notif';
  }

  return withCue(
    {
      ...state,
      rngState: rng2,
      notifications: insertNotification(state.notifications, notif),
      nextNotificationId: state.nextNotificationId + 1,
      nextNotificationInSec: delaySec,
      firstNotificationSpawned: true,
      reboundPending: false,
      onboardingStep,
    },
    { type: 'notif_spawn', band, id: notif.id }
  );
}

function finishDayByMidnight(state: GameState): GameState {
  const finalTasks = updateMissedDeadlines(state.tasks, BALANCE.DAY_END_MIN);
  return withCue(
    {
      ...state,
      gameMinutes: BALANCE.DAY_END_MIN,
      tasks: finalTasks,
      isHoldingWork: false,
      isHoldingPutItDown: false,
      putItDownHoldSec: 0,
      dismissHoldTargetId: null,
      dismissHoldSec: 0,
      screen: 'results',
      previousScreen: 'results',
      endedByMidnight: true,
      dayFinished: true,
    },
    { type: 'day_end', slept: false }
  );
}

export function createInitialState(
  seed: number = BALANCE.DEFAULT_SEED,
  demoMode = false,
  tasks?: readonly TaskDefinition[]
): GameState {
  const baseTasks = (tasks ?? TASK_DEFINITIONS).map((t) => ({ ...t }));
  return {
    screen: 'landing',
    previousScreen: 'landing',
    demoMode,
    seed,
    rngState: seed | 0,

    gameMinutes: BALANCE.DAY_START_MIN,
    elapsedRealSec: 0,
    introElapsedSec: 0,
    dayDurationSec: demoMode ? BALANCE.DEMO_DAY_DURATION_SEC : BALANCE.DAY_DURATION_SEC,

    focus: BALANCE.FOCUS_START,
    energy: BALANCE.ENERGY_START,
    streak: 0,
    longestStreak: 0,

    baseTasks,
    tasks: createInitialTasks(baseTasks),
    selectedTaskId: null,
    refocusRemainingSec: 0,
    isHoldingWork: false,
    onboardingWorkHeldSec: 0,

    focusModeRemainingSec: 0,
    focusModeCooldownSec: 0,
    breakRemainingSec: 0,
    breakCooldownSec: 0,
    phoneAwayRemainingSec: 0,
    phoneAwayUsed: false,

    notifications: [],
    nextNotificationId: 1,
    nextNotificationInSec: BALANCE.FIRST_NOTIFICATION_SEC,
    firstNotificationSpawned: false,
    reboundWindowSec: 0,
    reboundPending: false,
    dismissHoldTargetId: null,
    dismissHoldSec: 0,
    mentorDeadlineSpawned: false,
    rubricUpdateSpawned: false,
    activeMessage: null,

    feedStartMin: BALANCE.DAY_START_MIN,
    feedCardIndex: 0,
    feedCardsSwipedThisVisit: 0,
    totalFeedCardsSwiped: 0,
    putItDownHoldSec: 0,
    isHoldingPutItDown: false,
    feedFromFinalDecision: false,
    feedFromTemptingOffer: false,
    feedEnergyBoostGiven: 0,
    feedFocusBoostGiven: 0,
    reveal: null,

    finalDecisionShown: false,
    finalDecisionChoice: null,

    onboardingStep: 'pick_task',
    hasPickedTask: false,

    timeline: [],
    feedEntries: 0,
    feedReboundEntries: 0,
    feedOfferEntries: 0,
    totalFeedGameMin: 0,
    distractionsResisted: 0,
    importantHandled: 0,
    importantMissed: 0,
    importantMissedReasons: [],
    notificationsIgnoredToBuzz: 0,
    taskSwitches: 0,
    breaksTaken: 0,
    twoMinuteStartsUsed: 0,
    focusModesUsed: 0,

    soundCueSeq: 0,
    lastSoundCue: null,
    justCompletedTaskId: null,
    toastMessage: null,
    toastRemainingSec: 0,
    endedByMidnight: false,
    dayFinished: false,
  };
}

function tickIntro(state: GameState, dt: number): GameState {
  const nextIntro = state.introElapsedSec + dt;
  if (nextIntro >= BALANCE.INTRO_DURATION_SEC) {
    return {
      ...state,
      screen: 'game',
      previousScreen: 'game',
      introElapsedSec: BALANCE.INTRO_DURATION_SEC,
    };
  }
  return { ...state, introElapsedSec: nextIntro };
}

function tickFeed(state: GameState, dt: number): GameState {
  const prevMin = state.gameMinutes;
  const gameMinPerSec = getGameMinPerSec(state);
  const deltaMin = dt * gameMinPerSec * BALANCE.FEED_SPEED_MULTIPLIER;
  const nextMin = Math.min(BALANCE.DAY_END_MIN, prevMin + deltaMin);

  let next: GameState = {
    ...state,
    gameMinutes: nextMin,
    elapsedRealSec: state.elapsedRealSec + dt,
    timeline: appendTimeline(state.timeline, 'feed', prevMin, nextMin),
    tasks: updateMissedDeadlines(state.tasks, nextMin),
    focusModeRemainingSec: Math.max(0, state.focusModeRemainingSec - dt),
    focusModeCooldownSec: Math.max(0, state.focusModeCooldownSec - dt),
    breakCooldownSec: Math.max(0, state.breakCooldownSec - dt),
    phoneAwayRemainingSec: Math.max(0, state.phoneAwayRemainingSec - dt),
    putItDownHoldSec: state.isHoldingPutItDown
      ? Math.min(BALANCE.PUT_IT_DOWN_HOLD_SEC, state.putItDownHoldSec + dt)
      : Math.max(0, state.putItDownHoldSec - dt * 2.5),
  };

  if (next.isHoldingPutItDown && next.putItDownHoldSec >= BALANCE.PUT_IT_DOWN_HOLD_SEC) {
    return buildRevealAndExitFeed(next);
  }

  if (nextMin >= BALANCE.DAY_END_MIN) {
    return buildRevealAndExitFeed({ ...next, endedByMidnight: true });
  }

  return next;
}

function tickDesk(state: GameState, dt: number): GameState {
  let next: GameState = { ...state };
  next.elapsedRealSec += dt;
  next.justCompletedTaskId = null;

  if (next.toastRemainingSec > 0) {
    next.toastRemainingSec = Math.max(0, next.toastRemainingSec - dt);
    if (next.toastRemainingSec === 0) next.toastMessage = null;
  }

  // Visual breathing break pauses the clock briefly (the 30 game min were already spent up front)
  if (next.breakRemainingSec > 0) {
    next.breakRemainingSec = Math.max(0, next.breakRemainingSec - dt);
    next.breakCooldownSec = Math.max(0, next.breakCooldownSec - dt);
    next.focusModeCooldownSec = Math.max(0, next.focusModeCooldownSec - dt);
    next.focusModeRemainingSec = Math.max(0, next.focusModeRemainingSec - dt);
    next.phoneAwayRemainingSec = Math.max(0, next.phoneAwayRemainingSec - dt);
    if (next.breakRemainingSec === 0 && !next.finalDecisionShown && next.gameMinutes >= BALANCE.FINAL_DECISION_MIN && next.gameMinutes < BALANCE.DAY_END_MIN) {
      return withCue(
        {
          ...next,
          screen: 'decision',
          previousScreen: 'decision',
          isHoldingWork: false,
          finalDecisionShown: true,
        },
        { type: 'final_decision' }
      );
    }
    return next;
  }

  const prevMin = next.gameMinutes;
  const gameMinPerSec = getGameMinPerSec(next);
  const nextMin = Math.min(BALANCE.DAY_END_MIN, prevMin + dt * gameMinPerSec);
  next.gameMinutes = nextMin;

  // Cooldowns & timers
  next.focusModeRemainingSec = Math.max(0, next.focusModeRemainingSec - dt);
  next.focusModeCooldownSec = Math.max(0, next.focusModeCooldownSec - dt);
  next.breakCooldownSec = Math.max(0, next.breakCooldownSec - dt);
  next.phoneAwayRemainingSec = Math.max(0, next.phoneAwayRemainingSec - dt);
  next.reboundWindowSec = Math.max(0, next.reboundWindowSec - dt);

  const silenceActive = next.focusModeRemainingSec > 0 || next.phoneAwayRemainingSec > 0;

  // Hold-to-dismiss progress (grows longer as focus drops)
  if (next.dismissHoldTargetId !== null) {
    const exists = next.notifications.some((n) => n.id === next.dismissHoldTargetId);
    if (!exists) {
      next.dismissHoldTargetId = null;
      next.dismissHoldSec = 0;
    } else {
      const holdRequired = getDismissHoldSec(next.focus);
      next.dismissHoldSec = Math.min(holdRequired, next.dismissHoldSec + dt);
      if (next.dismissHoldSec >= holdRequired) {
        next = finalizeDismissNotification(next, next.dismissHoldTargetId);
      }
    }
  } else if (next.dismissHoldSec > 0) {
    next.dismissHoldSec = Math.max(0, next.dismissHoldSec - dt * 3);
  }

  // Refocus timer after switching tasks
  if (next.refocusRemainingSec > 0) {
    next.refocusRemainingSec = Math.max(0, next.refocusRemainingSec - dt);
  }

  // Work progression
  const selectedTask = next.selectedTaskId
    ? next.tasks.find((t) => t.id === next.selectedTaskId)
    : undefined;
  const canWork =
    next.isHoldingWork &&
    next.dismissHoldTargetId === null &&
    next.refocusRemainingSec <= 0 &&
    Boolean(selectedTask && !selectedTask.completed);

  if (canWork && selectedTask) {
    const speed = getWorkSpeedMultiplier(next);
    const deltaProgress = (dt * speed) / selectedTask.workSeconds;
    const newProgress = Math.min(1, selectedTask.progress + deltaProgress);
    const completedNow = newProgress >= 1;

    next.tasks = next.tasks.map((t) =>
      t.id === selectedTask.id
        ? {
            ...t,
            progress: newProgress,
            completed: completedNow ? true : t.completed,
            completedAtMin: completedNow ? nextMin : t.completedAtMin,
          }
        : t
    );

    next.focus = clamp(
      next.focus + BALANCE.FOCUS_RECOVERY_PER_SEC * dt,
      BALANCE.FOCUS_MIN,
      BALANCE.FOCUS_MAX
    );
    next.energy = clamp(
      next.energy - BALANCE.ENERGY_DRAIN_PER_SEC * dt,
      BALANCE.ENERGY_MIN,
      BALANCE.ENERGY_MAX
    );
    next.timeline = appendTimeline(next.timeline, 'work', prevMin, nextMin, selectedTask.id);
    next.onboardingWorkHeldSec += dt;

    if (
      next.onboardingStep === 'hold_work' &&
      next.onboardingWorkHeldSec >= BALANCE.WORK_ONBOARDING_HOLD_SEC
    ) {
      if (next.notifications.length > 0) {
        next.onboardingStep = 'dismiss_notif';
      } else if (next.firstNotificationSpawned) {
        next.onboardingStep = 'done';
      }
    }

    if (completedNow) {
      const nextId = getNextIncompleteTaskId(next.tasks, selectedTask.id);
      next.selectedTaskId = nextId;
      next.isHoldingWork = false;
      next.streak += 1;
      next.longestStreak = Math.max(next.longestStreak, next.streak);
      next.justCompletedTaskId = selectedTask.id;
      next = withToast(next, `Finished: ${selectedTask.title}`, 2.4);
      next = withCue(next, { type: 'task_complete', taskId: selectedTask.id });
    }
  } else {
    next.timeline = appendTimeline(next.timeline, 'idle', prevMin, nextMin);
  }

  // Update missed deadlines
  next.tasks = updateMissedDeadlines(next.tasks, nextMin);

  // Notification aging, buzzing & focus drain (suppressed during Focus Mode or Phone Away)
  if (!silenceActive) {
    let newlyBuzzedId: number | null = null;
    let buzzingCount = 0;

    next.notifications = next.notifications.map((n) => {
      const ageSec = n.ageSec + dt;
      const nowBuzzing = ageSec >= BALANCE.NOTIFICATION_BUZZ_AFTER_SEC;
      if (nowBuzzing && !n.buzzing) {
        newlyBuzzedId = n.id;
        next.notificationsIgnoredToBuzz += 1;
      }
      if (nowBuzzing) buzzingCount += 1;
      return { ...n, ageSec, buzzing: nowBuzzing };
    });

    if (buzzingCount > 0) {
      next.focus = clamp(
        next.focus - buzzingCount * BALANCE.FOCUS_BUZZ_DRAIN_PER_SEC * dt,
        BALANCE.FOCUS_MIN,
        BALANCE.FOCUS_MAX
      );
    }

    if (newlyBuzzedId !== null && !next.justCompletedTaskId) {
      next = withCue(next, { type: 'notif_buzz', id: newlyBuzzedId });
    }

    // Spawn the 2 important notifications at their scheduled day moments
    if (!next.mentorDeadlineSpawned && nextMin >= BALANCE.IMPORTANT_MENTOR_MIN) {
      next = spawnImportantNotification(next, 'mentor_deadline');
    } else if (!next.rubricUpdateSpawned && nextMin >= BALANCE.IMPORTANT_RUBRIC_MIN) {
      next = spawnImportantNotification(next, 'rubric_update');
    } else {
      // Spawn scheduled regular notifications
      next.nextNotificationInSec -= dt;
      if (next.nextNotificationInSec <= 0) {
        next = spawnNotification(next);
      }
    }
  }

  // Check 10:30 PM Final Decision
  if (
    !next.finalDecisionShown &&
    nextMin >= BALANCE.FINAL_DECISION_MIN &&
    nextMin < BALANCE.DAY_END_MIN
  ) {
    return withCue(
      {
        ...next,
        screen: 'decision',
        previousScreen: 'decision',
        isHoldingWork: false,
        dismissHoldTargetId: null,
        dismissHoldSec: 0,
        finalDecisionShown: true,
      },
      { type: 'final_decision' }
    );
  }

  // Check midnight end
  if (nextMin >= BALANCE.DAY_END_MIN) {
    return finishDayByMidnight(next);
  }

  return next;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_DAY': {
      const seed = action.seed ?? state.seed;
      const demoMode = action.demoMode ?? state.demoMode;
      const fresh = createInitialState(seed, demoMode, action.tasks);
      return withCue(
        {
          ...fresh,
          screen: 'intro',
          previousScreen: 'intro',
        },
        { type: 'click' }
      );
    }

    case 'PLAY_AGAIN': {
      const fresh = createInitialState(state.seed, state.demoMode, state.baseTasks);
      return withCue(
        {
          ...fresh,
          screen: 'intro',
          previousScreen: 'intro',
        },
        { type: 'click' }
      );
    }

    case 'RETURN_LANDING': {
      return createInitialState(state.seed, state.demoMode);
    }

    case 'SKIP_INTRO': {
      if (state.screen !== 'intro') return state;
      return withCue(
        {
          ...state,
          screen: 'game',
          previousScreen: 'game',
          introElapsedSec: BALANCE.INTRO_DURATION_SEC,
        },
        { type: 'click' }
      );
    }

    case 'TOGGLE_PAUSE': {
      if (state.screen === 'pause') {
        return {
          ...state,
          screen: state.previousScreen,
          isHoldingWork: false,
          isHoldingPutItDown: false,
          putItDownHoldSec: 0,
          dismissHoldTargetId: null,
          dismissHoldSec: 0,
        };
      }
      if (
        state.screen === 'game' ||
        state.screen === 'message' ||
        state.screen === 'feed' ||
        state.screen === 'reveal' ||
        state.screen === 'decision' ||
        state.screen === 'intro'
      ) {
        return {
          ...state,
          previousScreen: state.screen,
          screen: 'pause',
          isHoldingWork: false,
          isHoldingPutItDown: false,
          putItDownHoldSec: 0,
          dismissHoldTargetId: null,
          dismissHoldSec: 0,
        };
      }
      return state;
    }

    case 'FORCE_PAUSE': {
      if (
        state.screen === 'game' ||
        state.screen === 'message' ||
        state.screen === 'feed' ||
        state.screen === 'reveal' ||
        state.screen === 'decision' ||
        state.screen === 'intro'
      ) {
        return {
          ...state,
          previousScreen: state.screen,
          screen: 'pause',
          isHoldingWork: false,
          isHoldingPutItDown: false,
          putItDownHoldSec: 0,
          dismissHoldTargetId: null,
          dismissHoldSec: 0,
        };
      }
      return state;
    }

    case 'RESUME': {
      if (state.screen !== 'pause') return state;
      return {
        ...state,
        screen: state.previousScreen,
        isHoldingWork: false,
        isHoldingPutItDown: false,
        putItDownHoldSec: 0,
        dismissHoldTargetId: null,
        dismissHoldSec: 0,
      };
    }

    case 'TICK': {
      const dt = Math.max(0, Math.min(BALANCE.MAX_DT_SEC, action.dt));
      if (dt <= 0) return state;
      if (state.screen === 'intro') return tickIntro(state, dt);
      if (state.screen === 'feed') return tickFeed(state, dt);
      if (state.screen === 'game') return tickDesk(state, dt);
      return state;
    }

    case 'SELECT_TASK': {
      if (state.screen !== 'game') return state;
      const target = state.tasks.find((t) => t.id === action.taskId);
      if (!target || target.completed) return state;
      if (state.selectedTaskId === action.taskId) return state;

      const prevTask = state.selectedTaskId
        ? state.tasks.find((t) => t.id === state.selectedTaskId)
        : undefined;
      const incursSwitchPenalty = Boolean(prevTask && !prevTask.completed);

      let next: GameState = {
        ...state,
        selectedTaskId: action.taskId,
        hasPickedTask: true,
        isHoldingWork: false,
        refocusRemainingSec: incursSwitchPenalty ? BALANCE.REFOCUS_DURATION_SEC : 0,
        taskSwitches: state.taskSwitches + (incursSwitchPenalty ? 1 : 0),
        onboardingStep:
          state.onboardingStep === 'pick_task' ? 'hold_work' : state.onboardingStep,
      };

      if (incursSwitchPenalty) {
        next = withToast(next, 'Refocusing… (2s)', 1.6);
        next = withCue(next, { type: 'task_switch' });
      } else {
        next = withCue(next, { type: 'click' });
      }
      return next;
    }

    case 'SET_HOLDING_WORK': {
      if (state.screen !== 'game') return { ...state, isHoldingWork: false };
      if (action.holding && (!state.selectedTaskId || state.breakRemainingSec > 0)) {
        return state;
      }
      return {
        ...state,
        isHoldingWork: action.holding,
        dismissHoldTargetId: action.holding ? null : state.dismissHoldTargetId,
        dismissHoldSec: action.holding ? 0 : state.dismissHoldSec,
      };
    }

    case 'USE_TWO_MINUTE_START': {
      if (state.screen !== 'game' || state.breakRemainingSec > 0) return state;
      if (!state.selectedTaskId) return withToast(state, 'Pick a task first', 1.5);
      const task = state.tasks.find((t) => t.id === state.selectedTaskId);
      if (!task || task.completed || task.usedTwoMinuteStart) return state;

      const nextProgress = Math.min(1, task.progress + BALANCE.TWO_MINUTE_START_BOOST);
      const completedNow = nextProgress >= 1;
      const nextTasks = state.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              progress: nextProgress,
              usedTwoMinuteStart: true,
              completed: completedNow ? true : t.completed,
              completedAtMin: completedNow ? state.gameMinutes : t.completedAtMin,
            }
          : t
      );

      let next: GameState = {
        ...state,
        tasks: nextTasks,
        twoMinuteStartsUsed: state.twoMinuteStartsUsed + 1,
        selectedTaskId: completedNow ? getNextIncompleteTaskId(nextTasks, task.id) : state.selectedTaskId,
        isHoldingWork: completedNow ? false : state.isHoldingWork,
        streak: completedNow ? state.streak + 1 : state.streak,
        longestStreak: completedNow
          ? Math.max(state.longestStreak, state.streak + 1)
          : state.longestStreak,
        justCompletedTaskId: completedNow ? task.id : null,
      };
      if (completedNow) {
        next = withToast(next, `Finished: ${task.title}`, 2.4);
        next = withCue(next, { type: 'task_complete', taskId: task.id });
      } else {
        next = withToast(next, `Two-Minute Start: ${task.firstStep} (+15%)`, 2.0);
        next = withCue(next, { type: 'ability_two_min' });
      }
      return next;
    }

    case 'USE_FOCUS_MODE': {
      if (state.screen !== 'game' || state.breakRemainingSec > 0) return state;
      if (state.focusModeCooldownSec > 0 || state.focusModeRemainingSec > 0) return state;

      return withCue(
        withToast(
          {
            ...state,
            focusModeRemainingSec: BALANCE.FOCUS_MODE_DURATION_SEC,
            focusModeCooldownSec: BALANCE.FOCUS_MODE_COOLDOWN_SEC,
            focusModesUsed: state.focusModesUsed + 1,
            notifications: state.notifications.map((n) => ({ ...n, buzzing: false })),
          },
          'Focus Mode on — 10s calm, 1.3× speed',
          2.0
        ),
        { type: 'ability_focus' }
      );
    }

    case 'USE_CONTROLLED_BREAK': {
      if (state.screen !== 'game' || state.breakRemainingSec > 0) return state;
      if (state.breakCooldownSec > 0) return state;

      const startMin = state.gameMinutes;
      const endMin = Math.min(BALANCE.DAY_END_MIN, startMin + BALANCE.CONTROLLED_BREAK_GAME_MIN_COST);
      const nextTasks = updateMissedDeadlines(state.tasks, endMin);

      let next: GameState = {
        ...state,
        gameMinutes: endMin,
        energy: clamp(
          state.energy + BALANCE.CONTROLLED_BREAK_ENERGY_GAIN,
          BALANCE.ENERGY_MIN,
          BALANCE.ENERGY_MAX
        ),
        breakRemainingSec: BALANCE.CONTROLLED_BREAK_VISUAL_SEC,
        breakCooldownSec: BALANCE.CONTROLLED_BREAK_COOLDOWN_SEC,
        breaksTaken: state.breaksTaken + 1,
        isHoldingWork: false,
        dismissHoldTargetId: null,
        dismissHoldSec: 0,
        tasks: nextTasks,
        timeline: appendTimeline(state.timeline, 'break', startMin, endMin),
      };

      if (endMin >= BALANCE.DAY_END_MIN) {
        return finishDayByMidnight(next);
      }

      next = withToast(next, 'Controlled Break: +25 energy (−30m)', 2.0);
      return withCue(next, { type: 'ability_break' });
    }

    case 'USE_PHONE_AWAY': {
      if (state.screen !== 'game' || state.breakRemainingSec > 0) return state;
      if (state.phoneAwayUsed) return state;

      let next: GameState = {
        ...state,
        phoneAwayUsed: true,
        phoneAwayRemainingSec: BALANCE.PHONE_AWAY_SILENCE_SEC,
        dismissHoldTargetId: null,
        dismissHoldSec: 0,
        onboardingStep:
          state.onboardingStep === 'dismiss_notif' ? 'done' : state.onboardingStep,
      };

      let missedImportantCount = 0;
      let ordinaryCleared = 0;

      for (const notif of state.notifications) {
        if (notif.importantKind) {
          missedImportantCount += 1;
          next = applyMissedImportantPenalty(next, notif).state;
        } else {
          ordinaryCleared += 1;
        }
      }

      next.notifications = [];
      next.distractionsResisted += ordinaryCleared;

      const toast =
        missedImportantCount > 0
          ? `Phone away — 20s silence (${missedImportantCount} important ${missedImportantCount === 1 ? 'update' : 'updates'} missed!)`
          : 'Phone away — 20s of silence';

      return withCue(withToast(next, toast, missedImportantCount > 0 ? 3.2 : 2.2), {
        type: 'ability_phone_away',
      });
    }

    case 'START_DISMISS_HOLD': {
      if (state.screen !== 'game' || state.notifications.length === 0) return state;
      const top = state.notifications[state.notifications.length - 1];
      const targetId = action.id !== undefined ? action.id : top.id;
      if (!state.notifications.some((n) => n.id === targetId)) return state;
      if (state.dismissHoldTargetId === targetId) return state;
      return {
        ...state,
        dismissHoldTargetId: targetId,
        dismissHoldSec: 0,
        isHoldingWork: false,
      };
    }

    case 'STOP_DISMISS_HOLD': {
      if (state.dismissHoldTargetId === null && state.dismissHoldSec === 0) return state;
      return {
        ...state,
        dismissHoldTargetId: null,
        dismissHoldSec: 0,
      };
    }

    case 'OPEN_NOTIFICATION': {
      if (state.screen !== 'game' || state.notifications.length === 0) return state;
      const notif =
        action.notificationId !== undefined
          ? state.notifications.find((n) => n.id === action.notificationId)
          : state.notifications[state.notifications.length - 1];
      if (!notif) return state;

      if (notif.importantKind) {
        return openImportantMessage(state, notif);
      }

      return enterFeed(state, notif.id, false, Boolean(notif.isTemptingOffer));
    }

    case 'CLOSE_MESSAGE': {
      if (state.screen !== 'message') return state;
      return {
        ...state,
        screen: 'game',
        previousScreen: 'game',
        activeMessage: null,
      };
    }

    case 'OPEN_FEED_FROM_MESSAGE': {
      if (state.screen !== 'message') return state;
      return enterFeed(state, undefined, false, isTemptingState(state.energy, state.focus));
    }

    case 'ENTER_FEED': {
      if (state.screen !== 'game') return state;
      return enterFeed(state, action.notificationId, false, Boolean(action.fromOffer));
    }

    case 'SWIPE_FEED': {
      if (state.screen !== 'feed') return state;
      const dir = action.direction === 'prev' ? -1 : 1;
      const nextCount = state.feedCardsSwipedThisVisit + 1;
      return withCue(
        {
          ...state,
          feedCardIndex: state.feedCardIndex + dir,
          feedCardsSwipedThisVisit: nextCount,
          totalFeedCardsSwiped: state.totalFeedCardsSwiped + 1,
        },
        { type: 'feed_swipe', count: nextCount }
      );
    }

    case 'SET_HOLDING_PUT_IT_DOWN': {
      if (state.screen !== 'feed') return { ...state, isHoldingPutItDown: false };
      return { ...state, isHoldingPutItDown: action.holding };
    }

    case 'EXIT_REVEAL': {
      if (state.screen !== 'reveal') return state;
      if (state.gameMinutes >= BALANCE.DAY_END_MIN || state.endedByMidnight) {
        return finishDayByMidnight(state);
      }
      if (
        !state.finalDecisionShown &&
        state.gameMinutes >= BALANCE.FINAL_DECISION_MIN &&
        state.gameMinutes < BALANCE.DAY_END_MIN
      ) {
        return withCue(
          {
            ...state,
            screen: 'decision',
            previousScreen: 'decision',
            finalDecisionShown: true,
            reveal: null,
          },
          { type: 'final_decision' }
        );
      }
      return {
        ...state,
        screen: 'game',
        previousScreen: 'game',
        reveal: null,
      };
    }

    case 'CHOOSE_SLEEP': {
      if (state.screen !== 'decision') return state;
      const nextTimeline = appendTimeline(
        state.timeline,
        'sleep',
        state.gameMinutes,
        BALANCE.DAY_END_MIN
      );
      return withCue(
        {
          ...state,
          finalDecisionChoice: 'sleep',
          timeline: nextTimeline,
          screen: 'results',
          previousScreen: 'results',
          dayFinished: true,
          endedByMidnight: false,
          isHoldingWork: false,
        },
        { type: 'day_end', slept: true }
      );
    }

    case 'CHOOSE_ONE_MORE_EPISODE': {
      if (state.screen !== 'decision') return state;
      return enterFeed(
        {
          ...state,
          finalDecisionChoice: 'episode',
          finalDecisionShown: true,
        },
        undefined,
        true,
        false
      );
    }
  }
}
