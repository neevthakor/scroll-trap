import { useEffect, useRef } from 'react';
import { BALANCE } from '../config/balance';
import type { GameAction, ScreenMode } from '../game/types';

/**
 * Single requestAnimationFrame delta-time loop driving all simulation time.
 * Automatically pauses when the browser tab becomes hidden.
 */
export function useGameLoop(
  screen: ScreenMode,
  dispatch: React.Dispatch<GameAction>
): void {
  const screenRef = useRef<ScreenMode>(screen);
  screenRef.current = screen;

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(BALANCE.MAX_DT_SEC, Math.max(0, rawDt));

      const s = screenRef.current;
      if (s === 'intro' || s === 'game' || s === 'feed') {
        dispatch({ type: 'TICK', dt });
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    const onVisibilityChange = () => {
      if (document.hidden) {
        dispatch({ type: 'FORCE_PAUSE' });
      } else {
        lastTime = performance.now();
      }
    };

    const onWindowBlur = () => {
      // Only reset timestamp; tab hide handles auto-pause cleanly
      lastTime = performance.now();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onWindowBlur);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onWindowBlur);
    };
  }, [dispatch]);
}
