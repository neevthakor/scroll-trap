import { Bell, Flame, MessageCircle, PlayCircle, ShoppingBag, Sparkles, Tv, X } from 'lucide-react';
import type { NotificationItem } from '../game/types';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface NotificationStackProps {
  notifications: NotificationItem[];
  onDismiss: (id: number) => void;
  onEnterFeed: (id: number) => void;
}

function NotifIcon({ category }: { category: NotificationItem['category'] }) {
  const cls = 'h-4 w-4 shrink-0';
  switch (category) {
    case 'video':
      return <PlayCircle className={`${cls} text-rose-400`} />;
    case 'social':
      return <Sparkles className={`${cls} text-amber-300`} />;
    case 'chat':
      return <MessageCircle className={`${cls} text-sky-400`} />;
    case 'debate':
      return <Flame className={`${cls} text-orange-400`} />;
    case 'offer':
      return <ShoppingBag className={`${cls} text-pink-400`} />;
    case 'episode':
      return <Tv className={`${cls} text-violet-400`} />;
    default:
      return <Bell className={`${cls} text-rose-400`} />;
  }
}

export function NotificationStack({
  notifications,
  onDismiss,
  onEnterFeed,
}: NotificationStackProps) {
  const reducedMotion = useReducedMotion();

  if (notifications.length === 0) return null;

  return (
    <div
      aria-label="Incoming phone notifications"
      className="pointer-events-none fixed inset-x-0 top-[84px] bottom-[146px] z-30 flex flex-col justify-start gap-2 overflow-hidden px-3 md:inset-x-auto md:bottom-auto md:right-4 md:top-[76px] md:w-[320px] md:px-0"
    >
      {notifications.slice(-3).reverse().map((notif, idx) => {
        const isTop = idx === 0;
        const enterAnim =
          notif.band === 'morning'
            ? 'anim-notif-morning'
            : notif.band === 'afternoon'
              ? 'anim-notif-afternoon'
              : 'anim-notif-evening';
        const shakeAnim =
          !reducedMotion && (notif.buzzing || notif.band === 'evening' || notif.band === 'night') && isTop
            ? 'anim-notif-shake'
            : '';

        return (
          <div
            key={notif.id}
            className={`pointer-events-auto flex items-stretch overflow-hidden rounded-2xl border shadow-xl backdrop-blur-md transition-colors ${enterAnim} ${shakeAnim} ${
              notif.buzzing
                ? 'border-rose-400 bg-[#23111c]/95 shadow-rose-900/50'
                : notif.isRebound
                  ? 'border-amber-400/70 bg-[#1e1522]/95 shadow-slate-950/60'
                  : 'border-slate-600/80 bg-[#131d33]/95 shadow-slate-950/60'
            }`}
          >
            <button
              type="button"
              onClick={() => onEnterFeed(notif.id)}
              className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left transition hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-rose-400"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900/90 border border-slate-700/70">
                <NotifIcon category={notif.category} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-bold text-slate-100">
                    {notif.title}
                  </span>
                  {notif.buzzing && (
                    <span className="shrink-0 rounded bg-rose-500/25 px-1 py-0.5 text-[9px] font-bold uppercase text-rose-300">
                      Buzz
                    </span>
                  )}
                </div>
                <p className="truncate text-[11px] text-slate-300">{notif.body}</p>
                <span className="mt-0.5 inline-block text-[10px] font-semibold text-rose-300">
                  Tap: &ldquo;Just 5 min&rdquo; →
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onDismiss(notif.id)}
              aria-label={`Dismiss ${notif.title}`}
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center border-l border-slate-700/60 bg-slate-900/50 text-slate-300 transition hover:bg-emerald-500/20 hover:text-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-emerald-400"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
