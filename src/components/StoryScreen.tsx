import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Clock,
  MailOpen,
  MessageCircle,
  PlayCircle,
  ShoppingBag,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import {
  formatStoryClock,
  getStoryScenario,
  getStorySummary,
  STORY_SCENARIOS,
  storyChooseDismiss,
  storyChooseRead,
  storyExitReveal,
  storyOpenFeed,
  storySwipeFeed,
  storyTickFeed,
  startStory,
  type StoryBeat,
  type StoryScenarioId,
  type StoryState,
} from '../game/story';
import { formatDuration } from '../game/selectors';
import { FeedScreen } from './FeedScreen';
import { RevealScreen } from './RevealScreen';
import { SoundToggle } from './SoundToggle';
import { Dialog } from './Dialog';
import { LiveActivityBar } from './LiveActivityBar';
import { TiltCard } from './TiltCard';
import type { LiveActivityState } from '../game/tracker';

interface StoryScreenProps {
  story: StoryState;
  activity: LiveActivityState;
  muted: boolean;
  onChangeStory: (next: StoryState) => void;
  onLogEvent: (label: string, mode?: 'focused' | 'feed' | 'away' | 'idle') => void;
  onToggleMute: () => void;
  onStartQuest: () => void;
  onBackHome: () => void;
  onPlayCue: (type: 'click' | 'feed_enter' | 'feed_swipe' | 'feed_reveal' | 'notif_dismiss') => void;
}

function BeatIcon({ category }: { category: StoryBeat['category'] }) {
  const cls = 'h-5 w-5 shrink-0';
  switch (category) {
    case 'video':
      return <PlayCircle className={`${cls} text-rose-300`} />;
    case 'chat':
      return <MessageCircle className={`${cls} text-sky-300`} />;
    case 'offer':
      return <ShoppingBag className={`${cls} text-amber-300`} />;
    case 'social':
      return <Sparkles className={`${cls} text-pink-300`} />;
    default:
      return <Bell className={`${cls} text-sky-300`} />;
  }
}

