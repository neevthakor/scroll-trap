import { Award, Check, ChevronRight, Flame, ShoppingBag, Star, Target, Trophy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { achievements, items, rewards, type Slot } from '../config/rewards';
import { challenge, currentStreak, equip, localDay, type Progress, type Receipt } from '../game/progress';
import { Dialog } from './Dialog';

export function Coin() {
  return <i className="coin" aria-hidden="true"><Star fill="currentColor" strokeWidth={1} /></i>;
}

const groups: Record<Slot, string> = {
  desk: 'Desk · task board', plant: 'Desk plant · on your board',
  phone: 'Phone case · alerts and Feed', light: 'Room lighting', effect: 'Floating lights',
};

export function useHomeProgress(p: Progress, update: (p: Progress) => void, best: number) {
  const [panel, setPanel] = useState<'Shop' | 'Achievements' | null>(null);
  const [today, setToday] = useState(localDay);
  useEffect(() => {
    const refresh = () => setToday(localDay());
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, []);
  const done = today === p.lastDay && p.challenged;
  const streak = currentStreak(p, today);
  const close = () => setPanel(null);
  return {
    status: <>
      <button className="stat" aria-label={p.coins + ' Focus Coins, open shop'} onClick={() => setPanel('Shop')}>
        <Coin/>{p.coins}
      </button>
      <button className="stat" aria-label={'Daily streak ' + streak + ' days'} onClick={() => setPanel('Achievements')}>
        <Flame fill="#ff9138" color="#ffcd73" size={23}/>{streak}<span className="extended">{streak === 1 ? 'day' : 'days'}</span>
      </button>
    </>,
    menu: <>
      <button className="shop-button" aria-label="Shop" onClick={() => setPanel('Shop')}><ShoppingBag/><span className="extended">Shop</span></button>
      <button aria-label="Achievements" onClick={() => setPanel('Achievements')}><Trophy/></button>
    </>,
    daily: <button className="daily" onClick={() => setPanel('Achievements')}>
      {done ? <Check/> : <Target/>}
      <span><b>Daily challenge</b>{challenge(today).label} and finish a day</span>
      <strong>{done ? 'Done' : '+' + rewards.challenge}<Coin/></strong><ChevronRight size={17}/>
    </button>,
    modal: panel && <Dialog title={panel} onClose={close}>
      <header><h2>{panel}</h2><span className="balance"><Coin/>{p.coins}</span>
        <button aria-label="Close" onClick={close}><X/></button>
      </header>
      {panel === 'Shop' ? <>
        <p>Spend Focus Coins on decorations. Buying equips the item. Switch owned items for free.</p>
        {(Object.keys(groups) as Slot[]).map(slot => <section key={slot}>
          <h3>{groups[slot]}</h3>
          <div className="shelf">{items.filter(i => i.slot === slot).map(i => {
            const owned = p.owned.includes(i.id);
            const active = p.equipped[slot] === i.id;
            const short = !owned && p.coins < i.cost;
            return <button key={i.id} aria-pressed={active} disabled={active || short}
              onClick={() => update(equip(p, i.id))}>
              <i style={{ backgroundColor: i.color }}/><b>{i.name}</b>
              <small>{active ? '✓ Equipped' : owned ? 'Owned · Equip' : 'Buy · ' + i.cost}</small>
              {short && <small>Need {i.cost - p.coins} more</small>}
            </button>;
          })}</div>
        </section>)}
      </> : <>
        <p>Best score {best} · Daily streak {streak} {streak === 1 ? 'day' : 'days'}</p>
        <p>Finish a game day on consecutive local dates to build your streak. Achievements pay once at the end of a run.</p>
        <p>Day and task coins apply to your first {rewards.paidRuns} runs each date. Daily challenges pay once per date.</p>
        <h3>Daily challenge</h3>
        <p>{challenge(today).label} and finish a day · {done ? 'Complete' : '+' + rewards.challenge + ' coins'}</p>
        <h3>Achievements · {p.unlocked.length}/{achievements.length}</h3>
        {achievements.map(a => <div className="award" key={a.id}>
          {p.unlocked.includes(a.id) ? <Check className="text-done" aria-label="Unlocked"/> : <Award/>}
          <span><b>{a.name}</b><small>{a.goal}</small></span>
          <strong>+{a.coins}<Coin/></strong>
        </div>)}
      </>}
    </Dialog>,
  };
}

export function Earnings({ receipt, progress, saved }: { receipt: Receipt; progress: Progress; saved: boolean }) {
  return <section className="earnings rounded-3xl border p-4">
    <h2><Coin/> +{receipt.lines.reduce((sum, l) => sum + l.coins, 0)} Focus Coins <span>Balance {progress.coins}</span></h2>
    {receipt.lines.map(l => <p key={l.name}>{l.name}<b>+{l.coins}</b></p>)}
    {receipt.capped && <p>Day and task coins resume tomorrow.</p>}
    <div>{receipt.reset && 'Welcome back! A fresh streak starts today. '}Daily streak · {progress.streak} {progress.streak === 1 ? 'day' : 'days'}</div>
    {!saved && <p>Storage unavailable. Progress lasts for this session only.</p>}
  </section>;
}
