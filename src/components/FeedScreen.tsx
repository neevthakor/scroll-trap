import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Coffee,
  Flame,
  Heart,
  HelpCircle,
  MessageCircle,
  Music,
  Pause,
  Sparkles,
  Trophy,
  Tv,
  Zap,
} from 'lucide-react';
import { BALANCE } from '../config/balance';
import { getFeedCard, type FeedCard } from '../data/feedCards';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface FeedScreenProps {
  cardIndex: number;
  cardsSwiped: number;
  putItDownHoldSec: number;
  isHoldingPutItDown: boolean;
  energyBoostGiven: number;
  focusBoostGiven: number;
  simulatedSwipeCostMin?: number;
  onSwipe: (direction: 'next' | 'prev') => void;
  onHoldPutItDownChange: (holding: boolean) => void;
  onLeaveNow?: () => void;
  onPause: () => void;
}

function CardIcon({ icon }: { icon: FeedCard['icon'] }) {
  const cls = 'h-7 w-7 text-white';
  switch (icon) {
    case 'flame':
      return <Flame className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
    case 'message':
      return <MessageCircle className={cls} />;
    case 'clock':
      return <Clock className={cls} />;
    case 'tv':
      return <Tv className={cls} />;
    case 'trophy':
      return <Trophy className={cls} />;
    case 'music':
      return <Music className={cls} />;
    case 'coffee':
      return <Coffee className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    default:
      return <HelpCircle className={cls} />;
  }
}

