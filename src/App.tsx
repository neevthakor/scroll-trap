import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { EscapeGame } from './components/EscapeGame';
import { HowItWorksModal } from './components/HowItWorksModal';
import { LandingScreen } from './components/LandingScreen';
import { ProgressDialog } from './components/Progress';
import { QuestFlow, type CompletedQuestSummary } from './components/QuestFlow';
import { Room } from './components/Room';
import { ESCAPE_BALANCE } from './config/escapeBalance';
import { createEscapeState, type EscapeState } from './game/escape';
import {
  currentQuestStreak,
  finishEscapeRun,
  finishQuest,
  initialProgress,
  loadIntroSeen,
  loadProgress,
  localDay,
  saveIntroSeen,
  saveProgress,
  type Progress,
} from './game/progress';
import {
  loadActiveQuest,
  saveActiveQuest,
  type ActiveQuest,
  type QuestDistraction,
  type QuestOutcome,
} from './game/quest';
import { getDayBand, loadMuted, saveMuted } from './game/selectors';
import { useActivityTracker } from './hooks/useActivityTracker';
import { MotionContext, useSystemMotion } from './hooks/useReducedMotion';

type AppView = 'landing' | 'escape' | 'quest';

function readDemoFlag(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('demo') === '1';
}

export function App() {
  const [demoMode, setDemoMode] = useState<boolean>(readDemoFlag);
  const [view, setView] = useState<AppView>('landing');
  const [game, setGame] = useState<EscapeState>(() =>
    createEscapeState('exam', ESCAPE_BALANCE.DEMO_SEED, readDemoFlag())
  );
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [savedProgressOk, setSavedProgressOk] = useState(true);
  const [activeQuest, setActiveQuest] = useState<ActiveQuest | null>(() => loadActiveQuest());
  const [storageOk, setStorageOk] = useState(true);
  const [completedQuest, setCompletedQuest] = useState<CompletedQuestSummary | null>(null);

  const [panel, setPanel] = useState<'Progress' | 'Shop' | 'Activity' | null>(null);
  const [introOpen, setIntroOpen] = useState(false);
  const [introSource, setIntroSource] = useState<'auto' | 'manual'>('auto');

  const inFeed = view === 'escape' && game.phase === 'feed';
  const trackIdle = view !== 'quest' || !activeQuest || activeQuest.status !== 'running';
  const { activity, logEvent, resetActivity } = useActivityTracker(inFeed, trackIdle);

  const systemMotion = useSystemMotion();
  const [reduce, setReduce] = useState(() => {
    try {
      return localStorage.getItem('scroll_trap_motion_v1') === '1';
    } catch {
      return false;
    }
  });
  const quiet = systemMotion || reduce;

  const [muted, setMuted] = useState<boolean>(() => {
    const initial = loadMuted();
    soundEngine.setMuted(initial);
    return initial;
  });

  const updateProgress = useCallback((next: Progress) => {
    setProgress(next);
    setSavedProgressOk(saveProgress(next));
  }, []);

  const updateActiveQuest = useCallback((next: ActiveQuest | null) => {
    setActiveQuest(next);
    setStorageOk(saveActiveQuest(next));
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'scroll_trap_progress_v1') setProgress(loadProgress());
      else if (e.key === 'scroll_trap_active_quest_v1') setActiveQuest(loadActiveQuest());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleToggleMute = () => {
    soundEngine.unlock();
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    saveMuted(next);
  };

  const launchEscapePicker = () => {
    logEvent('Opened Escape the Day', 'focused');
    setGame(createEscapeState('exam', ESCAPE_BALANCE.DEMO_SEED, demoMode));
    setView('escape');
  };

  const handlePlayEscapeClick = () => {
    soundEngine.unlock();
    if (!loadIntroSeen()) {
      setIntroSource('auto');
      setIntroOpen(true);
      return;
    }
    launchEscapePicker();
  };

  const handleStartQuestClick = () => {
    soundEngine.unlock();
    setCompletedQuest(null);
    logEvent('Opened real Focus Quest', 'focused');
    setView('quest');
  };

  const handleEscapeRunFinished = useCallback(
    (finishedGame: EscapeState, score: number, coinsEarned: number) => {
      const latest = loadProgress();
      const { next } = finishEscapeRun(latest, {
        runId: finishedGame.runId,
        score,
        coinsEarned,
        demoMode: finishedGame.demoMode,
      });
      updateProgress(next);
      logEvent(
        `Finished Escape the Day (${score} pts${finishedGame.demoMode ? ', demo' : ''})`,
        'focused'
      );
    },
    [updateProgress, logEvent]
  );

  const handleSubmitQuestCheckIn = (
    quest: ActiveQuest,
    outcome: QuestOutcome,
    distraction: QuestDistraction | null
  ) => {
    soundEngine.unlock();
    const isDemoQuest = quest.id.startsWith('demo_');
    const actualMs = outcome === 'early_exit' ? quest.elapsedMs : quest.durationMs;

    if (isDemoQuest) {
      updateActiveQuest(null);
      setCompletedQuest({
        task: `${quest.task} (Demo preview)`,
        firstStep: quest.firstStep,
        plannedMin: quest.durationMin,
        actualMs,
        outcome,
        distraction,
        receipt: {
          alreadyAwarded: true,
          totalCoins: 0,
          lines: [],
          streakIncremented: false,
          streakReset: false,
          newQuestStreak: currentQuestStreak(loadProgress(), localDay()),
        },
      });
      return;
    }

    const latestProgress = loadProgress();
    const { next, receipt } = finishQuest(
      latestProgress,
      {
        id: quest.id,
        task: quest.task,
        firstStep: quest.firstStep,
        plannedMin: quest.durationMin,
        actualMs,
        outcome,
        distraction,
      },
      localDay()
    );
    updateProgress(next);
    updateActiveQuest(null);
    logEvent(
      outcome === 'early_exit'
        ? `Quest ended early: ${quest.task}`
        : `Quest check-in (${outcome}): ${quest.task}`,
      'focused'
    );
    setCompletedQuest({
      task: quest.task,
      firstStep: quest.firstStep,
      plannedMin: quest.durationMin,
      actualMs,
      outcome,
      distraction,
      receipt,
    });
    soundEngine.playCue({ type: 'task_complete', taskId: 'bug' });
  };

  const motionControl = (
    <label className="motion-control">
      <input
        type="checkbox"
        checked={quiet}
        disabled={systemMotion}
        onChange={(e) => {
          setReduce(e.target.checked);
          try {
            localStorage.setItem('scroll_trap_motion_v1', e.target.checked ? '1' : '0');
          } catch {
            // Session only
          }
        }}
      />
      Reduce motion {systemMotion && '(system)'}
    </label>
  );

  const settingsContent = (
    <>
      {motionControl}
      <p className="text-xs text-slate-300">
        Activity tracking observes only tab visibility and in-app Feed time locally in this browser. It cannot monitor other apps or off-screen productivity.
      </p>
      {!savedProgressOk && (
        <p className="text-xs text-amber-200">
          Browser storage is unavailable—changes last for this session only.
        </p>
      )}
      <button
        type="button"
        className="reset"
        onClick={() => {
          if (
            window.confirm(
              'Reset Focus Coins, game scores, quest history, activity log, achievements, and cosmetics? Audio and motion settings stay.'
            )
          ) {
            updateProgress(initialProgress());
            updateActiveQuest(null);
            resetActivity();
            setCompletedQuest(null);
          }
        }}
      >
        Reset saved progress
      </button>
    </>
  );

  const roomBand = view === 'escape' ? getDayBand(game.gameMinutes) : 'morning';
  const screenTag = inFeed ? 'feed' : view === 'landing' ? 'landing' : 'game';

  return (
    <MotionContext.Provider value={quiet}>
      <div
        className="world"
        data-screen={screenTag}
        data-quiet={quiet}
        data-desk={progress.equipped.desk}
        data-plant={progress.equipped.plant}
        data-phone={progress.equipped.phone}
        data-light={progress.equipped.light}
        data-effect={progress.equipped.effect}
      >
        <Room band={roomBand} quiet={quiet} />

        <div className="stage">
          {view === 'landing' && (
            <LandingScreen
              coins={progress.coins}
              questStreak={currentQuestStreak(progress, localDay())}
              bestGameScore={progress.bestGameScore}
              demoMode={demoMode}
              muted={muted}
              hasActiveQuest={Boolean(activeQuest)}
              activity={activity}
              onPlayEscape={handlePlayEscapeClick}
              onStartQuest={handleStartQuestClick}
              onToggleDemo={() => setDemoMode((d) => !d)}
              onOpenProgress={() => setPanel('Progress')}
              onOpenActivity={() => setPanel('Activity')}
              onOpenShop={() => setPanel('Shop')}
              onOpenHowToPlay={() => {
                setIntroSource('manual');
                setIntroOpen(true);
              }}
              onToggleMute={handleToggleMute}
              settings={settingsContent}
            />
          )}

          {view === 'escape' && (
            <EscapeGame
              game={game}
              muted={muted}
              onChange={setGame}
              onRunFinished={handleEscapeRunFinished}
              onLogEvent={logEvent}
              onToggleMute={handleToggleMute}
              onStartQuest={handleStartQuestClick}
              onBackHome={() => setView('landing')}
              onPlayCue={(type) => {
                soundEngine.unlock();
                if (type === 'feed_swipe') {
                  soundEngine.playCue({ type: 'feed_swipe', count: game.feedSwipesThisVisit + 1 });
                } else if (type === 'task_complete') {
                  soundEngine.playCue({ type: 'task_complete', taskId: 'bug' });
                } else {
                  soundEngine.playCue({ type });
                }
              }}
            />
          )}

          {view === 'quest' && (
            <QuestFlow
              activeQuest={activeQuest}
              completedSummary={completedQuest}
              activity={activity}
              demoMode={demoMode}
              muted={muted}
              storageAvailable={storageOk}
              onUpdateActiveQuest={updateActiveQuest}
              onSubmitCheckIn={handleSubmitQuestCheckIn}
              onStartAnother={() => {
                setCompletedQuest(null);
                updateActiveQuest(null);
              }}
              onBackHome={() => setView('landing')}
              onToggleMute={handleToggleMute}
            />
          )}
        </div>

        {panel && (
          <ProgressDialog
            panel={panel}
            progress={progress}
            activity={activity}
            onUpdate={updateProgress}
            onClose={() => setPanel(null)}
          />
        )}

        <HowItWorksModal
          open={introOpen}
          onSkip={() => {
            saveIntroSeen();
            setIntroOpen(false);
            if (introSource === 'auto') {
              launchEscapePicker();
            }
          }}
          onContinue={() => {
            saveIntroSeen();
            setIntroOpen(false);
            launchEscapePicker();
          }}
        />
      </div>
    </MotionContext.Provider>
  );
}

export default App;
