import { useMemo } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

const COLORS = ['#34d399', '#38bdf8', '#f5c451', '#a78bfa', '#fb7185'];

export function Confetti() {
  const reducedMotion = useReducedMotion();

  const pieces = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => ({
        id: i,
        left: `${(i * 19 + 7) % 98}%`,
        color: COLORS[i % COLORS.length],
        delay: `${((i * 13) % 18) * 0.12}s`,
        duration: `${2.6 + ((i * 7) % 10) * 0.18}s`,
        size: 6 + (i % 4) * 2,
      })),
    []
  );

  if (reducedMotion) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          style={{
            left: p.left,
            top: '-16px',
            width: `${p.size}px`,
            height: `${p.size * 1.4}px`,
            backgroundColor: p.color,
            animation: `confettiFall ${p.duration} linear ${p.delay} infinite`,
          }}
          className="absolute rounded-[2px]"
        />
      ))}
    </div>
  );
}
