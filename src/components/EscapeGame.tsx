import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Battery,
  Brain,
  CheckCircle2,
  Clock,
  Eye,
  MailOpen,
  Moon,
  RotateCcw,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { ESCAPE_BALANCE } from '../config/escapeBalance';
import {
  computeEscapeResult,
  escapeChooseFinal,
  escapeDismissNotification,
  escapeExitReveal,
  escapeLeaveFeed,
  escapeOpenFeed,
  escapeReadNotification,
  escapeSwipeFeed,
  escapeTickFeed,
  formatEscapeClock,
  getAllEscapeScenarios,
  getEscapeScenario,
  solveEscapeChallenge,
  startEscapeRun,
  type EscapeScenarioId,
  type EscapeState,
  type SequenceChallenge,
} from '../game/escape';
import {
  buildCustomScenario,
  DISTRACTION_OPTIONS,
  THEME_OPTIONS,
  VIBE_OPTIONS,
  type CustomStoryPrefs,
  type DistractionStyle,
  type StoryTheme,
  type StoryVibe,
} from '../game/customScenario';
import { formatDuration } from '../game/selectors';
import { FeedScreen } from './FeedScreen';
import { RevealScreen } from './RevealScreen';
import { SoundToggle } from './SoundToggle';
import { TiltCard } from './TiltCard';
import { Coin } from './Progress';

interface EscapeGameProps {
  game: EscapeState;
  muted: boolean;
  onChange: (next: EscapeState) => void;
  onRunFinished: (game: EscapeState, score: number, coinsEarned: number) => void;
  onLogEvent: (label: string, mode?: 'focused' | 'feed' | 'away' | 'idle') => void;
  onToggleMute: () => void;
  onStartQuest: () => void;
  onBackHome: () => void;
  onPlayCue: (type: 'click' | 'feed_enter' | 'feed_swipe' | 'feed_reveal' | 'notif_dismiss' | 'task_complete') => void;
}

