import { CircleHelp, Clock, Play, Settings, Trophy, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { SoundToggle } from './SoundToggle';
import { Dialog } from './Dialog';

interface LandingScreenProps {
  bestScore: number;
  muted: boolean;
  demoMode: boolean;
  onStart: () => void;
  onOpenHowToPlay: () => void;
  onToggleMute: () => void;
  settings: ReactNode;
  scenario?: ReactNode;
}

export function LandingScreen({
  bestScore,
  muted,
  demoMode,
  onStart,
  onOpenHowToPlay,
  onToggleMute,
  settings,
  scenario,
}: LandingScreenProps) {
  const [open, setOpen] = useState(false);
  return (
    <main className="home">
      <header className="bar">
        <div className="flex items-center gap-2">
          <span className="stat" aria-label={demoMode ? 'Demo mode 75 seconds' : 'One day 8 AM to midnight'}>
            <Clock size={18} className="text-time" />
            <span className="extended">{demoMode ? 'Demo · 75s' : '8 AM – 12 AM'}</span>
          </span>
        </div>
        <div className="menu">
          <SoundToggle muted={muted} onToggle={onToggleMute} compact />
          <button aria-label="Settings" onClick={() => setOpen(true)}><Settings /></button>
        </div>
      </header>
      <section className="hero">
        <div className="wordmark">
          <h1>Scroll <span>Trap</span></h1>
          <svg viewBox="0 0 50 55" aria-hidden="true"><path d="M5 26L9 6M20 31L36 13M28 46L45 42" stroke="#ffce68" strokeLinecap="round" strokeWidth="8"/></svg>
          <p>Escape the Feed</p>
        </div>
        <p className="pitch">You picked up your phone for five minutes.<br/>Can you save the rest of your day?</p>
        <div className="launch">
          {scenario}
          <button className="primary" onClick={onStart}><Play fill="currentColor" size={23}/>Start Your Day</button>
          <button className="help" onClick={onOpenHowToPlay}><CircleHelp size={18}/>How to Play</button>
        </div>
      </section>
      <footer>
        <span className="best"><Trophy size={17}/>Best score <b>{bestScore}</b></span>
      </footer>
      {open && <Dialog title="Settings" onClose={() => setOpen(false)}>
        <header><h2>Settings</h2><button aria-label="Close settings" onClick={() => setOpen(false)}><X/></button></header>
        {settings}
      </Dialog>}
    </main>
  );
}
