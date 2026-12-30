// Local replacement for the backend: same paths as before, data kept in this browser.
import { resources } from './resources';

export const KEY = 'daily-progress-data';
export const errorText = (e) => e.response?.data?.message || 'Could not save or load your data';
export const today = () => new Date().toLocaleDateString('en-CA');
export const label = (s) => (s[0].toUpperCase() + s.slice(1)).replace(/_id$/, '').replaceAll('_', ' ');

const fail = (message) => { throw Object.assign(new Error(message), { response: { data: { message } } }); };
const load = () => ({ name: 'My Name', nextId: 1, tracker: [], done: [], tables: {}, ...JSON.parse(localStorage.getItem(KEY) || '{}') });
const shift = (date, n) => new Date(Date.parse(date) + n * 864e5).toISOString().slice(0, 10);

function progress(db, from, to) {
  let done = 0, all = 0;
  for (const t of db.tracker) {
    for (let d = t.start_date > from ? t.start_date : from; d <= to; d = shift(d, 1)) {
      all++;
      if (db.done.some((x) => x.task_id === t.id && x.completion_date === d)) done++;
    }
  }
  return all ? Math.round(done / all * 100) : 0;
}

function clean(table, body, rows, id) {
  const row = {};
  for (const f of resources[table]) {
    let v = body[f.name];
    if (f.type === 'check') v = v ? 1 : 0;
    if (v === '' || v === undefined || v === null) {
      if (f.required) fail(`${label(f.name)} is required`);
      v = null;
    } else if (f.type === 'ref' || f.type === 'num') v = Number(v);
    row[f.name] = v;
  }
  const unique = { habit_logs: ['habit_id', 'log_date'], journal_entries: ['entry_date'], categories: ['name'] }[table];
  if (unique && rows.some((r) => r.id !== id && unique.every((k) => r[k] === row[k]))) fail('That entry already exists');
  return row;
}

function remove(db, table, id) {
  db.tables[table] = (db.tables[table] || []).filter((r) => r.id !== id);
  for (const [child, fields] of Object.entries(resources)) {
    for (const f of fields.filter((x) => x.ref === table)) {
      for (const r of [...(db.tables[child] || [])].filter((x) => x[f.name] === id)) {
        if (f.required) remove(db, child, r.id);
        else r[f.name] = null;
      }
    }
  }
}

function handle(method, url, body = {}, params = {}) {
  const db = load();
  const [root, a, b, c] = url.split('/').filter(Boolean);
  const save = (result = {}) => { localStorage.setItem(KEY, JSON.stringify(db)); return result; };

  if (root === 'auth') {
    if (a === 'me') return { name: db.name };
    db.name = body.name.trim() || fail('Name is required');
    return save();
  }
  if (root === 'meta') return resources;
  if (root === 'data') {
    const rows = db.tables[a] || [];
    const id = Number(b);
    if (method === 'get') return [...rows].reverse();
    if (method === 'delete') { remove(db, a, id); return save(); }
    if (method === 'post') {
      const row = { id: db.nextId++, ...clean(a, body, rows) };
      db.tables[a] = [...rows, row];
      return save({ id: row.id });
    }
    db.tables[a] = rows.map((r) => r.id === id ? { id, ...clean(a, body, rows, id) } : r);
    return save();
  }
  // tracker
  const id = Number(a);
  if (method === 'get') {
    const { month, today: now } = params;
    return {
      tasks: [...db.tracker].sort((x, y) => (x.start_time || '99').localeCompare(y.start_time || '99')),
      done: db.done.filter((x) => x.completion_date.startsWith(month)),
      stats: { daily: progress(db, now, now), week: progress(db, shift(now, -6), now), month: progress(db, `${now.slice(0, 7)}-01`, now) },
    };
  }
  if (b === 'days') {
    db.done = db.done.filter((x) => !(x.task_id === id && x.completion_date === c));
    if (body.done) db.done.push({ task_id: id, completion_date: c });
    return save();
  }
  if (method === 'delete') {
    db.tracker = db.tracker.filter((t) => t.id !== id);
    db.done = db.done.filter((x) => x.task_id !== id);
    return save();
  }
  const title = String(body.title ?? '').trim();
  if (!title || !body.start_date) fail('Enter a task name and a start date');
  const task = { id: method === 'post' ? db.nextId++ : id, title, start_date: body.start_date, start_time: body.start_time || null };
  db.tracker = method === 'post' ? [...db.tracker, task] : db.tracker.map((t) => t.id === id ? task : t);
  return save({ id: task.id });
}

export const api = {
  get: async (url, options) => ({ data: handle('get', url, {}, options?.params) }),
  post: async (url, body) => ({ data: handle('post', url, body) }),
  put: async (url, body) => ({ data: handle('put', url, body) }),
  delete: async (url) => ({ data: handle('delete', url) }),
};
