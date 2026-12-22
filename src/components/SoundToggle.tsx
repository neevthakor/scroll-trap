import { Volume2, VolumeX } from 'lucide-react';

interface SoundToggleProps {
  muted: boolean;
  onToggle: () => void;
  compact?: boolean;
}

export function SoundToggle({ muted, onToggle, compact = false }: SoundToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={muted ? 'Unmute sound' : 'Mute sound'}
      aria-pressed={muted}
      className={`pill-3d inline-flex items-center justify-center gap-1.5 rounded-2xl text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
        compact ? 'h-[42px] w-[42px] shrink-0' : 'min-h-[44px] px-3.5 text-sm font-bold'
      }`}
    >
      {muted ? <VolumeX className="h-[18px] w-[18px] text-slate-400" /> : <Volume2 className="h-[18px] w-[18px] text-sky-300" />}
      {!compact && <span>{muted ? 'Sound off' : 'Sound on'}</span>}
    </button>
  );
}
