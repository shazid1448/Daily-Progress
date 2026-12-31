import { useEffect, useState } from 'react';
import { Pencil, Trash2, Pin } from 'lucide-react';
import { api, errorText, today } from './api';
import { HoldButton } from './ui';

const types = ['Note', 'Important', 'Formula', 'Vocabulary', 'Question', 'Exam'];

export default function Notes() {
  const [notes, setNotes] = useState([]);
  const [editing, setEditing] = useState(null);
  const [count, setCount] = useState(0);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('All');
  const [error, setError] = useState('');
  const load = () => api.get('/data/notes').then((r) => setNotes(r.data));
  useEffect(() => { load().catch((e) => setError(errorText(e))); }, []);
  async function run(action) {
    try { await action(); await load(); setError(''); return true; }
    catch (e) { setError(errorText(e)); return false; }
  }
  async function save(e) {
    e.preventDefault();
    const body = { ...Object.fromEntries(new FormData(e.target)), updated: today(), pinned: editing?.pinned };
    if (await run(() => editing ? api.put(`/data/notes/${editing.id}`, body) : api.post('/data/notes', body))) {
      setEditing(null);
      setCount(count + 1);
    }
  }
  const edit = (n) => { setEditing(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const subjects = [...new Set(notes.map((n) => n.subject).filter(Boolean))];
  const shown = notes
    .filter((n) => (type === 'All' || n.tag === type) && `${n.title} ${n.subject ?? ''} ${n.body}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.pinned - a.pinned);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Notes</h1>
      <form key={editing?.id ?? `new-${count}`} onSubmit={save} className="card space-y-3">
        <input className="input font-semibold" name="title" required maxLength={150} aria-label="Title" placeholder="Title" defaultValue={editing?.title} />
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input" name="subject" maxLength={60} list="subjects" aria-label="Subject" placeholder="Subject (IELTS, Math…)" defaultValue={editing?.subject ?? ''} />
          <datalist id="subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
          <select className="input" name="tag" aria-label="Type" defaultValue={editing?.tag ?? 'Note'}>{types.map((t) => <option key={t}>{t}</option>)}</select>
        </div>
        <textarea className="input min-h-40" name="body" required aria-label="Note" placeholder="Write your note here" defaultValue={editing?.body} />
        <div className="flex gap-3">
          <button className="btn">{editing ? 'Save changes' : 'Save note'}</button>
          {editing && <button type="button" onClick={() => setEditing(null)}>Cancel</button>}
        </div>
      </form>
      {error && <p role="alert" className="text-red-500">{error}</p>}
      <input className="input" aria-label="Search notes" placeholder="Search notes" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="flex gap-2 overflow-x-auto pb-1">
        {['All', ...types].map((t) => <button key={t} className={`glass shrink-0 px-4 py-1.5 ${type === t ? 'ring-2 ring-violet-400' : ''}`} onClick={() => setType(t)}>{t}</button>)}
      </div>
      {shown.length === 0 && <p>No notes to show.</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {shown.map((n) => (
          <article key={n.id} className="card space-y-2">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <h2 className="break-words font-semibold">{n.title}</h2>
                <p className="text-xs opacity-70">{[n.tag, n.subject, n.updated].filter(Boolean).join(' · ')}</p>
              </div>
              <button aria-label={n.pinned ? 'Unpin' : 'Pin'} className="p-2" onClick={() => run(() => api.put(`/data/notes/${n.id}`, { ...n, pinned: !n.pinned }))}><Pin size={17} fill={n.pinned ? 'currentColor' : 'none'} /></button>
              <button aria-label="Edit" className="p-2" onClick={() => edit(n)}><Pencil size={17} /></button>
              <HoldButton label={`delete ${n.title}`} onConfirm={() => run(() => api.delete(`/data/notes/${n.id}`))}><Trash2 size={17} /></HoldButton>
            </div>
            <p className="whitespace-pre-wrap break-words">{n.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
