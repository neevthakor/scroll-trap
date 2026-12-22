import { useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  intensity?: number;
}

/**
 * Lightweight CSS 3D perspective card with subtle pointer tilt.
 * Automatically flattens on touch pointers and when reduced motion is enabled.
 */
export function TiltCard({ children, className = '', intensity = 6 }: TiltCardProps) {
  const quiet = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, active: false });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (quiet || e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({
      rx: -py * intensity,
      ry: px * intensity,
      active: true,
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, active: false });
  };

  return (
    <div className="card-3d-wrap">
      <div
        ref={ref}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={
          quiet
            ? undefined
            : {
                transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
                transition: tilt.active ? 'transform 80ms ease-out' : 'transform 360ms cubic-bezier(0.2, 0.8, 0.2, 1)',
              }
        }
        className={`card-3d ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
