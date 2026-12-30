import { useEffect, useState } from 'react';
import { api, errorText, today } from './api';
import { time } from './tasks';
import Resource from './Resource';

export default function CalendarView() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const [selected, setSelected] = useState(today());
  const [data, setData] = useState({ tasks: [], done: [] });
  const [error, setError] = useState('');
  const load = () => api.get('/tracker', { params: { month: selected.slice(0, 7), today: today() } }).then((r) => setData(r.data)).catch((e) => setError(errorText(e)));
  useEffect(() => { load(); }, [selected]);
  const [y, m] = month.split('-').map(Number);
  const move = (n) => setMonth(new Date(y, m - 1 + n, 1).toLocaleDateString('en-CA').slice(0, 7));
  const list = data.tasks.filter((t) => t.start_date <= selected);
  const ticked = (t) => data.done.some((d) => d.task_id === t.id && d.completion_date === selected);
  async function toggle(t, done) {
    try { await api.put(`/tracker/${t.id}/days/${selected}`, { done }); await load(); } catch (e) { setError(errorText(e)); }
  }
  return (
    <div className="space-y-5">
      <section className="card">
        <div className="mb-3 flex items-center justify-between">
          <button className="btn" onClick={() => move(-1)}>Previous</button>
          <h1 className="text-xl font-semibold">{new Date(y, m - 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h1>
          <button className="btn" onClick={() => move(1)}>Next</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <b key={d} className="text-sm">{d}</b>)}
          {[...Array(new Date(y, m - 1, 1).getDay())].map((_, i) => <span key={`b${i}`} />)}
          {[...Array(new Date(y, m, 0).getDate())].map((_, i) => {
            const date = `${month}-${String(i + 1).padStart(2, '0')}`;
            return <button key={date} onClick={() => setSelected(date)} className={`h-12 rounded-lg border ${date === selected ? 'border-2 border-violet-400' : 'border-white/30'} ${date === today() ? 'bg-violet-400/30' : ''}`}>{i + 1}</button>;
          })}
        </div>
      </section>
      <section className="card">
        <h2 className="mb-2 font-semibold">Tasks on {selected}</h2>
        {error && <p className="text-red-500">{error}</p>}
        {list.length === 0 && <p>No tasks for this date.</p>}
        {list.map((t) => (
          <label key={t.id} className="flex items-center gap-3 py-1">
            <input type="checkbox" checked={ticked(t)} disabled={selected > today()} onChange={(e) => toggle(t, e.target.checked)} />
            {t.title} <span className="text-sm">{time(t.start_time)}</span>
          </label>
        ))}
      </section>
      <Resource table="events" />
    </div>
  );
}