export function FeedScreen({
  cardIndex,
  cardsSwiped,
  putItDownHoldSec,
  isHoldingPutItDown,
  energyBoostGiven,
  focusBoostGiven,
  simulatedSwipeCostMin,
  onSwipe,
  onHoldPutItDownChange,
  onLeaveNow,
  onPause,
}: FeedScreenProps) {
  const reducedMotion = useReducedMotion();
  const card = getFeedCard(cardIndex);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [popKey, setPopKey] = useState(0);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const dragStartY = useRef<number | null>(null);
  const wheelLockRef = useRef(0);

  const holdPct = Math.min(100, (putItDownHoldSec / BALANCE.PUT_IT_DOWN_HOLD_SEC) * 100);
  const isLiked = Boolean(likedIds[`${cardIndex}-${card.id}`]);

  const triggerSwipe = (dir: 'next' | 'prev') => {
    setDirection(dir);
    setPopKey((k) => k + 1);
    setDragOffsetY(0);
    onSwipe(dir);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        triggerSwipe('next');
      } else if (e.key === 'ArrowUp' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        triggerSwipe('prev');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointerDownCard = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartY.current = e.clientY;
    setDragOffsetY(0);
  };

  const handlePointerMoveCard = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null || reducedMotion) return;
    const rawDy = e.clientY - dragStartY.current;
    setDragOffsetY(Math.max(-96, Math.min(96, rawDy * 0.55)));
  };

  const handlePointerUpCard = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null) return;
    const dy = dragStartY.current - e.clientY;
    dragStartY.current = null;
    setDragOffsetY(0);
    if (dy > 38) {
      triggerSwipe('next');
    } else if (dy < -38) {
      triggerSwipe('prev');
    }
  };

  const handlePointerCancelCard = () => {
    dragStartY.current = null;
    setDragOffsetY(0);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const now = Date.now();
    if (now - wheelLockRef.current < 260) return;
    if (Math.abs(e.deltaY) < 20) return;
    wheelLockRef.current = now;
    triggerSwipe(e.deltaY > 0 ? 'next' : 'prev');
  };

  const handleLike = () => {
    const key = `${cardIndex}-${card.id}`;
    setLikedIds((prev) => ({ ...prev, [key]: !prev[key] }));
    setPopKey((k) => k + 1);
  };

  return (
    <main
      onWheel={handleWheel} data-feed=""
      className={`relative flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-950 ${
        reducedMotion ? '' : 'anim-feed-expand'
      }`}
    >
      {/* NOTE: Intentionally NO clock, NO tasks, NO focus/energy HUD inside The Feed */}

      <div className="reactions" aria-hidden="true">
        <i><Heart fill="white"/></i><i><Zap fill="white"/></i><i><MessageCircle fill="white"/></i>
        <i><Music/></i><i><Flame fill="white"/></i><i><Sparkles/></i>
      </div>

      {/* Minimal top bar (clear exit cue in Escape mode) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between p-3">
        <div className="flex items-center gap-2">
          <div className="rounded-full bg-black/45 px-3 py-1 text-[11px] font-semibold tracking-wider text-white/90 backdrop-blur-md">
            {simulatedSwipeCostMin ? `FOR YOU · +${simulatedSwipeCostMin}m sim/swipe` : 'FOR YOU'}
          </div>
          {energyBoostGiven > 0 && cardsSwiped < 2 && (
            <div className="rounded-full bg-emerald-400/90 px-2.5 py-1 text-[10px] font-extrabold text-slate-950 shadow">
              +{energyBoostGiven} energy · +{focusBoostGiven} focus
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onPause}
          aria-label="Pause"
          className="pointer-events-auto inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/35 text-white/85 backdrop-blur-md transition hover:bg-black/55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          <Pause className="h-4 w-4" />
        </button>
      </div>

      {/* Main swipeable 3D stacked card */}
      <div
        onPointerDown={handlePointerDownCard}
        onPointerMove={handlePointerMoveCard}
        onPointerUp={handlePointerUpCard}
        onPointerCancel={handlePointerCancelCard}
        className="relative flex flex-1 touch-none select-none items-center justify-center overflow-hidden px-3 pt-14 pb-24 sm:px-6"
      >
        {/* 3D depth ghost cards behind active card */}
        <div aria-hidden="true" className="feed-ghost feed-ghost-2" />
        <div aria-hidden="true" className="feed-ghost feed-ghost-1" />

        {/* Subtle pop burst ring on swipe */}
        {!reducedMotion && popKey > 0 && (
          <div
            key={popKey}
            aria-hidden="true"
            className="pointer-events-none absolute h-40 w-40 rounded-full border-2 border-white/50 anim-pop-burst"
          />
        )}

        <article
          key={cardIndex}
          style={
            dragOffsetY !== 0 && !reducedMotion
              ? { transform: `translateY(${dragOffsetY}px) rotate(${dragOffsetY * 0.03}deg)` }
              : undefined
          }
          className={`relative flex h-full max-h-[540px] w-full max-w-sm flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br p-6 shadow-2xl ${card.gradient} ${
            reducedMotion || dragOffsetY !== 0
              ? ''
              : direction === 'next'
                ? 'anim-card-next'
                : 'anim-card-prev'
          }`}
        >
          {/* Decorative translucent shapes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/15 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-black/20 blur-2xl"
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1 text-[11px] font-bold tracking-wider text-white backdrop-blur-sm">
              {card.tag}
            </span>
            {card.badgeText && (
              <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-black tracking-wide text-slate-900 shadow-sm">
                {card.badgeText}
              </span>
            )}
          </div>

          <div className="relative z-10 post-copy my-auto space-y-4 py-4">
            <div className="post-icon inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-black/25 backdrop-blur-md">
              <CardIcon icon={card.icon} />
            </div>

            <h2 className="text-2xl font-black leading-tight tracking-tight text-white drop-shadow-sm sm:text-3xl">
              {card.headline}
            </h2>

            <p className={`text-sm font-medium leading-relaxed ${card.accent} opacity-95`}>
              {card.subline}
            </p>

            {card.isCliffhanger && (
              <button
                type="button"
                onClick={() => triggerSwipe('next')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-black/35 px-4 text-xs font-bold text-white backdrop-blur-md transition hover:bg-black/50"
              >
                <span>Keep swiping for part 2</span>
                <ChevronDown className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="relative z-10 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">{card.handle}</p>
              <p className="text-[11px] text-white/80">
                {cardsSwiped === 0 ? 'Swipe up for more' : 'Swipe for one more'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLike}
                aria-label={isLiked ? 'Unlike post' : 'Like post'}
                className="flex min-h-[44px] flex-col items-center justify-center rounded-2xl bg-black/30 px-3 py-1.5 text-white backdrop-blur-sm transition hover:bg-black/45 active:scale-95"
              >
                <Heart
                  className={`h-5 w-5 transition-colors ${
                    isLiked ? 'fill-rose-300 text-rose-200' : 'text-white'
                  }`}
                />
                <span className="text-[10px] font-bold">{card.likes}</span>
              </button>

              <button
                type="button"
                onClick={() => triggerSwipe('next')}
                aria-label="Next card"
                className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded-2xl bg-white/95 px-3 py-1.5 text-slate-900 shadow transition hover:bg-white active:scale-95"
              >
                <ChevronDown className="h-5 w-5" />
                <span className="text-[10px] font-extrabold">NEXT</span>
              </button>
            </div>
          </div>
        </article>

        {/* Discrete Prev control for keyboard/mouse convenience */}
        <button
          type="button"
          onClick={() => triggerSwipe('prev')}
          aria-label="Previous card"
          className="absolute right-4 top-16 hidden h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/80 backdrop-blur-sm transition hover:bg-white/20 sm:flex"
        >
          <ChevronUp className="h-5 w-5" />
        </button>
      </div>

      {/* Always-reachable exit control */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-1.5 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent px-4 pb-5 pt-6">
        {onLeaveNow ? (
          <button
            type="button"
            onClick={onLeaveNow}
            className="pointer-events-auto min-h-[48px] w-full max-w-[260px] rounded-full border border-emerald-300/70 bg-slate-900/90 px-5 text-sm font-extrabold text-emerald-200 shadow-lg transition hover:bg-emerald-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
          >
            Leave Feed (Esc)
          </button>
        ) : (
          <button
            type="button"
            onKeyDown={e => { if (e.key === 'Enter' && !e.repeat) onHoldPutItDownChange(true); }}
            onKeyUp={e => { if (e.key === 'Enter') onHoldPutItDownChange(false); }}
            onBlur={() => onHoldPutItDownChange(false)}
            onPointerDown={() => onHoldPutItDownChange(true)}
            onPointerUp={() => onHoldPutItDownChange(false)}
            onPointerLeave={() => onHoldPutItDownChange(false)}
            onPointerCancel={() => onHoldPutItDownChange(false)}
            onContextMenu={(e) => e.preventDefault()}
            aria-label="Hold for 1.5 seconds to put the phone down"
            className={`hold-button pointer-events-auto relative min-h-[48px] w-full max-w-[240px] overflow-hidden rounded-full border text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-300 ${
              isHoldingPutItDown
                ? 'border-slate-300/70 bg-slate-800/90 text-slate-100'
                : 'border-slate-700/80 bg-slate-900/75 text-slate-200 hover:border-slate-500 hover:text-slate-200'
            }`}
          >
            <span
              aria-hidden="true"
              style={{ width: `${holdPct}%` }}
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-sky-500/40 to-emerald-400/50 transition-[width] duration-75"
            />
            <span className="relative z-10">
              {isHoldingPutItDown ? 'Keep holding…' : 'Put it down · Hold 1.5s'}
            </span>
          </button>
        )}
      </div>
    </main>
  );
}
