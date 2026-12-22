import { memo } from 'react';
import type { DayBand } from '../game/types';

export const Room = memo(function Room({ band, quiet }: { band: DayBand; quiet: boolean }) {
  return (
    <div className="room" data-still={quiet} data-band={band} aria-hidden="true">
      <div className="room-image" />
      <div className="light" />
      {Array.from({ length: 22 }, (_, i) =>
        <i key={i} style={{ left: (i * 29 % 97) + '%', top: (i * 19 % 93) + '%',
          animationDelay: -(i % 9) + 's', animationDuration: (6 + i % 5) + 's' }} />
      )}
    </div>
  );
});
