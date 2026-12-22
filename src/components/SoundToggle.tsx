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
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-900/70 text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
        compact ? 'min-h-[40px] min-w-[40px] px-2' : 'min-h-[44px] px-3 text-sm font-medium'
      }`}
    >
      {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-sky-400" />}
      {!compact && <span>{muted ? 'Sound off' : 'Sound on'}</span>}
    </button>
  );
}
