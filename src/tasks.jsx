import { useEffect, useState } from 'react';
import { api, errorText, today } from './api';

export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');
  const load = () => api.get('/data/tasks').then((r) => setTasks(r.data)).catch((e) => setError(errorText(e)));
  useEffect(() => { load(); }, []);
  async function run(action) {
    try { await action(); setError(''); } catch (e) { setError(errorText(e)); }
    await load();
  }
  const toggle = (t) => run(() => api.put(`/data/tasks/${t.id}`, { ...t, status: t.status === 'Completed' ? 'Pending' : 'Completed' }));
  return { tasks, error, run, toggle };
}
export const percent = (list) => list.length ? Math.round(list.filter((t) => t.status === 'Completed').length / list.length * 100) : 0;
export const addDays = (date, n) => {
  const d = new Date(`${date}T00:00`);
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-CA');
};
export function TaskList({ list, toggle }) {
  if (!list.length) return <p className="text-slate-500">No tasks for this date.</p>;
  return list.map((t) => (
    <label key={t.id} className="flex items-center gap-3 py-1">
      <input type="checkbox" className="size-5" checked={t.status === 'Completed'} onChange={() => toggle(t)} />
      <span className={t.status === 'Completed' ? 'line-through text-slate-500' : ''}>{t.title}</span>
      {t.due_time && <span className="text-sm text-indigo-500">{time(t.due_time)}</span>}
    </label>
  ));
}
export const todayTasks = (tasks) => tasks.filter((t) => t.due_date === today());
export const time = (value) => value ? new Date(`2000-01-01T${value}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';
export const byTime = (a, b) => (a.due_time || '99').localeCompare(b.due_time || '99');

export function PlanCard({ title, list, run, toggle, onDelete }) {
  const [busy, setBusy] = useState(false);
  const days = [...list].sort((a, b) => a.due_date.localeCompare(b.due_date));
  const current = days.find((t) => t.due_date === today()) || days[0];
  async function work(action) {
    setBusy(true);
    await run(action);
    setBusy(false);
  }
  const fill = () => work(async () => {
    const used = new Set(days.map((t) => t.due_date));
    for (let i = 0, count = days.length; count < 30; i++) {
      const due_date = addDays(days[0].due_date, i);
      if (used.has(due_date)) continue;
      await api.post('/data/tasks', { title, due_date, due_time: current.due_time, priority: current.priority, status: 'Pending' });
      count++;
    }
  });
  const setTime = (e) => {
    e.preventDefault();
    const due_time = new FormData(e.target).get('time');
    work(async () => { for (const t of days) await api.put(`/data/tasks/${t.id}`, { ...t, due_time }); });
  };
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">{title} <span className="text-indigo-500">{time(current.due_time)}</span> ({percent(days)}%)</h3>
        <div className="flex flex-wrap items-center gap-3">
          <form key={current.due_time} onSubmit={setTime} className="flex gap-2">
            <input className="input w-auto" type="time" name="time" aria-label="Start time" defaultValue={current.due_time?.slice(0, 5) ?? ''} />
            <button disabled={busy}>Save time</button>
          </form>
          {days.length < 30 && <button className="btn" disabled={busy} onClick={fill}>Make 30 days</button>}
          {onDelete && <button className="text-red-500" disabled={busy} onClick={onDelete}>Delete</button>}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
        {days.map((t, i) => (
          <label key={t.id} title={t.due_date} className={`flex flex-col items-center rounded-lg border p-1 text-xs ${t.due_date === today() ? 'border-indigo-500 border-2' : 'border-slate-300 dark:border-slate-700'}`}>
            Day {i + 1}
            <input type="checkbox" className="size-5" checked={t.status === 'Completed'} onChange={() => toggle(t)} />
          </label>
        ))}
      </div>
    </div>
  );
}
