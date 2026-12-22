import { CircleHelp, Play, Settings, ShoppingBag, Target, Trophy, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { LiveActivityState } from '../game/tracker';
import { Dialog } from './Dialog';
import { LiveActivityBar } from './LiveActivityBar';
import { Coin } from './Progress';
import { SoundToggle } from './SoundToggle';
import { TiltCard } from './TiltCard';

interface LandingScreenProps {
  coins: number;
  questStreak: number;
  muted: boolean;
  hasActiveQuest: boolean;
  activity: LiveActivityState;
  onPlayStory: () => void;
  onStartQuest: () => void;
  onOpenProgress: () => void;
  onOpenActivity: () => void;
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
  activity,
  onPlayStory,
  onStartQuest,
  onOpenProgress,
  onOpenActivity,
  onOpenShop,
  onOpenHowToPlay,
  onToggleMute,
  settings,
}: LandingScreenProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <main className="flex min-h-[100dvh] w-full flex-col justify-between px-4 py-4 sm:px-6 lg:px-10">
      {/* Top Bar — compact, never overflows 360px */}
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="pill-3d inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl px-3 text-sm font-black text-slate-50"
            onClick={onOpenProgress}
            aria-label={`Progress: ${coins} Focus Coins`}
          >
            <Coin />
            <span className="tabular-nums">{coins}</span>
          </button>

          <LiveActivityBar activity={activity} compact onClickDetails={onOpenActivity} />
        </div>

        <nav className="flex items-center gap-1.5" aria-label="Secondary actions">
          <button
            type="button"
            aria-label="Progress and achievements"
            onClick={onOpenProgress}
            className="pill-3d inline-flex h-[42px] w-[42px] items-center justify-center rounded-2xl text-slate-100"
          >
            <Trophy className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            aria-label="Cosmetic shop"
            onClick={onOpenShop}
            className="pill-3d inline-flex h-[42px] w-[42px] items-center justify-center rounded-2xl text-slate-100"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            aria-label="How to Play"
            onClick={onOpenHowToPlay}
            className="pill-3d inline-flex h-[42px] w-[42px] items-center justify-center rounded-2xl text-slate-100"
          >
            <CircleHelp className="h-[18px] w-[18px]" />
          </button>
          <SoundToggle muted={muted} onToggle={onToggleMute} compact />
          <button
            type="button"
            aria-label="Settings"
            onClick={() => setSettingsOpen(true)}
            className="pill-3d inline-flex h-[42px] w-[42px] items-center justify-center rounded-2xl text-slate-100"
          >
            <Settings className="h-[18px] w-[18px]" />
          </button>
        </nav>
      </header>

      {/* Main 3D Hero */}
      <section className="mx-auto my-auto grid w-full max-w-6xl items-center gap-8 py-6 lg:grid-cols-12">
        <div className="flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
          <div className="wordmark">
            <h1>
              Scroll <span>Trap</span>
            </h1>
            <svg viewBox="0 0 50 55" aria-hidden="true">
              <path d="M5 26L9 6M20 31L36 13M28 46L45 42" stroke="#ffce68" strokeLinecap="round" strokeWidth="8" />
            </svg>
            <p>Escape the Feed</p>
          </div>

          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-200 sm:text-base">
            Play a short distraction challenge, then complete a real focus quest.
          </p>

          <div className="mt-6 flex w-full max-w-sm flex-col gap-3">
            <button type="button" className="btn-3d-primary w-full text-base sm:text-lg" onClick={onPlayStory}>
              <Play fill="currentColor" size={20} />
              <span>Play the Story</span>
            </button>

            <button type="button" className="btn-3d-secondary w-full text-sm sm:text-base" onClick={onStartQuest}>
              <Target size={18} className="text-done" />
              <span>{hasActiveQuest ? 'Resume Focus Quest' : 'Start a Focus Quest'}</span>
            </button>
          </div>
        </div>

        {/* Right column: Floating 3D live activity panel on desktop, stacked cleanly on mobile */}
        <div className="mx-auto w-full max-w-md lg:col-span-6 lg:ml-auto lg:mr-0">
          <TiltCard intensity={6}>
            <LiveActivityBar activity={activity} />
          </TiltCard>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 pb-1 text-xs text-slate-300">
        <span>
          {questStreak > 0
            ? `Focus Quest streak: ${questStreak} ${questStreak === 1 ? 'day' : 'days'}`
            : 'Simulated story · Self-reported real quests'}
        </span>
        <span className="text-slate-400">Local browser tracking · No login</span>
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