export function StoryScreen({
  story,
  activity,
  muted,
  onChangeStory,
  onLogEvent,
  onToggleMute,
  onStartQuest,
  onBackHome,
  onPlayCue,
}: StoryScreenProps) {
  const scenario = getStoryScenario(story.scenarioId);
  const beat = scenario.beats[story.beatIndex];
  const [feedPaused, setFeedPaused] = useState(false);

  const storyRef = useRef(story);
  storyRef.current = story;

  // Drive the 4x Feed timer strictly inside the Feed phase (freezes when paused)
  useEffect(() => {
    if (story.phase !== 'feed' || feedPaused) return;
    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      const next = storyTickFeed(storyRef.current, dt);
      storyRef.current = next;
      if (next.phase === 'reveal') {
        onPlayCue('feed_reveal');
        onChangeStory(next);
        return;
      }
      onChangeStory(next);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story.phase, feedPaused]);

  // Keyboard Space hold for "Put it down" and Escape to pause inside the Story Feed
  useEffect(() => {
    if (story.phase !== 'feed') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setFeedPaused((prev) => !prev);
        onChangeStory({ ...storyRef.current, isHoldingPutItDown: false });
      } else if (e.code === 'Space' && !feedPaused) {
        e.preventDefault();
        if (!e.repeat) {
          onChangeStory({ ...storyRef.current, isHoldingPutItDown: true });
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        onChangeStory({ ...storyRef.current, isHoldingPutItDown: false });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story.phase, feedPaused]);

  if (story.phase === 'feed') {
    return (
      <>
        <FeedScreen
          cardIndex={story.feedCardIndex}
          cardsSwiped={story.feedCardsSwiped}
          putItDownHoldSec={story.putItDownHoldSec}
          isHoldingPutItDown={story.isHoldingPutItDown}
          energyBoostGiven={0}
          focusBoostGiven={0}
          onSwipe={(dir) => {
            if (feedPaused) return;
            onPlayCue('feed_swipe');
            onChangeStory(storySwipeFeed(story, dir));
          }}
          onHoldPutItDownChange={(holding) => {
            if (feedPaused) return;
            onChangeStory({ ...story, isHoldingPutItDown: holding });
          }}
          onPause={() => {
            setFeedPaused(true);
            onChangeStory({ ...story, isHoldingPutItDown: false });
          }}
        />
        {feedPaused && (
          <Dialog title="Paused" onClose={() => setFeedPaused(false)}>
            <header>
              <h2>Paused</h2>
            </header>
            <p className="text-sm text-slate-300">
              Simulated time is paused while you catch your breath.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setFeedPaused(false)}
                className="primary w-full min-h-[46px] text-sm"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedPaused(false);
                  onBackHome();
                }}
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-900/60 text-sm font-semibold text-slate-300 hover:bg-slate-800"
              >
                Back to Home
              </button>
            </div>
          </Dialog>
        )}
      </>
    );
  }

  if (story.phase === 'reveal' && story.reveal) {
    return (
      <RevealScreen
        reveal={story.reveal}
        endedByMidnight={false}
        onContinue={() => {
          onPlayCue('click');
          onChangeStory(storyExitReveal(story));
        }}
      />
    );
  }

  if (story.phase === 'pick') {
    return (
      <main className="flex min-h-[100dvh] w-full flex-col px-4 py-4">
        <div className="mx-auto my-auto w-full max-w-lg space-y-4">
          <header className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="pill-3d inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Home</span>
            </button>
            <SoundToggle muted={muted} onToggle={onToggleMute} compact />
          </header>

          <TiltCard intensity={5}>
          <section className="panel-3d rounded-3xl p-5 space-y-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-time">
                Short simulated story · ~35s
              </p>
              <h1 className="mt-1 font-display text-3xl text-slate-50">Pick your afternoon</h1>
              <p className="mt-1 text-sm text-slate-300">
                Choose a scenario. Four realistic notifications will arrive—no button holding, just real choices.
              </p>
            </div>

            <div className="space-y-2.5">
              {STORY_SCENARIOS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onPlayCue('click');
                    onChangeStory(startStory(item.id as StoryScenarioId));
                  }}
                  className="flex min-h-[72px] w-full items-center justify-between gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/70 p-4 text-left transition hover:border-emerald-300 hover:bg-[#14374a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300"
                >
                  <div className="min-w-0">
                    <p className="text-base font-extrabold text-slate-50">{item.title}</p>
                    <p className="text-xs text-slate-300">{item.goal}</p>
                    <p className="mt-1 font-mono text-[11px] text-time">
                      Deadline: {item.deadlineLabel} · {item.description}
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-done" />
                </button>
              ))}
            </div>

            <p className="text-[11px] text-slate-400">
              This challenge is a simulation designed to illustrate distraction—it does not predict your real-world outcomes.
            </p>
          </section>
          </TiltCard>
        </div>
      </main>
    );
  }

  if (story.phase === 'done') {
    const summary = getStorySummary(story);
    return (
      <main className="flex min-h-[100dvh] w-full flex-col px-4 py-5">
        <div className="mx-auto my-auto w-full max-w-lg space-y-4">
          <TiltCard intensity={4}>
          <section className="panel-3d rounded-3xl p-5 space-y-4">
            <div className="space-y-1 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-time">
                Simulated story complete
              </span>
              <h1 className="pt-1 font-display text-2xl text-slate-50 sm:text-3xl">
                {summary.headline}
              </h1>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-slate-700/70 bg-slate-900/70 p-3 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Simulated feed time
                </p>
                <p
                  className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                    story.totalFeedLostMin > 0 ? 'text-coral' : 'text-done'
                  }`}
                >
                  {formatDuration(story.totalFeedLostMin)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-700/70 bg-slate-900/70 p-3 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Deadline outcome
                </p>
                <p
                  className={`mt-1 text-sm font-extrabold ${
                    summary.metDeadline ? 'text-done' : 'text-coral'
                  }`}
                >
                  {summary.metDeadline ? 'Met deadline' : 'Missed deadline'}
                </p>
                <p className="font-mono text-[11px] text-slate-400">
                  {formatStoryClock(story.gameMinutes)} / {summary.deadlineLabel}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-3 text-sm text-sky-50">
              {summary.takeaway}
            </div>

            <ul className="space-y-1.5 text-xs text-slate-300" aria-label="Story decision recap">
              {story.log.map((item, idx) => (
                <li
                  key={`${item.beatTitle}-${idx}`}
                  className="flex items-start justify-between gap-2 rounded-xl bg-slate-900/60 px-3 py-2"
                >
                  <span>
                    <strong className="text-slate-100">{item.beatTitle}:</strong> {item.note}
                  </span>
                  {item.lostFeedMin > 0 && (
                    <span className="shrink-0 font-mono text-coral">−{formatDuration(item.lostFeedMin)}</span>
                  )}
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={onStartQuest}
              className="primary w-full min-h-[54px] text-base"
            >
              <Target size={20} />
              <span>Start a Real Focus Quest</span>
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onChangeStory({ ...story, phase: 'pick' })}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/60 text-sm font-semibold text-slate-200 hover:bg-slate-800"
              >
                Try another story
              </button>
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/60 text-sm font-semibold text-slate-300 hover:bg-slate-800"
              >
                Back to Home
              </button>
            </div>

            <p className="text-center text-[11px] text-slate-400">
              All clocks, progress, and time losses above are simulated game events.
            </p>
          </section>
          </TiltCard>
          <LiveActivityBar activity={activity} />
        </div>
      </main>
    );
  }

  // Playing beat
  const totalBeats = scenario.beats.length;
  const remainingSimMin = Math.round(story.deadlineMin - story.gameMinutes);

  return (
    <main className="flex min-h-[100dvh] w-full flex-col px-4 py-4">
      <header className="relative z-20 mx-auto flex w-full max-w-lg shrink-0 items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Leave story"
            className="pill-3d inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl text-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="pill-3d inline-flex items-center gap-1.5 rounded-xl px-3 py-2" aria-label={`Simulated clock ${formatStoryClock(story.gameMinutes)}`}>
            <Clock className="h-4 w-4 text-time" />
            <span className="font-mono text-sm font-bold text-time tabular-nums">
              {formatStoryClock(story.gameMinutes)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="pill-3d rounded-xl px-2.5 py-2 font-mono text-[11px] font-bold text-slate-200">
            Due {story.deadlineLabel}
          </span>
          <SoundToggle muted={muted} onToggle={onToggleMute} compact />
        </div>
      </header>

      <div className="relative z-10 mx-auto my-auto flex w-full max-w-lg flex-col gap-3 py-2">
        {/* Goal & simulated progress */}
        <section className="panel-3d rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-300">
            <span>{scenario.title} · Simulated</span>
            <span className="font-mono text-time">
              {story.beatIndex + 1}/{totalBeats}
            </span>
          </div>
          <p className="mt-1 text-sm font-bold text-slate-100">{scenario.goal}</p>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-emerald-400 transition-[width] duration-300"
              style={{ width: `${story.taskProgress}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[11px] font-mono text-slate-300">
            <span>{story.taskProgress}% simulated progress</span>
            <span className={remainingSimMin < 0 ? 'text-coral' : 'text-time'}>
              {remainingSimMin >= 0
                ? `${formatDuration(remainingSimMin)} until deadline`
                : `${formatDuration(Math.abs(remainingSimMin))} past deadline`}
            </span>
          </div>
        </section>

        {story.lastFeedback && (
          <p
            aria-live="polite"
            className="rounded-xl border border-sky-400/25 bg-sky-950/60 px-3 py-2 text-xs text-sky-100"
          >
            {story.lastFeedback}
          </p>
        )}

        {/* Choice-driven notification card */}
        {beat && (
          <section
            aria-label="Incoming notification choice"
            className="panel-3d rounded-3xl border-2 border-slate-400/50 p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-600/70 bg-slate-900/90">
                <BeatIcon category={beat.category} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-300">{beat.sender}</span>
                  {beat.importantHint && (
                    <span className="rounded-md bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200">
                      {beat.importantHint}
                    </span>
                  )}
                </div>
                <h2 className="mt-0.5 text-lg font-extrabold text-white">{beat.title}</h2>
                <p className="mt-1 text-sm text-slate-200">{beat.body}</p>
              </div>
            </div>

          <div className="mt-4 flex flex-col gap-2">
              {beat.isImportant && beat.readEffect && (
                <button
                  type="button"
                  onClick={() => {
                    onPlayCue('click');
                    onLogEvent(`Read important: ${beat.title}`, 'focused');
                    onChangeStory(storyChooseRead(story));
                  }}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-sky-400 px-4 text-sm font-extrabold text-slate-950 transition hover:bg-sky-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-200"
                >
                  <MailOpen className="h-4 w-4" />
                  <span>{beat.readEffect.label}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onPlayCue('notif_dismiss');
                  onLogEvent(`Dismissed: ${beat.title}`, 'focused');
                  onChangeStory(storyChooseDismiss(story));
                }}
                className="btn-3d-secondary w-full border-emerald-400/50 text-sm text-emerald-100"
              >
                <X className="h-4 w-4" />
                <span>{beat.dismissEffect.label}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onPlayCue('feed_enter');
                  onLogEvent(`Opened Feed from: ${beat.title}`, 'feed');
                  onChangeStory(storyOpenFeed(story));
                }}
                className="btn-3d-secondary w-full border-rose-400/50 text-sm text-rose-100"
              >
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>{beat.feedCtaLabel}</span>
              </button>
            </div>
          </section>
        )}

        <TiltCard intensity={4}>
          <LiveActivityBar activity={activity} />
        </TiltCard>
      </div>
    </main>
  );
}
