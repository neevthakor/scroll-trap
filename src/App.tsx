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
import { BALANCE } from './config/balance';
import { createInitialState, gameReducer } from './game/reducer';
import {
  computeScoreSummary,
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
  const bootRef = useRef(readBootParams());
  const [state, dispatch] = useReducer(
    gameReducer,
    bootRef.current,
    (boot) => createInitialState(boot.seed, boot.demoMode)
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

  // Save best score once per completed day
  useEffect(() => {
    if (state.screen === 'results' && !savedResultRef.current) {
      savedResultRef.current = true;
      const summary = computeScoreSummary(state);
      const prevBest = loadBestScore();
      const updated = saveBestScore(summary.score);
      setBestScore(updated);
      setIsNewBest(summary.score > prevBest && summary.score > 0);
    } else if (state.screen !== 'results') {
      savedResultRef.current = false;
    }
  }, [state]);

  // Keyboard controls (Enter is intentionally left to native button focus so it never double-fires)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (howToPlayOpen) return;
        e.preventDefault();
        soundEngine.unlock();
        dispatch({ type: 'TOGGLE_PAUSE' });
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
    dispatch({
      type: 'START_DAY',
      seed: bootRef.current.seed,
      demoMode: bootRef.current.demoMode,
    });
  };

  const handlePlayAgain = () => {
    soundEngine.unlock();
    setIsNewBest(false);
    dispatch({ type: 'PLAY_AGAIN' });
  };

  const renderScreen = () => {
    if (state.screen === 'landing') {
      return (
        <>
          <LandingScreen
            bestScore={bestScore}
            muted={muted}
            demoMode={state.demoMode}
            onStart={handleStart}
            onOpenHowToPlay={() => {
              soundEngine.unlock();
              setHowToPlayOpen(true);
            }}
            onToggleMute={handleToggleMute}
          />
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
    <>
      {renderScreen()}
      {state.screen === 'pause' && (
        <PauseModal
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
    </>
  );
}

export default App;
