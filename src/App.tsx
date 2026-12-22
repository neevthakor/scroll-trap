import { useEffect, useReducer, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { DeskScreen } from './components/DeskScreen';
import { FeedScreen } from './components/FeedScreen';
import { FinalDecisionModal } from './components/FinalDecisionModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { IntroScreen } from './components/IntroScreen';
import { LandingScreen } from './components/LandingScreen';
import { PauseModal } from './components/PauseModal';
import { ResultsScreen } from './components/ResultsScreen';
import { RevealScreen } from './components/RevealScreen';
import { finish, loadProgress, saveProgress, localDay, initialProgress, type Progress, type Receipt } from './game/progress';
import { Earnings } from './components/Progress';
import { PlanDay } from './components/PlanDay';
import { planTasks, type Plan } from './config/scenarios';
import { Room } from './components/Room';
import { MotionContext, useSystemMotion } from './hooks/useReducedMotion';
import { BALANCE } from './config/balance';
import { createInitialState, gameReducer } from './game/reducer';
import {
  computeScoreSummary,
  getDayBand,
  getRemainingRealSec,
  loadBestScore,
  loadMuted,
  saveBestScore,
  saveMuted,
} from './game/selectors';
import { useGameLoop } from './hooks/useGameLoop';

function readBootParams(): { demoMode: boolean; seed: number } {
  if (typeof window === 'undefined') {
    return { demoMode: false, seed: BALANCE.DEFAULT_SEED };
  }
  const params = new URLSearchParams(window.location.search);
  const demoMode = params.get('demo') === '1';
  const rawSeed = params.get('seed');
  const parsedSeed = rawSeed ? Number.parseInt(rawSeed, 10) : NaN;
  const seed = Number.isFinite(parsedSeed) && parsedSeed > 0 ? parsedSeed : BALANCE.DEFAULT_SEED;
  return { demoMode, seed };
}

export function App() {
  const [bootParams] = useState(readBootParams);
  const [state, dispatch] = useReducer(
    gameReducer,
    bootParams,
    (boot) => createInitialState(boot.seed, boot.demoMode)
  );

  const [plan, setPlan] = useState<Plan>({ scenario: 0, title: '', step: '' });
  const [progress, setProgress] = useState(() => loadProgress());
  const [saved, setSaved] = useState(true);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const run = useRef(0);
  function updateProgress(next: Progress) {
    setProgress(next);
    setSaved(saveProgress(next));
  }
  const systemMotion = useSystemMotion();
  const [reduce, setReduce] = useState(() => {
    try { return localStorage.getItem('scroll_trap_motion_v1') === '1'; } catch { return false; }
  });
  const quiet = systemMotion || reduce;
  const motionControl = (
    <label className="motion-control">
      <input type="checkbox" checked={quiet} disabled={systemMotion} onChange={e => {
        setReduce(e.target.checked);
        try { localStorage.setItem('scroll_trap_motion_v1', e.target.checked ? '1' : '0'); } catch { /* Session only */ }
      }}/>
      Reduce motion {systemMotion && '(system)'}
    </label>
  );
  const [muted, setMuted] = useState<boolean>(() => {
    const initial = loadMuted();
    soundEngine.setMuted(initial);
    return initial;
  });
  const [bestScore, setBestScore] = useState<number>(() => loadBestScore());
  const [isNewBest, setIsNewBest] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const lastCueSeqRef = useRef(0);
  const savedResultRef = useRef(false);

  // Drive single delta-time loop + tab-hide auto-pause
  useGameLoop(state.screen, dispatch);

  // Trigger audio cues emitted by the pure reducer
  useEffect(() => {
    if (state.soundCueSeq !== lastCueSeqRef.current && state.lastSoundCue) {
      lastCueSeqRef.current = state.soundCueSeq;
      soundEngine.playCue(state.lastSoundCue);
    }
  }, [state.soundCueSeq, state.lastSoundCue]);

  // Continuous sound feedback: Put-it-down hold tone, work pulse, final 20s heartbeat
  useEffect(() => {
    const activeHold = state.screen === 'feed' && state.isHoldingPutItDown;
    const progress = state.putItDownHoldSec / BALANCE.PUT_IT_DOWN_HOLD_SEC;
    soundEngine.updateHoldTone(activeHold, progress);

    if (state.screen === 'game' && state.isHoldingWork && state.refocusRemainingSec <= 0 && state.breakRemainingSec <= 0) {
      soundEngine.playWorkPulse(performance.now());
    }

    if (state.screen === 'game' || state.screen === 'feed') {
      const remaining = getRemainingRealSec(state);
      if (remaining > 0 && remaining <= BALANCE.HEARTBEAT_LAST_SEC) {
        const urgency = 1 - remaining / BALANCE.HEARTBEAT_LAST_SEC;
        soundEngine.playHeartbeat(performance.now(), urgency);
      }
    }

    if (state.screen === 'pause' || state.screen === 'reveal' || state.screen === 'results' || state.screen === 'landing') {
      soundEngine.stopHoldTone();
    }
  });

  // Settle rewards and best score once per completed day
  useEffect(() => {
    if (state.screen === 'results' && !savedResultRef.current) {
      savedResultRef.current = true;
      const result = finish(progress, state, run.current, localDay());
      if (result) {
        updateProgress(result.next);
        setReceipt(result.receipt);
      }
      const summary = computeScoreSummary(state);
      const prevBest = loadBestScore();
      const updated = saveBestScore(summary.score);
      setBestScore(updated);
      setIsNewBest(summary.score > prevBest && summary.score > 0);
    } else if (state.screen !== 'results') {
      savedResultRef.current = false;
    }
  }, [state, progress]);

  // Keyboard controls (Enter is intentionally left to native button focus so it never double-fires)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (howToPlayOpen || state.screen === 'landing') return;
        e.preventDefault();
        soundEngine.unlock();
        dispatch({ type: 'TOGGLE_PAUSE' });
        return;
      }

      if (state.screen === 'feed' && e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) dispatch({ type: 'SET_HOLDING_PUT_IT_DOWN', holding: true });
        return;
      }
      if (state.screen === 'game') {
        if (e.code === 'Space') {
          e.preventDefault();
          if (!e.repeat) {
            soundEngine.unlock();
            dispatch({ type: 'SET_HOLDING_WORK', holding: true });
          }
          return;
        }
        if (e.repeat) return;
        if (e.key === '1') {
          soundEngine.unlock();
          dispatch({ type: 'USE_TWO_MINUTE_START' });
        } else if (e.key === '2') {
          soundEngine.unlock();
          dispatch({ type: 'USE_FOCUS_MODE' });
        } else if (e.key === '3') {
          soundEngine.unlock();
          dispatch({ type: 'USE_CONTROLLED_BREAK' });
        } else if (e.key === '4') {
          soundEngine.unlock();
          dispatch({ type: 'USE_PHONE_AWAY' });
        } else if (e.key === 'x' || e.key === 'X') {
          soundEngine.unlock();
          dispatch({ type: 'DISMISS_NOTIFICATION' });
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        dispatch({ type: 'SET_HOLDING_WORK', holding: false });
        dispatch({ type: 'SET_HOLDING_PUT_IT_DOWN', holding: false });
      }
    };

    const onBlur = () => {
      dispatch({ type: 'SET_HOLDING_WORK', holding: false });
      dispatch({ type: 'SET_HOLDING_PUT_IT_DOWN', holding: false });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [state.screen, howToPlayOpen]);

  const handleToggleMute = () => {
    soundEngine.unlock();
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    saveMuted(next);
  };

  const handleStart = () => {
    soundEngine.unlock();
    setIsNewBest(false);
    setReceipt(null);
    run.current = progress.runs + 1;
    dispatch({
      type: 'START_DAY',
      tasks: planTasks(plan),
      seed: bootParams.seed,
      demoMode: bootParams.demoMode,
    });
  };

  const handlePlayAgain = () => {
    soundEngine.unlock();
    setIsNewBest(false);
    setReceipt(null);
    run.current = progress.runs + 1;
    dispatch({ type: 'PLAY_AGAIN' });
  };

  const renderScreen = () => {
    if (state.screen === 'landing') {
      return (
        <>
          <div ref={el => { if (el) el.inert = howToPlayOpen; }}>
            <LandingScreen
              scenario={<PlanDay plan={plan} onChange={setPlan} demo={state.demoMode}/>}
              progress={progress}
              update={updateProgress}
              settings={<>
                {motionControl}
                <p>Coins, daily streaks and collections stay in this browser. Clearing site data can erase them. Changing the device clock or time zone can affect your streak.</p>
                {!saved && <p>Storage unavailable. Progress lasts only for this session.</p>}
                <button className="reset" onClick={() => {
                  if (window.confirm('Reset coins, daily streak, challenges, achievements and cosmetics? Your best score and preferences will stay.')) updateProgress(initialProgress());
                }}>Reset progress</button>
              </>}
              bestScore={bestScore}
              muted={muted}
              onStart={handleStart}
              onOpenHowToPlay={() => {
                soundEngine.unlock();
                setHowToPlayOpen(true);
              }}
              onToggleMute={handleToggleMute}
            />
          </div>
          <HowToPlayModal open={howToPlayOpen} onClose={() => setHowToPlayOpen(false)} />
        </>
      );
    }

    if (state.screen === 'intro') {
      return (
        <IntroScreen
          introElapsedSec={state.introElapsedSec}
          onSkip={() => {
            soundEngine.unlock();
            dispatch({ type: 'SKIP_INTRO' });
          }}
        />
      );
    }

    if (state.screen === 'feed') {
      return (
        <FeedScreen
          cardIndex={state.feedCardIndex}
          cardsSwiped={state.feedCardsSwipedThisVisit}
          putItDownHoldSec={state.putItDownHoldSec}
          isHoldingPutItDown={state.isHoldingPutItDown}
          onSwipe={(direction) => {
            soundEngine.unlock();
            dispatch({ type: 'SWIPE_FEED', direction });
          }}
          onHoldPutItDownChange={(holding) => {
            if (holding) soundEngine.unlock();
            dispatch({ type: 'SET_HOLDING_PUT_IT_DOWN', holding });
          }}
          onPause={() => dispatch({ type: 'TOGGLE_PAUSE' })}
        />
      );
    }

    if (state.screen === 'reveal' && state.reveal) {
      return (
        <RevealScreen
          reveal={state.reveal}
          endedByMidnight={state.endedByMidnight || state.gameMinutes >= BALANCE.DAY_END_MIN}
          onContinue={() => {
            soundEngine.unlock();
            dispatch({ type: 'EXIT_REVEAL' });
          }}
        />
      );
    }

    if (state.screen === 'results') {
      return (
        <ResultsScreen
          state={state}
          bestScore={bestScore}
          isNewBest={isNewBest}
          earnings={receipt && <Earnings receipt={receipt} progress={progress} saved={saved}/>}
          onPlayAgain={handlePlayAgain}
          onReturnHome={() => {
            soundEngine.unlock();
            dispatch({ type: 'RETURN_LANDING' });
          }}
        />
      );
    }

    // Active desk (also rendered behind pause or 10:30 PM final decision modal)
    const tasksRemaining = state.tasks.filter((t) => !t.completed).length;

    return (
      <>
        <div ref={el => { if (el) el.inert = state.screen === 'decision'; }}>
          <DeskScreen
            state={state}
            muted={muted}
            onSelectTask={(taskId) => {
              soundEngine.unlock();
              dispatch({ type: 'SELECT_TASK', taskId });
            }}
            onHoldWorkChange={(holding) => {
              if (holding) soundEngine.unlock();
              dispatch({ type: 'SET_HOLDING_WORK', holding });
            }}
            onTwoMinuteStart={() => {
              soundEngine.unlock();
              dispatch({ type: 'USE_TWO_MINUTE_START' });
            }}
            onFocusMode={() => {
              soundEngine.unlock();
              dispatch({ type: 'USE_FOCUS_MODE' });
            }}
            onControlledBreak={() => {
              soundEngine.unlock();
              dispatch({ type: 'USE_CONTROLLED_BREAK' });
            }}
            onPhoneAway={() => {
              soundEngine.unlock();
              dispatch({ type: 'USE_PHONE_AWAY' });
            }}
            onDismissNotification={(id) => {
              soundEngine.unlock();
              dispatch({ type: 'DISMISS_NOTIFICATION', id });
            }}
            onEnterFeed={(id) => {
              soundEngine.unlock();
              dispatch({ type: 'ENTER_FEED', notificationId: id });
            }}
            onPause={() => dispatch({ type: 'TOGGLE_PAUSE' })}
            onToggleMute={handleToggleMute}
          />
        </div>
        {state.screen === 'decision' && (
          <FinalDecisionModal
            gameMinutes={state.gameMinutes}
            tasksRemaining={tasksRemaining}
            onSleep={() => {
              soundEngine.unlock();
              dispatch({ type: 'CHOOSE_SLEEP' });
            }}
            onOneMoreEpisode={() => {
              soundEngine.unlock();
              dispatch({ type: 'CHOOSE_ONE_MORE_EPISODE' });
            }}
          />
        )}
      </>
    );
  };

  return (
    <MotionContext.Provider value={quiet}>
      <div className="world" data-screen={state.screen} data-quiet={quiet}
        data-desk={progress.equipped.desk} data-plant={progress.equipped.plant}
        data-phone={progress.equipped.phone} data-light={progress.equipped.light} data-effect={progress.equipped.effect}>
        <Room band={getDayBand(state.gameMinutes)} quiet={quiet}/>
        <div className="stage" ref={el => { if (el) el.inert = state.screen === 'pause'; }}>
          {renderScreen()}
        </div>
        {state.screen === 'pause' && (
          <PauseModal
            motionControl={motionControl}
            muted={muted}
            onResume={() => {
              soundEngine.unlock();
              dispatch({ type: 'RESUME' });
            }}
            onRestart={handlePlayAgain}
            onReturnHome={() => {
              soundEngine.unlock();
              dispatch({ type: 'RETURN_LANDING' });
            }}
            onToggleMute={handleToggleMute}
          />
        )}
      </div>
    </MotionContext.Provider>
  );
}

export default App;
