import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { api, errorText, today } from './api';
import { HoldButton, Skeleton } from './ui';
import { time, addDays } from './tasks';
import { useNavigate, Link } from 'react-router-dom';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const card = 'glass';
const sticky = 'sticky left-0 z-10 bg-white/60 backdrop-blur-xl dark:bg-indigo-950/60';

export default function Dashboard() {
  const now = today();
  const [month, setMonth] = useState(now.slice(0, 7));
  const [data, setData] = useState();
  const navigate = useNavigate();
  const [clock, setClock] = useState(new Date());
  useEffect(() => { const id = setInterval(() => setClock(new Date()), 15000); return () => clearInterval(id); }, []);
  const [error, setError] = useState('');
  const [recent, setRecent] = useState({ tasks: [], done: [] });
  const get = (m) => api.get('/tracker', { params: { month: m, today: now } }).then((r) => r.data);
  async function load() {
    const [shown, current, earlier] = await Promise.all([get(month), get(now.slice(0, 7)), get(addDays(now, -6).slice(0, 7))]);
    const all = new Map([...current.done, ...earlier.done].map((d) => [`${d.task_id}|${d.completion_date}`, d]));
    setRecent({ tasks: current.tasks, done: [...all.values()] });
    setData({ ...shown, month });
  }
  useEffect(() => { load().catch((e) => setError(errorText(e))); }, [month, now]);

  async function run(action) {
    try { await action(); await load(); setError(''); return true; }
    catch (e) { setError(errorText(e)); return false; }
  }
  const [y, m] = month.split('-').map(Number);
  const days = [...Array(new Date(y, m, 0).getDate())].map((_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  const move = (n) => setMonth(new Date(y, m - 1 + n, 1).toLocaleDateString('en-CA').slice(0, 7));
  if (!data) return error ? <p>{error}</p> : <Skeleton />;
  const ticked = new Set(data.done.map((d) => `${d.task_id}|${d.completion_date}`));

  const recentTicks = new Set(recent.done.map((d) => `${d.task_id}|${d.completion_date}`));
  const stat = (date) => {
    const active = recent.tasks.filter((t) => t.start_date <= date);
    const done = active.filter((t) => recentTicks.has(`${t.id}|${date}`)).length;
    return { date, done, total: active.length, progress: active.length ? Math.round(done / active.length * 100) : 0 };
  };
  const todayStat = stat(now);
  const hhmm = clock.toTimeString().slice(0, 5);
  const timed = recent.tasks.filter((t) => t.start_time && t.start_date <= now).sort((a, b) => a.start_time.localeCompare(b.start_time));
  const current = timed.filter((t) => t.start_time.slice(0, 5) <= hhmm).at(-1);
  const next = timed.find((t) => t.start_time.slice(0, 5) > hhmm);
  const week = [...Array(7)].map((_, i) => stat(addDays(now, -i)));
  const monthBars = [...Array(Number(now.slice(8)))].map((_, i) => ({ ...stat(`${now.slice(0, 8)}${String(i + 1).padStart(2, '0')}`), day: i + 1 }));
  const pie = [{ name: 'Completed', value: todayStat.done }, { name: 'Pending', value: todayStat.total - todayStat.done }];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-3">
        <section className={`${card} p-4`}>
          <h2 className="font-semibold">Daily Progress: {data.stats.daily}%</h2>
          <div className="h-52">{todayStat.total ? <ResponsiveContainer>
            <PieChart><Pie data={pie} dataKey="value" outerRadius={80}><Cell fill="#16a34a" /><Cell fill="#cbd5e1" /></Pie><Tooltip /></PieChart>
          </ResponsiveContainer> : <p className="text-slate-500">No active tasks today.</p>}</div>
          <p className="text-center text-sm text-slate-500">{todayStat.done} completed, {todayStat.total - todayStat.done} pending</p>
        </section>
        <section className={`${card} p-4`}>
          <h2 className="mb-2 font-semibold">Last 7 Days: {data.stats.week}%</h2>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-slate-500"><th>Date</th><th>Done</th><th className="text-right">Progress</th></tr></thead>
            <tbody>{week.map((d) => (
              <tr key={d.date} className="border-t border-slate-100 dark:border-slate-800">
                <td className="py-1">{new Date(`${d.date}T00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</td>
                <td>{d.done}/{d.total}</td><td className="text-right">{d.progress}%</td>
              </tr>
            ))}</tbody>
          </table>
        </section>
        <section className={`${card} p-4`}>
          <h2 className="mb-2 font-semibold">This Month: {data.stats.month}%</h2>
          <div className="h-56"><ResponsiveContainer>
            <BarChart data={monthBars}><XAxis dataKey="day" /><YAxis domain={[0, 100]} unit="%" width={45} /><Tooltip /><Bar dataKey="progress" fill="#16a34a" /></BarChart>
          </ResponsiveContainer></div>
        </section>
      </div>

      <section className={`${card} p-3 sm:p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">Monthly Task Tracker</h1>
          <div className="flex items-center gap-2">
            <button aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft /></button>
            <span className="w-36 text-center font-medium">{new Date(y, m - 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</span>
            <button aria-label="Next month" onClick={() => move(1)}><ChevronRight /></button>
          </div>
        </div>

        <div className="my-4 grid gap-3 sm:grid-cols-2">
          {[['Now', current], ['Next', next]].map(([name, t]) => (
            <div key={name} className="card flex items-center gap-3">
              <div className="flex-1">
                <p className="text-sm text-slate-500">{name}</p>
                <p className="break-words font-semibold">{t ? t.title : name === 'Now' ? 'No task right now' : 'No more tasks today'}</p>
                {t && <p className="text-sm text-violet-600 dark:text-violet-300">{time(t.start_time)}</p>}
              </div>
              {t && <label className="flex items-center gap-2 text-sm">Done<input type="checkbox" checked={recentTicks.has(`${t.id}|${now}`)}
                onChange={(e) => { const done = e.target.checked; run(() => api.put(`/tracker/${t.id}/days/${now}`, { done })); }} /></label>}
            </div>
          ))}
        </div>
        {error && <p role="alert" className="mb-2 text-red-500">{error}</p>}

        {data.tasks.length === 0 ? <p className="text-slate-500">Add your first task on the <Link className="underline" to="/tasks">Tasks page</Link>.</p> : (
          <div className="overflow-x-auto lg:max-h-[calc(100vh-34rem)] lg:min-h-48 lg:overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <table className="w-full min-w-[760px] table-fixed border-separate border-spacing-0 text-xs lg:min-w-0">
              <thead className="sticky top-0 z-20 bg-violet-100/95 backdrop-blur dark:bg-indigo-950/95"><tr>
                <th className={`${sticky} w-36 p-1 text-left xl:w-52`}>Task</th>
                {days.map((d) => <th key={d} className={`py-1 font-medium ${d === now ? 'rounded-t-lg bg-green-50 dark:bg-green-950' : ''}`}>{Number(d.slice(8))}</th>)}
              </tr></thead>
              <tbody>
                {data.tasks.map((t) => {
                  const active = days.filter((d) => d >= t.start_date && d <= now);
                  const done = data.month === month ? active.filter((d) => ticked.has(`${t.id}|${d}`)).length : 0;
                  return (
                    <tr key={t.id}>
                      <th scope="row" className={`${sticky} border-t border-slate-100 p-1 text-left font-normal dark:border-slate-800`}>
                        <div className="flex items-center gap-1">
                          <span className="flex-1 break-words font-medium">{t.title} <span className="text-indigo-500">{time(t.start_time)}</span></span>
                          <button aria-label={`Edit ${t.title}`} onClick={() => navigate('/tasks', { state: { edit: t } })}><Pencil size={15} /></button>
                          <HoldButton label={`delete ${t.title}`} onConfirm={() => run(() => api.delete(`/tracker/${t.id}`))}><Trash2 size={15} /></HoldButton>
                        </div>
                        <p className="text-xs text-slate-500">{done}/{active.length} days, {active.length ? Math.round(done / active.length * 100) : 0}%</p>
                      </th>
                      {days.map((d) => (
                        <td key={d} className={`border-t border-slate-100 text-center dark:border-slate-800 ${d === now ? 'bg-green-50 dark:bg-green-950' : ''}`}>
                          <input type="checkbox" className="aspect-square w-4/5 max-w-5 !h-auto disabled:opacity-30" aria-label={`${t.title}, ${d}`}
                            disabled={d < t.start_date || d > now} checked={ticked.has(`${t.id}|${d}`)}
                            onChange={(e) => { const done = e.target.checked; run(() => api.put(`/tracker/${t.id}/days/${d}`, { done })); }} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
