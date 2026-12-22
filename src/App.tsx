import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { HowItWorksModal } from './components/HowItWorksModal';
import { LandingScreen } from './components/LandingScreen';
import { ProgressDialog } from './components/Progress';
import { QuestFlow, type CompletedQuestSummary } from './components/QuestFlow';
import { Room } from './components/Room';
import { StoryScreen } from './components/StoryScreen';
import {
  currentQuestStreak,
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
import { createStoryState, type StoryState } from './game/story';
import { useActivityTracker } from './hooks/useActivityTracker';
import { MotionContext, useSystemMotion } from './hooks/useReducedMotion';

type AppView = 'landing' | 'story' | 'quest';

export function App() {
  const [view, setView] = useState<AppView>('landing');
  const [story, setStory] = useState<StoryState>(() => createStoryState('internship'));
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [savedProgressOk, setSavedProgressOk] = useState(true);
  const [activeQuest, setActiveQuest] = useState<ActiveQuest | null>(() => loadActiveQuest());
  const [storageOk, setStorageOk] = useState(true);
  const [completedQuest, setCompletedQuest] = useState<CompletedQuestSummary | null>(null);

  const [panel, setPanel] = useState<'Progress' | 'Shop' | 'Activity' | null>(null);
  const [introOpen, setIntroOpen] = useState(false);
  const [introSource, setIntroSource] = useState<'auto' | 'manual'>('auto');
  const [pendingAfterIntro, setPendingAfterIntro] = useState<'story' | 'quest' | null>(null);

  const inFeed = view === 'story' && story.phase === 'feed';
  // Don't mark user "idle" while actively working away from screen during a Focus Quest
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
      if (e.key === 'scroll_trap_progress_v1') {
        setProgress(loadProgress());
      } else if (e.key === 'scroll_trap_active_quest_v1') {
        setActiveQuest(loadActiveQuest());
      }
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

  const handlePlayStoryClick = () => {
    soundEngine.unlock();
    if (!loadIntroSeen()) {
      setIntroSource('auto');
      setPendingAfterIntro('story');
      setIntroOpen(true);
      return;
    }
    logEvent('Started distraction story', 'focused');
    setStory(createStoryState('internship'));
    setView('story');
  };

  const handleStartQuestClick = () => {
    soundEngine.unlock();
    setCompletedQuest(null);
    logEvent('Opened real Focus Quest', 'focused');
    setView('quest');
  };

  const handleFinishIntro = (destination: 'story' | 'quest') => {
    saveIntroSeen();
    setIntroOpen(false);
    setPendingAfterIntro(null);
    if (destination === 'story') {
      logEvent('Started distraction story', 'focused');
      setStory(createStoryState('internship'));
      setView('story');
    } else {
      setCompletedQuest(null);
      setView('quest');
    }
  };

  const handleSubmitQuestCheckIn = (
    quest: ActiveQuest,
    outcome: QuestOutcome,
    distraction: QuestDistraction | null
  ) => {
    soundEngine.unlock();
    const actualMs = outcome === 'early_exit' ? quest.elapsedMs : quest.durationMs;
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
        Activity tracking measures only tab visibility and in-app Feed time locally in this browser. Focus Coins, cosmetics, and Focus Quests are stored locally.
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
              'Reset Focus Coins, quest history, activity log, achievements, and cosmetics? Your audio and motion settings stay.'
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

  const roomBand = view === 'story' ? getDayBand(story.gameMinutes) : 'morning';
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
              muted={muted}
              hasActiveQuest={Boolean(activeQuest)}
              activity={activity}
              onPlayStory={handlePlayStoryClick}
              onStartQuest={handleStartQuestClick}
              onOpenProgress={() => setPanel('Progress')}
              onOpenActivity={() => setPanel('Activity')}
              onOpenShop={() => setPanel('Shop')}
              onOpenHowToPlay={() => {
                setIntroSource('manual');
                setPendingAfterIntro('story');
                setIntroOpen(true);
              }}
              onToggleMute={handleToggleMute}
              settings={settingsContent}
            />
          )}

          {view === 'story' && (
            <StoryScreen
              story={story}
              activity={activity}
              muted={muted}
              onChangeStory={setStory}
              onLogEvent={logEvent}
              onToggleMute={handleToggleMute}
              onStartQuest={handleStartQuestClick}
              onBackHome={() => setView('landing')}
              onPlayCue={(type) => {
                soundEngine.unlock();
                if (type === 'feed_swipe') {
                  soundEngine.playCue({ type: 'feed_swipe', count: story.feedCardsSwiped + 1 });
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
          primaryLabel={pendingAfterIntro === 'quest' ? 'Start a Focus Quest' : 'Play the Story'}
          onSkip={() => {
            saveIntroSeen();
            setIntroOpen(false);
            if (introSource === 'auto' && pendingAfterIntro === 'story') {
              setStory(createStoryState('internship'));
              setView('story');
            }
            setPendingAfterIntro(null);
          }}
          onContinue={() => handleFinishIntro(pendingAfterIntro ?? 'story')}
        />
      </div>
    </MotionContext.Provider>
  );
}

export default App;
