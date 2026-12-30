import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText, today } from './api';
import Picker from './Picker';
import { ProgressButton } from './ui';
import { readRoutine, KEY_NAME } from './gemini';

const read = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.split(',')[1]);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

export default function Routine() {
  const [tasks, setTasks] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [message, setMessage] = useState('');
  const [key, setKey] = useState(() => localStorage.getItem(KEY_NAME) || '');
  const changeKey = (e) => { setKey(e.target.value.trim()); localStorage.setItem(KEY_NAME, e.target.value.trim()); };

  async function analyze(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!key) return setMessage('Paste your Gemini API key first.');
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) return setMessage('Choose a PDF, JPG or PNG file.');
    if (file.size > 5 * 1024 * 1024) return setMessage('The file must be 5 MB or smaller.');
    setBusy(true); setTasks([]); setMessage('Reading your routine…');
    try {
      const data = await readRoutine(key, file.type, await read(file));
      setTasks(data.map((t, id) => ({ ...t, id, use: true })));
      setMessage(data.length ? 'Check the tasks, fix any mistakes, then add them.' : 'No routine tasks found in this file.');
    } catch (err) { setMessage(`AI request failed: ${err.message}`); }
    setBusy(false);
  }
  const change = (id, patch) => setTasks((list) => list.map((t) => t.id === id ? { ...t, ...patch } : t));

  async function add() {
    setBusy(true);
    try {
      const existing = (await api.get('/tracker', { params: { month: today().slice(0, 7), today: today() } })).data.tasks;
      const seen = new Set(existing.map((t) => `${t.title}|${t.start_time?.slice(0, 5) ?? ''}`));
      const chosen = tasks.filter((x) => x.use && x.title.trim());
      for (const [i, t] of chosen.entries()) {
        setProgress(Math.round(i / chosen.length * 100));
        await new Promise((r) => setTimeout(r, 60));
        if (!seen.has(`${t.title.trim()}|${t.start_time}`)) await api.post('/tracker', { title: t.title, start_time: t.start_time, start_date: today() });
      }
      setTasks([]); setMessage('Tasks added. They now appear every day in the Dashboard tracker.');
    } catch (err) { setMessage(errorText(err)); }
    setBusy(false);
    setProgress(null);
  }
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-semibold">Upload Routine</h1>
      <label className="card block">Gemini API key (saved only in this browser)
        <input className="input mt-2" type="password" autoComplete="off" value={key} onChange={changeKey} />
      </label>
      <label className="card block">Choose a PDF, JPG or PNG (up to 5 MB). The file is sent to Google’s Gemini AI to be read.
        <input className="input mt-3" type="file" accept=".pdf,.jpg,.jpeg,.png" disabled={busy} onChange={analyze} />
      </label>
      <p role="status">{message}</p>
      {tasks.length > 0 && <div className="card space-y-2">
        {tasks.map((t) => (
          <div key={t.id} className="flex items-center gap-2">
            <input type="checkbox" aria-label="Include" checked={t.use} onChange={(e) => change(t.id, { use: e.target.checked })} />
            <input className="input" aria-label="Task name" maxLength={150} value={t.title} onChange={(e) => change(t.id, { title: e.target.value })} />
            <div className="shrink-0"><Picker type="time" value={t.start_time} onChange={(v) => change(t.id, { start_time: v })} /></div>
          </div>
        ))}
        <ProgressButton progress={progress} onClick={add}>Add selected tasks</ProgressButton>
      </div>}
      <Link className="underline" to="/">Go to Dashboard</Link>
    </div>
  );
}
