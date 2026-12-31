import { useEffect, useState } from 'react';
import { Plus, Trash2, Target } from 'lucide-react';
import { api, errorText, today } from './api';
import { HoldButton } from './ui';
import Picker from './Picker';

const Ring = ({ value, size = 'w-24' }) => (
  <div className={`relative shrink-0 ${size}`}>
    <svg viewBox="0 0 36 36" className="-rotate-90">
      <circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="3.2" />
      <circle cx="18" cy="18" r="15.9" fill="none" stroke="#8b5cf6" strokeWidth="3.2" strokeLinecap="round" pathLength="100" strokeDasharray={`${value} 100`} className="transition-all duration-700" />
    </svg>
    <span className="absolute inset-0 grid place-content-center font-bold">{value}%</span>
  </div>
);
const end = (date) => new Date(`${date}T23:59:59`).getTime();

function status(goal, progress, now) {
  if (progress === 100) return 'Completed';
  if (!goal.deadline) return 'No deadline';
  const left = end(goal.deadline) - now;
  if (left < 0) return 'Overdue';
  const s = Math.floor(left / 1000);
  return `${Math.floor(s / 86400)}d ${Math.floor(s / 3600) % 24}h ${Math.floor(s / 60) % 60}m ${s % 60}s left`;
}
// Compares real progress with the share of time already used.
function pace(goal, progress, now) {
  if (progress === 100 || !goal.deadline || !goal.start_date) return '';
  const start = new Date(`${goal.start_date}T00:00`).getTime();
  const expected = Math.min(100, Math.max(0, (now - start) / (end(goal.deadline) - start) * 100));
  return progress >= expected - 5 ? 'On track' : `Behind: aim for ${Math.round(expected)}% by now`;
}

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const [steps, setSteps] = useState([]);
  const [now, setNow] = useState(Date.now());
  const [count, setCount] = useState(0);
  const [error, setError] = useState('');
  const load = async () => {
    setGoals((await api.get('/data/goals')).data);
    setSteps((await api.get('/data/milestones')).data.reverse());
  };
  useEffect(() => { load().catch((e) => setError(errorText(e))); }, []);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  async function run(action) {
    try { await action(); await load(); setError(''); return true; }
    catch (e) { setError(errorText(e)); return false; }
  }
  const list = goals.map((g) => {
    const own = steps.filter((s) => s.goal_id === g.id);
    return { ...g, own, value: own.length ? Math.round(own.filter((s) => s.done).length / own.length * 100) : g.progress || 0 };
  });
  const overall = list.length ? Math.round(list.reduce((a, g) => a + g.value, 0) / list.length) : 0;
  const nearest = list.filter((g) => g.value < 100 && g.deadline >= today()).sort((a, b) => a.deadline.localeCompare(b.deadline))[0];

  async function addGoal(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    if (await run(() => api.post('/data/goals', { ...body, start_date: today(), progress: 0 }))) setCount(count + 1);
  }
  function addStep(e, goal) {
    e.preventDefault();
    const form = e.target;
    const title = new FormData(form).get('title').trim();
    if (title) run(() => api.post('/data/milestones', { goal_id: goal.id, title })).then((ok) => ok && form.reset());
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Goals</h1>
      <section className="card flex flex-wrap items-center gap-5">
        <Ring value={overall} size="w-28" />
        <div>
          <p className="font-semibold">Overall progress</p>
          <p>{list.filter((g) => g.value === 100).length} of {list.length} goals completed</p>
          {nearest && <p className="text-sm opacity-70">Next deadline: {nearest.title}, {status(nearest, nearest.value, now)}</p>}
        </div>
      </section>
      <form key={count} onSubmit={addGoal} className="card flex flex-wrap items-end gap-3">
        <label className="grow text-sm">New goal<input className="input" name="title" required maxLength={150} placeholder="IELTS band 7" /></label>
        <label className="text-sm">Deadline<Picker type="date" name="deadline" /></label>
        <button className="btn">Set goal</button>
      </form>
      {error && <p role="alert" className="text-red-500">{error}</p>}
      {list.length === 0 && <p className="flex gap-2"><Target size={20} />Set your first goal, then break it into small steps.</p>}
      <div className="grid gap-4 xl:grid-cols-2">
        {list.map((g) => (
          <article key={g.id} className="card space-y-3">
            <div className="flex items-center gap-4">
              <Ring value={g.value} />
              <div className="min-w-0 flex-1">
                <h2 className="break-words text-lg font-semibold">{g.title}</h2>
                <p className="text-sm tabular-nums">{status(g, g.value, now)}</p>
                <p className="text-sm opacity-70">{pace(g, g.value, now)}</p>
              </div>
              <HoldButton label={`delete ${g.title}`} onConfirm={() => run(() => api.delete(`/data/goals/${g.id}`))}><Trash2 size={17} /></HoldButton>
            </div>
            {g.own.map((s) => (
              <div key={s.id} className="flex items-center gap-3">
                <label className="flex flex-1 items-center gap-3"><input type="checkbox" checked={!!s.done} onChange={() => run(() => api.put(`/data/milestones/${s.id}`, { ...s, done: !s.done }))} /><span className={s.done ? 'line-through opacity-60' : ''}>{s.title}</span></label>
                <HoldButton label={`delete ${s.title}`} onConfirm={() => run(() => api.delete(`/data/milestones/${s.id}`))}><Trash2 size={14} /></HoldButton>
              </div>
            ))}
            {g.own.length === 0 && <label className="block text-sm">Progress (or add steps below)
              <input type="range" className="w-full accent-violet-500" min={0} max={100} step={5} value={g.value} onChange={(e) => { const progress = Number(e.target.value); run(() => api.put(`/data/goals/${g.id}`, { ...g, progress })); }} />
            </label>}
            <form onSubmit={(e) => addStep(e, g)} className="flex gap-2">
              <input className="input" name="title" maxLength={150} aria-label="New step" placeholder="Add a step" />
              <button className="btn" aria-label="Add step"><Plus size={18} /></button>
            </form>
          </article>
        ))}
      </div>
    </div>
  );
}
