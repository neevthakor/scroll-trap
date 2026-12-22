import { CircleHelp, Play, Settings, ShoppingBag, Target, Trophy, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { SoundToggle } from './SoundToggle';
import { Dialog } from './Dialog';
import { Coin } from './Progress';

interface LandingScreenProps {
  coins: number;
  questStreak: number;
  muted: boolean;
  hasActiveQuest: boolean;
  onPlayStory: () => void;
  onStartQuest: () => void;
  onOpenProgress: () => void;
  onOpenShop: () => void;
  onOpenHowToPlay: () => void;
  onToggleMute: () => void;
  settings: ReactNode;
}

export function LandingScreen({
  coins,
  questStreak,
  muted,
  hasActiveQuest,
  onPlayStory,
  onStartQuest,
  onOpenProgress,
  onOpenShop,
  onOpenHowToPlay,
  onToggleMute,
  settings,
}: LandingScreenProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <main className="home">
      <header className="bar">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="stat"
            onClick={onOpenProgress}
            aria-label={`Progress: ${coins} Focus Coins, ${questStreak} day Focus Quest streak`}
          >
            <Coin />
            <span>{coins}</span>
          </button>
        </div>

        <nav className="menu" aria-label="Secondary actions">
          <button type="button" aria-label="Progress and achievements" onClick={onOpenProgress}>
            <Trophy />
          </button>
          <button type="button" aria-label="Cosmetic shop" onClick={onOpenShop}>
            <ShoppingBag />
          </button>
          <button type="button" aria-label="How to Play" onClick={onOpenHowToPlay}>
            <CircleHelp />
          </button>
          <SoundToggle muted={muted} onToggle={onToggleMute} compact />
          <button type="button" aria-label="Settings" onClick={() => setSettingsOpen(true)}>
            <Settings />
          </button>
        </nav>
      </header>

      <section className="hero">
        <div className="wordmark">
          <h1>
            Scroll <span>Trap</span>
          </h1>
          <svg viewBox="0 0 50 55" aria-hidden="true">
            <path d="M5 26L9 6M20 31L36 13M28 46L45 42" stroke="#ffce68" strokeLinecap="round" strokeWidth="8" />
          </svg>
          <p>Escape the Feed</p>
        </div>

        <p className="pitch">
          Play a short distraction challenge, then complete a real focus quest.
        </p>

        <div className="launch">
          <button type="button" className="primary" onClick={onPlayStory}>
            <Play fill="currentColor" size={22} />
            <span>Play the Story</span>
          </button>

          <button
            type="button"
            onClick={onStartQuest}
            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-400/50 bg-[#0d2239e8] px-4 text-base font-extrabold text-slate-50 shadow-md transition hover:border-emerald-300 hover:bg-[#173957] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
          >
            <Target size={19} className="text-done" />
            <span>{hasActiveQuest ? 'Resume Focus Quest' : 'Start a Focus Quest'}</span>
          </button>
        </div>
      </section>

      <footer>
        <span className="best text-xs text-slate-300">
          {questStreak > 0
            ? `Focus Quest streak: ${questStreak} ${questStreak === 1 ? 'day' : 'days'}`
            : 'Simulated story · Self-reported real quests'}
        </span>
      </footer>

      {settingsOpen && (
        <Dialog title="Settings" onClose={() => setSettingsOpen(false)}>
          <header>
            <h2>Settings</h2>
            <button type="button" aria-label="Close settings" onClick={() => setSettingsOpen(false)}>
              <X />
            </button>
          </header>
          {settings}
        </Dialog>
      )}
    </main>
  );
}
