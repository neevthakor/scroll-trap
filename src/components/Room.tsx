import { memo, useEffect, useRef } from 'react';
import type { DayBand } from '../game/types';

/**
 * Cozy 2.5D/3D parallax room backdrop with subtle pointer-driven depth.
 * Automatically locks still when reduced motion is enabled.
 */
export const Room = memo(function Room({ band, quiet }: { band: DayBand; quiet: boolean }) {
  const roomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (quiet || typeof window === 'undefined') return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !roomRef.current) return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      roomRef.current.style.setProperty('--px', `${(-nx * 18).toFixed(1)}px`);
      roomRef.current.style.setProperty('--py', `${(-ny * 12).toFixed(1)}px`);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [quiet]);

  return (
    <div ref={roomRef} className="room" data-still={quiet} data-band={band} aria-hidden="true">
      <div className="room-image" />
      <div className="room-shade" />
      <div className="light" />
      {Array.from({ length: 20 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 29) % 97}%`,
            top: `${(i * 19) % 93}%`,
            animationDelay: `-${i % 9}s`,
            animationDuration: `${7 + (i % 5)}s`,
          }}
        />
      ))}
    </div>
  );
});
