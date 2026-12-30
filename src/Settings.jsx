import { useState } from 'react';
import { api, errorText, KEY, today } from './api';

export default function Settings({ user, reload }) {
  const [message, setMessage] = useState('');
  async function save(e) {
    e.preventDefault();
    try { await api.put('/auth/profile', Object.fromEntries(new FormData(e.target))); setMessage('Name saved'); reload(); }
    catch (err) { setMessage(errorText(err)); }
  }
  function backup() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([localStorage.getItem(KEY) || '{}'], { type: 'application/json' }));
    link.download = `daily-progress-${today()}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  }
  async function restore(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || !confirm('Replace all current data with this backup?')) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.tracker) || !Array.isArray(data.done)) throw new Error('not a backup');
      localStorage.setItem(KEY, JSON.stringify(data));
      window.location.reload();
    } catch { setMessage('That file is not a Daily Progress backup.'); }
  }
  return (
    <div className="max-w-md space-y-4">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <p role="status">{message}</p>
      <form className="card space-y-3" onSubmit={save}><input className="input" name="name" defaultValue={user.name} required /><button className="btn">Save name</button></form>
      <div className="card space-y-3">
        <p>Your data is stored only in this browser. Download a backup regularly.</p>
        <button className="btn" onClick={backup}>Download backup</button>
        <label className="block">Restore a backup<input className="input" type="file" accept=".json" onChange={restore} /></label>
      </div>
    </div>
  );
}
