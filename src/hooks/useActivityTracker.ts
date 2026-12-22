import { useCallback, useEffect, useRef, useState } from 'react';
import {
  advanceActivity,
  createActivityState,
  loadActivityState,
  localDayKey,
  markInteraction,
  pushActivityEvent,
  saveActivityState,
  type ActivityMode,
  type LiveActivityState,
} from '../game/tracker';

/**
 * Real-time browser activity hook. Updates counters every second while open,
 * responds immediately to visibilitychange / blur / focus, and tracks Feed time.
 */
export function useActivityTracker(inFeed: boolean, trackIdle: boolean) {
  const [activity, setActivity] = useState<LiveActivityState>(() => loadActivityState());
  const inFeedRef = useRef(inFeed);
  const trackIdleRef = useRef(trackIdle);
  inFeedRef.current = inFeed;
  trackIdleRef.current = trackIdle;

  const isVisibleNow = () => {
    if (typeof document === 'undefined') return true;
    return !document.hidden;
  };

  useEffect(() => {
    const tick = () => {
      setActivity((prev) => {
        const next = advanceActivity(prev, {
          nowMs: Date.now(),
          dayKey: localDayKey(),
          isVisible: isVisibleNow(),
          inFeed: inFeedRef.current,
          trackIdle: trackIdleRef.current,
        });
        saveActivityState(next);
        return next;
      });
    };

    const interval = window.setInterval(tick, 1000);
    const onVisibility = () => tick();
    const onInteraction = () => {
      setActivity((prev) => markInteraction(prev, Date.now()));
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);
    window.addEventListener('pointerdown', onInteraction, { passive: true });
    window.addEventListener('keydown', onInteraction, { passive: true });

    // Immediate tick when entering/leaving the Feed
    tick();

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
      window.removeEventListener('pointerdown', onInteraction);
      window.removeEventListener('keydown', onInteraction);
    };
  }, [inFeed, trackIdle]);

  const logEvent = useCallback((label: string, mode: ActivityMode = 'focused') => {
    setActivity((prev) => {
      const next = pushActivityEvent(prev, label, mode, Date.now());
      saveActivityState(next);
      return next;
    });
  }, []);

  const resetActivity = useCallback(() => {
    const fresh = createActivityState(Date.now(), localDayKey());
    saveActivityState(fresh);
    setActivity(fresh);
  }, []);

  return { activity, logEvent, resetActivity };
}
