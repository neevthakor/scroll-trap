import { CalendarDays, Check, ChevronDown, X } from 'lucide-react';
import { useState } from 'react';
import { scenarios, type Plan } from '../config/scenarios';
import { Dialog } from './Dialog';

export function PlanDay({ plan, onChange, demo }: { plan: Plan; onChange: (plan: Plan) => void; demo: boolean }) {
  const [draft, setDraft] = useState<Plan | null>(null);
  const close = () => setDraft(null);
  return <>
    <button className="scenario" onClick={() => setDraft(plan)} aria-label="Choose scenario and tasks">
      <CalendarDays size={18}/>{scenarios[plan.scenario].name}{plan.title && ' + custom'}
      <span>{demo ? 'Demo · 75s' : '150s'}</span><ChevronDown size={18}/>
    </button>
    {draft && <Dialog title="Plan your day" onClose={close}>
      <header><h2>Plan your day</h2><button aria-label="Close" onClick={close}><X/></button></header>
      <form onSubmit={e => {
        e.preventDefault();
        onChange({ ...draft, title: draft.title.trim(), step: draft.step.trim() });
        close();
      }}>
        {scenarios.map((s, i) => <button key={s.name} type="button" className="option"
          aria-pressed={draft.scenario === i} onClick={() => setDraft({ ...draft, scenario: i })}>
          <b>{s.name} {draft.scenario === i && <Check size={17}/>}</b>{s.description}
        </button>)}
        <h3>Custom first task · optional</h3>
        <p>Replace the first task until you clear both fields or refresh. Progress is simulated.</p>
        <label>Title<input value={draft.title} maxLength={24} required={!!draft.step.trim()} pattern=".*\S.*"
          onChange={e => setDraft({ ...draft, title: e.target.value })}/></label>
        <label>Tiny first step<input value={draft.step} maxLength={32} required={!!draft.title.trim()} pattern=".*\S.*"
          onChange={e => setDraft({ ...draft, step: e.target.value })}/></label>
        <button className="primary">Save plan</button>
      </form>
    </Dialog>}
  </>;
}
