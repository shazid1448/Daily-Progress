import { useState } from 'react';
import { api, errorText, KEY, today } from './api';
import { downloadReport } from './report';
import { downloadNotes } from './notesPdf';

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
  function reminders() {
    const tasks = JSON.parse(localStorage.getItem(KEY) || '{}').tracker?.filter((t) => t.start_time) ?? [];
    if (!tasks.length) return setMessage('Add a start time to a task first.');
    const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
    const events = tasks.flatMap((t) => {
      const title = t.title.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, ' ');
      const date = (t.start_date > today() ? t.start_date : today()).replaceAll('-', '');
      return ['BEGIN:VEVENT', `UID:task-${t.id}@daily-progress`, `DTSTAMP:${stamp}`, `DTSTART:${date}T${t.start_time.slice(0, 5).replace(':', '')}00`,
        'DURATION:PT15M', 'RRULE:FREQ=DAILY', `SUMMARY:${title}`, ...['-PT15M', 'PT0M'].flatMap((when) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, `TRIGGER:${when}`, 'END:VALARM']), 'END:VEVENT'];
    });
    const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daily Progress//EN', ...events, 'END:VCALENDAR'].join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
    link.download = 'daily-progress-reminders.ics';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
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
        <p>Download your full progress history as a PDF.</p>
        <button className="btn" onClick={() => downloadReport().catch((e) => setMessage(e.message))}>Download progress report</button>
      </div>
      <div className="card space-y-3">
        <p>Download all your notes as a PDF.</p>
        <button className="btn" onClick={() => downloadNotes().catch((e) => setMessage(e.message))}>Download notes</button>
      </div>
      <div className="card space-y-3">
        <p>Get a daily alert for each timed task through your phone’s calendar. Download again after you change tasks.</p>
        <button className="btn" onClick={reminders}>Add reminders to calendar</button>
      </div>
      <div className="card space-y-3">
        <p>Your data is stored only in this browser. Download a backup regularly.</p>
        <button className="btn" onClick={backup}>Download backup</button>
        <label className="block">Restore a backup<input className="input" type="file" accept=".json" onChange={restore} /></label>
      </div>
    </div>
  );
}