function SequenceWidget({
  challenge,
  onSolve,
}: {
  challenge: SequenceChallenge;
  onSolve: (correct: boolean) => void;
}) {
  const [phase, setPhase] = useState<'memorize' | 'rebuild'>('memorize');
  const [picked, setPicked] = useState<string[]>([]);

  // Reset cleanly whenever challenge ID changes
  useEffect(() => {
    setPhase('memorize');
    setPicked([]);
  }, [challenge.id]);

  // Stable deterministic shuffle so order isn't trivial
  const options = useMemo(
    () => [challenge.steps[2], challenge.distractor, challenge.steps[0], challenge.steps[1]],
    [challenge]
  );

  const handleToggle = (step: string) => {
    if (picked.includes(step)) {
      setPicked((prev) => prev.filter((s) => s !== step));
      return;
    }
    const next = [...picked, step];
    setPicked(next);
    if (next.length === challenge.steps.length) {
      const ok = next.every((val, idx) => val === challenge.steps[idx]);
      if (!ok) {
        setPicked([]);
        setPhase('memorize');
      }
      onSolve(ok);
    }
  };

  if (phase === 'memorize') {
    return (
      <div className="space-y-4">
        <ol className="space-y-2">
          {challenge.steps.map((step, i) => (
            <li
              key={step}
              className="flex items-center gap-3 rounded-2xl border border-sky-400/35 bg-sky-500/10 px-4 py-3 text-sm font-bold text-sky-50"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-400 font-mono text-xs font-black text-slate-950">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="text-xs text-slate-300">
          Take your time—no speed timer! When ready, rebuild the 3 steps in order.
        </p>
        <button
          type="button"
          onClick={() => setPhase('rebuild')}
          className="btn-3d-primary w-full text-sm"
        >
          <span>I’m ready — rebuild sequence</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-300">
        <span>Selected: {picked.length} / {challenge.steps.length}</span>
        <button
          type="button"
          onClick={() => {
            setPicked([]);
            setPhase('memorize');
          }}
          className="font-bold text-sky-300 underline hover:text-sky-200"
        >
          Peek again
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {options.map((step) => {
          const order = picked.indexOf(step);
          const selected = order >= 0;
          return (
            <button
              key={step}
              type="button"
              aria-pressed={selected}
              onClick={() => handleToggle(step)}
              className={`flex min-h-[50px] items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-sm font-bold transition ${
                selected
                  ? 'border-emerald-300 bg-emerald-500/25 text-white'
                  : 'border-slate-600/80 bg-slate-900/75 text-slate-100 hover:border-sky-300'
              }`}
            >
              <span>{step}</span>
              {selected && (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400 font-mono text-xs font-black text-slate-950">
                  {order + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function EscapeGame({
  game,
  muted,
  onChange,
  onRunFinished,
  onLogEvent,
  onToggleMute,
  onStartQuest,
  onBackHome,
  onPlayCue,
}: EscapeGameProps) {
  const scenario = getEscapeScenario(game.scenarioId, game.customScenario);
  const currentRound = game.rounds[game.roundIndex];
  const gameRef = useRef(game);
  gameRef.current = game;
  const rewardedRef = useRef<string | null>(null);
  const allScenarios = useMemo(() => getAllEscapeScenarios(), []);

  const [showBuilder, setShowBuilder] = useState(false);
  const [customPrefs, setCustomPrefs] = useState<CustomStoryPrefs>({
    goal: '',
    theme: 'study',
    distraction: 'videos',
    vibe: 'realistic',
    deadlineHour: 20,
  });
  const [customError, setCustomError] = useState<string | null>(null);

  // Always open each new screen phase from the top on mobile
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [game.phase, showBuilder]);

  // Passive 4x simulated drift while inside the Feed
  useEffect(() => {
    if (game.phase !== 'feed') return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      const next = escapeTickFeed(gameRef.current, dt);
      gameRef.current = next;
      onChange(next);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.phase]);

  // Escape key exits Feed clearly (no dark patterns)
  useEffect(() => {
    if (game.phase !== 'feed') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onPlayCue('feed_reveal');
        onChange(escapeLeaveFeed(gameRef.current));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.phase]);

  // Settle coins once when reaching Results
  useEffect(() => {
    if (game.phase === 'results' && rewardedRef.current !== game.runId) {
      rewardedRef.current = game.runId;
      const res = computeEscapeResult(game);
      onRunFinished(game, res.score, res.coinsEarned);
    }
  }, [game, onRunFinished]);

  if (game.phase === 'feed') {
    return (
      <FeedScreen
        cardIndex={game.feedCardIndex}
        cardsSwiped={game.feedSwipesThisVisit}
        putItDownHoldSec={0}
        isHoldingPutItDown={false}
        energyBoostGiven={0}
        focusBoostGiven={0}
        simulatedSwipeCostMin={ESCAPE_BALANCE.FEED_SWIPE_COST_MIN}
        onSwipe={(dir) => {
          onPlayCue('feed_swipe');
          onChange(escapeSwipeFeed(gameRef.current, dir));
        }}
        onHoldPutItDownChange={() => undefined}
        onLeaveNow={() => {
          onPlayCue('feed_reveal');
          onLogEvent('Left the Feed', 'focused');
          onChange(escapeLeaveFeed(gameRef.current));
        }}
        onPause={() => {
          onPlayCue('feed_reveal');
          onChange(escapeLeaveFeed(gameRef.current));
        }}
      />
    );
  }

  if (game.phase === 'reveal' && game.reveal) {
    return (
      <RevealScreen
        reveal={game.reveal}
        endedByMidnight={false}
        onContinue={() => {
          onPlayCue('click');
          onChange(escapeExitReveal(game));
        }}
      />
    );
  }

  if (game.phase === 'pick') {
    const startCustom = (e: React.FormEvent) => {
      e.preventDefault();
      if (!customPrefs.goal.trim()) {
        setCustomError('Enter a short goal so we can tailor your challenges.');
        return;
      }
      setCustomError(null);
      const custom = buildCustomScenario(customPrefs);
      onPlayCue('click');
      rewardedRef.current = null;
      const seed = game.demoMode ? ESCAPE_BALANCE.DEMO_SEED : Math.floor(Date.now() % 1_000_000);
      onLogEvent(`Started custom story: ${custom.goal}`, 'focused');
      onChange(startEscapeRun('custom', seed, game.demoMode, custom));
    };

    return (
      <main className="flex min-h-[100dvh] w-full flex-col px-4 pt-4 pb-12 [padding-bottom:max(3rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto w-full max-w-2xl space-y-4 sm:my-auto">
          <header className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="pill-3d inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Home</span>
            </button>
            <div className="flex items-center gap-2">
              {game.demoMode && (
                <span className="rounded-full border border-amber-300/60 bg-amber-500/20 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-time">
                  Demo Mode
                </span>
              )}
              <SoundToggle muted={muted} onToggle={onToggleMute} compact />
            </div>
          </header>

          <TiltCard intensity={3}>
            <section className="panel-3d rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-widest text-time">
                    Escape the Day · {allScenarios.length} scenarios + custom
                  </p>
                  <h1 className="mt-1 font-display text-3xl text-slate-50">
                    {showBuilder ? 'Create your own story' : 'Choose your story'}
                  </h1>
                  <p className="mt-1 text-sm text-slate-300">
                    {showBuilder
                      ? 'Pick your goal and distraction weakness to generate a tailored 3-round run locally (rule-based, not an AI model).'
                      : 'Pick from 8 real-life scenarios or build one tailored to your own goal.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCustomError(null);
                    setShowBuilder((v) => !v);
                  }}
                  className="btn-3d-secondary shrink-0 border-sky-400/60 text-xs text-sky-100"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-time" />
                  <span>{showBuilder ? 'Browse 8 stories' : 'Custom Story Builder'}</span>
                </button>
              </div>

              {showBuilder ? (
                <form onSubmit={startCustom} className="space-y-4">
                  <div>
                    <label htmlFor="custom-goal" className="block text-sm font-bold text-slate-100">
                      What goal are you trying to finish?
                    </label>
                    <input
                      id="custom-goal"
                      type="text"
                      maxLength={56}
                      value={customPrefs.goal}
                      onChange={(e) => setCustomPrefs((p) => ({ ...p, goal: e.target.value }))}
                      placeholder="e.g. Practice guitar 30 min, Finish biology slides, Send invoice"
                      className="mt-1 w-full rounded-xl border border-slate-600/80 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-300 focus:outline-none"
                    />
                    {customError && (
                      <p role="alert" className="mt-1 text-xs font-semibold text-coral">
                        {customError}
                      </p>
                    )}
                  </div>

                  <div>
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Life area
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {THEME_OPTIONS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          aria-pressed={customPrefs.theme === t.id}
                          onClick={() => setCustomPrefs((p) => ({ ...p, theme: t.id as StoryTheme }))}
                          className={`min-h-[40px] rounded-xl border px-3 text-xs font-bold transition ${
                            customPrefs.theme === t.id
                              ? 'border-emerald-300 bg-emerald-500/25 text-white'
                              : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Biggest distraction pull
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {DISTRACTION_OPTIONS.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          aria-pressed={customPrefs.distraction === d.id}
                          onClick={() =>
                            setCustomPrefs((p) => ({ ...p, distraction: d.id as DistractionStyle }))
                          }
                          className={`min-h-[40px] rounded-xl border px-3 text-xs font-bold transition ${
                            customPrefs.distraction === d.id
                              ? 'border-rose-300 bg-rose-500/25 text-white'
                              : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <span className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                        Pace
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {VIBE_OPTIONS.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            aria-pressed={customPrefs.vibe === v.id}
                            onClick={() => setCustomPrefs((p) => ({ ...p, vibe: v.id as StoryVibe }))}
                            className={`min-h-[40px] rounded-xl border px-3 text-xs font-bold transition ${
                              customPrefs.vibe === v.id
                                ? 'border-sky-300 bg-sky-500/25 text-white'
                                : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            {v.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                        Deadline
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {([13, 17, 20, 23] as const).map((hr) => (
                          <button
                            key={hr}
                            type="button"
                            aria-pressed={customPrefs.deadlineHour === hr}
                            onClick={() => setCustomPrefs((p) => ({ ...p, deadlineHour: hr }))}
                            className={`min-h-[40px] rounded-xl border px-3 font-mono text-xs font-bold transition ${
                              customPrefs.deadlineHour === hr
                                ? 'border-amber-300 bg-amber-500/25 text-white'
                                : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            {hr > 12 ? `${hr - 12} PM` : `${hr} PM`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button type="submit" className="btn-3d-primary w-full text-base">
                    <span>Generate &amp; Play Story</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {allScenarios.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onPlayCue('click');
                        rewardedRef.current = null;
                        const seed = game.demoMode
                          ? ESCAPE_BALANCE.DEMO_SEED
                          : Math.floor(Date.now() % 1_000_000);
                        onLogEvent(`Started Escape the Day: ${item.title}`, 'focused');
                        onChange(startEscapeRun(item.id as EscapeScenarioId, seed, game.demoMode));
                      }}
                      className="flex min-h-[82px] w-full items-center justify-between gap-2.5 rounded-2xl border border-slate-600/60 bg-slate-950/60 p-3.5 text-left transition hover:border-emerald-300 hover:bg-[#133a4e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-white">{item.title}</p>
                        <p className="mt-0.5 text-xs text-slate-300 line-clamp-2">{item.goal}</p>
                        <p className="mt-1 font-mono text-[10px] text-time">
                          Due {item.deadlineLabel}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-done" />
                    </button>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-slate-400">
                {game.demoMode
                  ? 'Demo Mode uses a fixed seed for repeatable walkthroughs. No permanent coins or streaks are awarded.'
                  : 'All stories are deterministic local simulations—no external AI API or personal data leaves your browser.'}
              </p>
            </section>
          </TiltCard>
        </div>
      </main>
    );
  }

  if (game.phase === 'results') {
    const res = computeEscapeResult(game);
    const badgeColor =
      res.outcome === 'achieved'
        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
        : res.outcome === 'partial'
          ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
          : 'border-rose-400/50 bg-rose-500/15 text-rose-200';

    return (
      <main className="flex min-h-[100dvh] w-full flex-col px-4 pt-5 pb-12 [padding-bottom:max(3rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto w-full max-w-lg space-y-4 sm:my-auto">
          <TiltCard intensity={3}>
            <section className="panel-3d rounded-3xl p-5 space-y-4">
              <div className="text-center space-y-1.5">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${badgeColor}`}>
                  <Award className="h-3.5 w-3.5" />
                  {res.outcomeLabel}
                </span>
                <h1 className="font-display text-4xl text-slate-50 tabular-nums">
                  {res.score} <span className="text-lg font-sans font-bold text-slate-300">pts</span>
                </h1>
                {game.demoMode && (
                  <p className="text-xs font-bold text-time">Demo Mode · No permanent coins awarded</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                <div className="rounded-2xl bg-slate-950/55 p-2.5">
                  <p className="text-[10px] uppercase text-slate-400">Challenges</p>
                  <p className="font-mono text-lg font-bold text-done">{game.challengesSolved}/{game.rounds.length}</p>
                </div>
                <div className="rounded-2xl bg-slate-950/55 p-2.5">
                  <p className="text-[10px] uppercase text-slate-400">Sim Feed</p>
                  <p className="font-mono text-lg font-bold text-coral">{formatDuration(game.totalFeedMin)}</p>
                </div>
                <div className="rounded-2xl bg-slate-950/55 p-2.5">
                  <p className="text-[10px] uppercase text-slate-400">Important</p>
                  <p className="font-mono text-lg font-bold text-sky-300">
                    {game.importantHandled}✓ / {game.importantMissed}✗
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-950/55 p-2.5">
                  <p className="text-[10px] uppercase text-slate-400">Coins</p>
                  <p className="inline-flex items-center gap-1 font-mono text-lg font-bold text-time">
                    <Coin /> +{res.coinsEarned}
                  </p>
                </div>
              </div>

              {/* Transparent score breakdown */}
              <div className="rounded-2xl border border-slate-700/60 bg-slate-950/45 p-3 text-xs space-y-1 text-slate-200">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 pb-0.5">
                  Score rules breakdown
                </p>
                <div className="flex justify-between"><span>Challenges solved (+{ESCAPE_BALANCE.SCORE_CHALLENGE_SOLVED})</span><span className="font-mono text-done">+{res.breakdown.challenges}</span></div>
                <div className="flex justify-between"><span>First-try bonus (+{ESCAPE_BALANCE.SCORE_FIRST_TRY_BONUS})</span><span className="font-mono text-done">+{res.breakdown.firstTry}</span></div>
                <div className="flex justify-between"><span>Goal status</span><span className="font-mono text-done">+{res.breakdown.goal}</span></div>
                {res.breakdown.importantHandled > 0 && <div className="flex justify-between"><span>Important read (+{ESCAPE_BALANCE.SCORE_IMPORTANT_HANDLED})</span><span className="font-mono text-sky-300">+{res.breakdown.importantHandled}</span></div>}
                {res.breakdown.restfulBonus > 0 && <div className="flex justify-between"><span>Restful finish (+{ESCAPE_BALANCE.SCORE_RESTFUL_FINISH})</span><span className="font-mono text-sky-300">+{res.breakdown.restfulBonus}</span></div>}
                {res.breakdown.importantMissedPenalty > 0 && <div className="flex justify-between"><span>Important missed (−{ESCAPE_BALANCE.SCORE_IMPORTANT_MISSED})</span><span className="font-mono text-coral">−{res.breakdown.importantMissedPenalty}</span></div>}
                {res.breakdown.feedPenalty > 0 && <div className="flex justify-between"><span>Simulated Feed (−{ESCAPE_BALANCE.SCORE_FEED_MIN_PENALTY}/m)</span><span className="font-mono text-coral">−{res.breakdown.feedPenalty}</span></div>}
              </div>

              <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-3 text-sm text-sky-50">
                {res.takeaway}
              </div>

              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-center space-y-2.5">
                <p className="text-sm font-bold text-emerald-100">
                  Want to take one small real-world step?
                </p>
                <button type="button" onClick={onStartQuest} className="btn-3d-primary w-full text-sm sm:text-base">
                  <Target className="h-4 w-4" />
                  <span>Try a Real Focus Quest</span>
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    rewardedRef.current = null;
                    onChange({ ...game, phase: 'pick' });
                  }}
                  className="btn-3d-secondary flex-1 text-sm"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="btn-3d-secondary flex-1 text-sm"
                >
                  <span>Home</span>
                </button>
              </div>

              <p className="text-center text-[11px] text-slate-400">
                All clocks, scores, and time losses above are simulated game events. Real Focus Quests are self-reported.
              </p>
            </section>
          </TiltCard>
        </div>
      </main>
    );
  }

  // Active gameplay HUD (minimal, crisp, game-first)
  const remainingMin = Math.round(game.deadlineMin - game.gameMinutes);

  return (
    <main className="flex min-h-[100dvh] w-full flex-col px-3 pt-3 pb-12 [padding-bottom:max(3rem,env(safe-area-inset-bottom))] sm:px-4">
      <header className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Leave run"
            className="pill-3d inline-flex h-[40px] w-[40px] items-center justify-center rounded-xl text-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="pill-3d inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 font-mono text-xs font-bold text-time">
            <Clock className="h-3.5 w-3.5" />
            <span>{formatEscapeClock(game.gameMinutes)}</span>
            <span className="text-[10px] text-slate-400">SIM</span>
          </div>
          {game.demoMode && (
            <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-time">
              DEMO
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="pill-3d inline-flex items-center gap-1 rounded-xl px-2 py-1 text-sky-300" aria-label={`Focus ${game.focus}`}>
            <Brain className="h-3.5 w-3.5" />
            {game.focus}
          </span>
          <span className="pill-3d inline-flex items-center gap-1 rounded-xl px-2 py-1 text-emerald-300" aria-label={`Energy ${game.energy}`}>
            <Battery className="h-3.5 w-3.5" />
            {game.energy}
          </span>
          <SoundToggle muted={muted} onToggle={onToggleMute} compact />
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-xl flex-col gap-3 py-2 sm:my-auto">
        {/* Compact Goal & Progress */}
        <section className="panel-3d rounded-2xl p-3.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-300">
            <span className="truncate">{scenario.title}</span>
            <span className="shrink-0 font-mono text-time">
              Due {game.deadlineLabel} ({remainingMin >= 0 ? `${formatDuration(remainingMin)} left` : 'Overtime'})
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-950/80 ring-1 ring-white/10">
            <div
              className="h-full bg-emerald-400 transition-[width] duration-300"
              style={{ width: `${game.progress}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[11px] font-mono text-slate-300">
            <span>{game.progress}% goal progress</span>
            <span>Round {Math.min(game.roundIndex + 1, game.rounds.length)}/{game.rounds.length}</span>
          </div>
        </section>

        {game.lastNotice && (
          <p aria-live="polite" className="rounded-xl border border-sky-400/30 bg-sky-950/75 px-3 py-2 text-xs text-sky-100">
            {game.lastNotice}
          </p>
        )}

        {/* Phase: Mini-Challenge */}
        {game.phase === 'challenge' && currentRound && (
          <TiltCard intensity={3}>
            <section className="panel-3d rounded-3xl p-5 space-y-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-done">
                  <Zap className="h-3 w-3" />
                  {currentRound.challenge.title}
                </span>
                <h2 className="mt-2 text-lg font-extrabold text-white sm:text-xl">
                  {currentRound.challenge.prompt}
                </h2>
                {currentRound.challenge.kind === 'priority_sort' && (
                  <p className="mt-1 text-xs text-slate-300">{currentRound.challenge.context}</p>
                )}
              </div>

              {game.challengeFeedback && !game.challengeFeedback.ok && (
                <p role="alert" className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-100">
                  {game.challengeFeedback.text}
                </p>
              )}

              {currentRound.challenge.kind === 'focus_sequence' ? (
                <SequenceWidget
                  challenge={currentRound.challenge}
                  onSolve={(ok) => {
                    onPlayCue(ok ? 'task_complete' : 'click');
                    onChange(solveEscapeChallenge(game, ok));
                  }}
                />
              ) : currentRound.challenge.kind === 'priority_sort' ? (
                <div className="space-y-2">
                  {currentRound.challenge.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        const ok =
                          currentRound.challenge.kind === 'priority_sort' &&
                          opt.id === currentRound.challenge.correctId;
                        onPlayCue(ok ? 'task_complete' : 'click');
                        onChange(solveEscapeChallenge(game, ok));
                      }}
                      className="flex min-h-[54px] w-full flex-col justify-center rounded-2xl border border-slate-600/70 bg-slate-950/60 px-4 py-2.5 text-left transition hover:border-emerald-300 hover:bg-[#133a4e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300"
                    >
                      <span className="text-sm font-bold text-slate-50">{opt.label}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {currentRound.challenge.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        const ok =
                          currentRound.challenge.kind === 'distraction_detective' &&
                          opt.id === currentRound.challenge.correctId;
                        onPlayCue(ok ? 'task_complete' : 'click');
                        onChange(solveEscapeChallenge(game, ok));
                      }}
                      className="flex min-h-[54px] w-full flex-col justify-center rounded-2xl border border-slate-600/70 bg-slate-950/60 px-4 py-2.5 text-left transition hover:border-emerald-300 hover:bg-[#133a4e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300"
                    >
                      <span className="text-[11px] font-extrabold text-sky-300">{opt.sender}</span>
                      <span className="text-sm font-bold text-slate-50">{opt.preview}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </TiltCard>
        )}

        {/* Phase: Notification Decision */}
        {game.phase === 'notification' && currentRound && (
          <TiltCard intensity={4}>
            <section className="panel-3d rounded-3xl border-2 border-slate-400/50 p-5 space-y-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-slate-300">
                    {currentRound.notification.sender}
                  </span>
                  {currentRound.notification.clueLabel && (
                    <span className="rounded-md bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                      {currentRound.notification.clueLabel}
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-extrabold text-white">
                  {currentRound.notification.title}
                </h2>
                <p className="text-sm text-slate-200">{currentRound.notification.body}</p>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onPlayCue('click');
                    onChange(escapeReadNotification(game));
                  }}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-sky-400 px-4 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-sky-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-200"
                >
                  <MailOpen className="h-4 w-4 shrink-0" />
                  <span>Read Message (−{ESCAPE_BALANCE.READ_MESSAGE_COST_MIN}m sim)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onPlayCue('notif_dismiss');
                    onChange(escapeDismissNotification(game));
                  }}
                  className="btn-3d-secondary w-full border-emerald-400/60 text-sm text-emerald-100"
                >
                  <X className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>Dismiss (save time)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onPlayCue('feed_enter');
                    onLogEvent('Opened Feed from Escape the Day', 'feed');
                    onChange(escapeOpenFeed(game));
                  }}
                  className="btn-3d-secondary w-full border-rose-400/60 text-sm text-rose-100"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
                  <span>Open Feed (risks simulated time)</span>
                </button>
              </div>
            </section>
          </TiltCard>
        )}

        {/* Phase: Final Strategic Choice */}
        {game.phase === 'final' && (
          <TiltCard intensity={4}>
            <section className="panel-3d rounded-3xl p-5 space-y-4">
              <div className="text-center space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-time">
                  Final choice
                </span>
                <h2 className="font-display text-2xl text-white sm:text-3xl">
                  The deadline is right ahead
                </h2>
                <p className="text-xs text-slate-300">
                  Progress: {game.progress}% · Energy: {game.energy} · Time left: {remainingMin >= 0 ? formatDuration(remainingMin) : 'Overtime'}
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onPlayCue('task_complete');
                    onChange(escapeChooseFinal(game, 'ship_and_rest'));
                  }}
                  className="btn-3d-primary w-full flex-wrap justify-between gap-2 px-4 py-3 text-left text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Moon className="h-4 w-4 shrink-0" />
                    <span>Ship focused draft &amp; rest</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs">+100 rest</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onPlayCue('click');
                    onChange(escapeChooseFinal(game, 'final_sprint'));
                  }}
                  className="btn-3d-secondary w-full flex-wrap justify-between gap-2 border-sky-400/60 px-4 py-3 text-left text-sm text-sky-50"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-300" />
                    <span>Push through one final sprint</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-sky-200">+18% / −20 ⚡</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onPlayCue('feed_enter');
                    onChange(escapeChooseFinal(game, 'quick_scroll'));
                  }}
                  className="btn-3d-secondary w-full flex-wrap justify-between gap-2 border-rose-400/60 px-4 py-3 text-left text-sm text-rose-50"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Eye className="h-4 w-4 shrink-0 text-rose-300" />
                    <span>Quick scroll break first</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-rose-200">Opens Feed</span>
                </button>
              </div>
            </section>
          </TiltCard>
        )}
      </div>
    </main>
  );
}
