import { Bell, Flame, MessageCircle, PlayCircle, ShoppingBag, Sparkles, Tv, X } from 'lucide-react';
import { BALANCE } from '../config/balance';
import { getDismissHoldSec, isTemptingState } from '../game/selectors';
import type { NotificationItem } from '../game/types';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface NotificationStackProps {
  notifications: NotificationItem[];
  focus: number;
  energy: number;
  dismissHoldTargetId: number | null;
  dismissHoldSec: number;
  onStartDismissHold: (id: number) => void;
  onStopDismissHold: () => void;
  onOpenNotification: (id: number) => void;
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
  focus,
  energy,
  dismissHoldTargetId,
  dismissHoldSec,
  onStartDismissHold,
  onStopDismissHold,
  onOpenNotification,
}: NotificationStackProps) {
  const reducedMotion = useReducedMotion();

  if (notifications.length === 0) return null;

  const holdRequiredSec = getDismissHoldSec(focus);
  const temptingNow = isTemptingState(energy, focus);

  return (
    <div
      aria-label="Incoming phone notifications"
      className="alerts subtle-scroll"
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

        const isHoldingThis = dismissHoldTargetId === notif.id;
        const holdPct = isHoldingThis ? Math.min(100, (dismissHoldSec / holdRequiredSec) * 100) : 0;

        // NOTE: Important notifications intentionally share the EXACT same visual chrome
        // as regular alerts so players must actually read before dismissing.
        const showOfferCopy = Boolean(notif.isTemptingOffer || (temptingNow && !notif.importantKind));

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
              onClick={() => onOpenNotification(notif.id)}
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
                <span className="mt-0.5 inline-block text-[10px] font-semibold text-amber-200">
                  {showOfferCopy
                    ? `Quick break? +${BALANCE.FEED_TEMPT_ENERGY_BOOST} energy, +${BALANCE.FEED_TEMPT_FOCUS_BOOST} focus →`
                    : 'Open · Just 5 min →'}
                </span>
              </div>
            </button>

            <button
              type="button"
              onPointerDown={() => onStartDismissHold(notif.id)}
              onPointerUp={onStopDismissHold}
              onPointerLeave={onStopDismissHold}
              onPointerCancel={onStopDismissHold}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.repeat) onStartDismissHold(notif.id);
              }}
              onKeyUp={(e) => {
                if (e.key === 'Enter') onStopDismissHold();
              }}
              onBlur={onStopDismissHold}
              onContextMenu={(e) => e.preventDefault()}
              aria-label={`Hold ${holdRequiredSec.toFixed(1)}s to dismiss ${notif.title}`}
              className="hold-button relative flex min-h-[44px] min-w-[48px] shrink-0 flex-col items-center justify-center overflow-hidden border-l border-slate-700/60 bg-slate-900/60 px-1 text-slate-300 transition hover:bg-emerald-500/15 hover:text-emerald-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-emerald-400"
            >
              <span
                aria-hidden="true"
                style={{ height: `${holdPct}%` }}
                className="absolute inset-x-0 bottom-0 bg-emerald-400/45 transition-[height] duration-75"
              />
              <X className="relative z-10 h-4 w-4" />
              <span className="relative z-10 font-mono text-[9px] font-bold leading-none text-slate-300">
                {holdRequiredSec.toFixed(1)}s
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
