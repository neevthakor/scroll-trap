import { CircleHelp, Play, Settings, ShoppingBag, Target, Trophy, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { LiveActivityState } from '../game/tracker';
import { Dialog } from './Dialog';
import { LiveActivityBar } from './LiveActivityBar';
import { Coin } from './Progress';
import { SoundToggle } from './SoundToggle';

interface LandingScreenProps {
  coins: number;
  questStreak: number;
  bestGameScore: number;
  demoMode: boolean;
  muted: boolean;
  hasActiveQuest: boolean;
  activity: LiveActivityState;
  onPlayEscape: () => void;
  onStartQuest: () => void;
  onToggleDemo: () => void;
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
  bestGameScore,
  demoMode,
  muted,
  hasActiveQuest,
  activity,
  onPlayEscape,
  onStartQuest,
  onToggleDemo,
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
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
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

        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Secondary actions">
          <button
            type="button"
            aria-label="Progress and achievements"
            onClick={onOpenProgress}
            className="pill-3d inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl px-2.5 text-xs font-bold text-slate-100"
          >
            <Trophy className="h-[17px] w-[17px] text-time shrink-0" />
            <span className="hidden sm:inline">Progress</span>
          </button>
          <button
            type="button"
            aria-label="Cosmetic shop"
            onClick={onOpenShop}
            className="pill-3d inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl px-2.5 text-xs font-bold text-slate-100"
          >
            <ShoppingBag className="h-[17px] w-[17px] text-emerald-300 shrink-0" />
            <span className="hidden sm:inline">Shop</span>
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

      <section className="mx-auto my-auto flex w-full max-w-6xl flex-col items-center py-8 text-center lg:items-start lg:text-left">
        <div className="wordmark">
          <h1>
            Scroll <span>Trap</span>
          </h1>
          <svg viewBox="0 0 50 55" aria-hidden="true">
            <path d="M5 26L9 6M20 31L36 13M28 46L45 42" stroke="#ffce68" strokeLinecap="round" strokeWidth="8" />
          </svg>
          <p>Escape the Feed</p>
        </div>

        <p className="mt-2 max-w-md text-base leading-relaxed text-slate-100 sm:text-lg">
          Can you finish your goal before the feed steals your day?
        </p>

        <div className="mt-6 flex w-full max-w-sm flex-col gap-3">
          <button type="button" className="btn-3d-primary w-full text-base sm:text-lg" onClick={onPlayEscape}>
            <Play fill="currentColor" size={20} />
            <span>Play Escape the Day</span>
          </button>

          <button type="button" className="btn-3d-secondary w-full text-sm sm:text-base" onClick={onStartQuest}>
            <Target size={18} className="text-done" />
            <span>{hasActiveQuest ? 'Resume Focus Quest' : 'Start a Focus Quest'}</span>
          </button>

          <button
            type="button"
            aria-pressed={demoMode}
            onClick={onToggleDemo}
            className={`mx-auto inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition ${
              demoMode
                ? 'border-amber-300 bg-amber-500/20 text-time'
                : 'border-slate-600/70 bg-slate-900/55 text-slate-300 hover:border-slate-400'
            }`}
          >
            <span>{demoMode ? 'Demo Mode ON (fixed seed, no rewards)' : 'Enable Demo Mode (?demo=1)'}</span>
          </button>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 pb-1 text-xs text-slate-300">
        <span>
          {bestGameScore > 0 ? `Best run: ${bestGameScore} pts` : '60–90s playable game'}
          {questStreak > 0 ? ` · Quest streak: ${questStreak}d` : ''}
        </span>
        <span className="text-slate-400">Simulated game · Optional self-reported real quests</span>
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
