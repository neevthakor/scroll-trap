import { Award, Check, Flame, Star, X } from 'lucide-react';
import { achievements, items, questAchievements, rewards, type Slot } from '../config/rewards';
import { currentQuestStreak, equip, localDay, type Progress } from '../game/progress';
import type { LiveActivityState } from '../game/tracker';
import { Dialog } from './Dialog';
import { LiveActivityBar } from './LiveActivityBar';

export function Coin() {
  return (
    <i className="coin" aria-hidden="true">
      <Star fill="currentColor" strokeWidth={1} />
    </i>
  );
}

const groups: Record<Slot, string> = {
  desk: 'Desk colors',
  plant: 'Desk plant',
  phone: 'Alert & Feed border',
  light: 'Room lighting',
  effect: 'Floating lights',
};

export function ProgressDialog({
  panel,
  progress,
  activity,
  onUpdate,
  onClose,
}: {
  panel: 'Progress' | 'Shop' | 'Activity';
  progress: Progress;
  activity: LiveActivityState;
  onUpdate: (next: Progress) => void;
  onClose: () => void;
}) {
  const today = localDay();
  const questStreak = currentQuestStreak(progress, today);

  return (
    <Dialog title={panel} onClose={onClose}>
      <header>
        <h2>{panel}</h2>
        <span className="balance">
          <Coin />
          {progress.coins}
        </span>
        <button type="button" aria-label={`Close ${panel}`} onClick={onClose}>
          <X />
        </button>
      </header>

      {panel === 'Activity' ? (
        <div className="space-y-4">
          <LiveActivityBar activity={activity} />

          <div>
            <h3>Recent events</h3>
            <ul className="space-y-1.5 text-xs">
              {activity.events.slice(0, 10).map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/60 px-3 py-2 text-slate-200"
                >
                  <span>{ev.label}</span>
                  <span className="shrink-0 font-mono text-[10px] text-slate-400">
                    {new Date(ev.atMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : panel === 'Shop' ? (
        <>
          <p>
            Spend Focus Coins earned from quests on room cosmetics. No real money, ads, or payments.
          </p>
          {(Object.keys(groups) as Slot[]).map((slot) => (
            <section key={slot}>
              <h3>{groups[slot]}</h3>
              <div className="shelf">
                {items
                  .filter((i) => i.slot === slot)
                  .map((i) => {
                    const owned = progress.owned.includes(i.id);
                    const active = progress.equipped[slot] === i.id;
                    const short = !owned && progress.coins < i.cost;
                    return (
                      <button
                        type="button"
                        key={i.id}
                        aria-pressed={active}
                        disabled={active || short}
                        onClick={() => onUpdate(equip(progress, i.id))}
                      >
                        <i style={{ backgroundColor: i.color }} />
                        <b>{i.name}</b>
                        <small>{active ? 'Equipped' : owned ? 'Owned · Equip' : `Buy · ${i.cost}`}</small>
                        {short && <small>Need {i.cost - progress.coins} more</small>}
                      </button>
                    );
                  })}
              </div>
            </section>
          ))}
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 py-1">
            <div className="rounded-2xl border border-slate-700/70 bg-slate-900/65 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Focus Quest Streak
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-xl font-bold text-time">
                <Flame className="h-5 w-5 text-amber-300" />
                {questStreak} {questStreak === 1 ? 'day' : 'days'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-700/70 bg-slate-900/65 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Quests finished
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-done">
                {progress.totalQuests}
              </p>
            </div>
          </div>

          <div className="mt-3">
            <LiveActivityBar activity={activity} />
          </div>

          <p className="mt-2 text-xs text-slate-300">
            Finish a timed Focus Quest and submit an honest check-in to earn +{rewards.questSession} coins (+{rewards.questProgressBonus} for progress, +{rewards.questCompletedBonus} for completing your first step). Streak counts at most 1 eligible quest per local day.
          </p>

          <h3>Focus Quest Achievements</h3>
          {questAchievements.map((a) => {
            const done = progress.unlocked.includes(a.id);
            return (
              <div className="award" key={a.id}>
                {done ? <Check className="text-done" aria-label="Unlocked" /> : <Award />}
                <span>
                  <b>{a.name}</b>
                  <small>{a.goal}</small>
                </span>
                <strong>
                  +{a.coins}
                  <Coin />
                </strong>
              </div>
            );
          })}

          {progress.streak > 0 || progress.unlocked.some((id) => achievements.some((a) => a.id === id)) ? (
            <>
              <h3>Legacy Story Badges</h3>
              <p className="text-xs text-slate-400">
                Preserved from earlier saves. Separate from your Focus Quest streak.
              </p>
              {achievements.map((a) => {
                const done = progress.unlocked.includes(a.id);
                return (
                  <div className="award" key={a.id}>
                    {done ? <Check className="text-done" aria-label="Unlocked" /> : <Award />}
                    <span>
                      <b>{a.name}</b>
                      <small>{a.goal}</small>
                    </span>
                    <strong>{done ? 'Unlocked' : `+${a.coins}`}</strong>
                  </div>
                );
              })}
            </>
          ) : null}
        </>
      )}
    </Dialog>
  );
}
