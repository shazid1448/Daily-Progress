import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import { api, errorText, today } from './api';
import { HoldButton, SearchExpand } from './ui';
import { time } from './tasks';

export default function Planner() {
  const [tasks, setTasks] = useState([]);
  const [editing, setEditing] = useState(useLocation().state?.edit ?? null);
  const [count, setCount] = useState(0);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const load = () => api.get('/tracker', { params: { month: today().slice(0, 7), today: today() } }).then((r) => setTasks(r.data.tasks));
  useEffect(() => { load().catch((e) => setError(errorText(e))); }, []);
  async function run(action) {
    try { await action(); await load(); setError(''); return true; }
    catch (e) { setError(errorText(e)); return false; }
  }
  async function save(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    if (await run(() => editing ? api.put(`/tracker/${editing.id}`, body) : api.post('/tracker', body))) {
      setEditing(null);
      setCount(count + 1);
    }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Tasks</h1>
      <form key={editing?.id ?? `new-${count}`} onSubmit={save} className="card flex flex-wrap items-end gap-3">
        <label className="grow text-sm">Task name<input className="input" name="title" maxLength={150} required defaultValue={editing?.title} placeholder="IELTS Reading" /></label>
        <label className="text-sm">Start date<input className="input" type="date" name="start_date" required defaultValue={editing?.start_date ?? today()} /></label>
        <label className="text-sm">Start time<input className="input" type="time" name="start_time" defaultValue={editing?.start_time?.slice(0, 5) ?? ''} /></label>
        <button className="btn">{editing ? 'Save changes' : 'Add task'}</button>
        {editing && <button type="button" onClick={() => setEditing(null)}>Cancel</button>}
      </form>
      {error && <p role="alert" className="text-red-500">{error}</p>}
      {tasks.length === 0 && <p>No tasks yet.</p>}
      <SearchExpand value={search} onChange={setSearch} />
      {tasks.filter((t) => t.title.toLowerCase().includes(search.toLowerCase())).map((t) => (
        <div key={t.id} className="card flex items-center gap-3">
          <p className="flex-1 break-words">{t.title} <span className="text-violet-600 dark:text-violet-300">{time(t.start_time)}</span></p>
          <button aria-label={`Edit ${t.title}`} onClick={() => setEditing(t)}><Pencil size={17} /></button>
          <HoldButton label={`delete ${t.title}`} onConfirm={() => run(() => api.delete(`/tracker/${t.id}`))}><Trash2 size={17} /></HoldButton>
        </div>
      ))}
    </div>
  );
}
