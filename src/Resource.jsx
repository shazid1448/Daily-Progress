import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { api, errorText, label, today } from './api';
import Picker from './Picker';
import { HoldButton } from './ui';
export default function Resource({ table }) {
  const [fields, setFields] = useState([]);
  const [rows, setRows] = useState([]);
  const [refs, setRefs] = useState({});
  const [form, setForm] = useState({});
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  async function load() {
    try {
      const meta = (await api.get('/meta')).data[table];
      const lists = await Promise.all(meta.filter((f) => f.ref).map(async (f) => [f.name, (await api.get(`/data/${f.ref}`)).data]));
      setRefs(Object.fromEntries(lists));
      setRows((await api.get(`/data/${table}`)).data);
      setFields(meta);
    } catch (e) { setError(errorText(e)); }
  }
  useEffect(() => { load(); }, []);
  const blank = () => Object.fromEntries(fields.map((f) => [f.name, f.type === 'date' && f.required ? today() : f.options?.[0] ?? '']));
  const values = { ...blank(), ...form };
  async function run(action) {
    try { await action(); setError(''); setForm({}); await load(); } catch (e) { setError(errorText(e)); }
  }
  const save = (e) => { e.preventDefault(); run(() => form.id ? api.put(`/data/${table}/${form.id}`, values) : api.post(`/data/${table}`, values)); };
  const show = (f, v) => f.ref ? refs[f.name]?.find((r) => r.id === v)?.[f.ref === 'goals' ? 'title' : 'name'] : f.type === 'check' ? (v ? 'Yes' : 'No') : v;
  const shown = rows.filter((r) => fields.some((f) => String(show(f, r[f.name]) ?? '').toLowerCase().includes(search.toLowerCase())));
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-semibold">{label(table)}</h2>
      <form onSubmit={save} className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((f) => {
          const props = { className: 'input', required: f.required, value: values[f.name] ?? '', onChange: (e) => setForm({ ...form, [f.name]: e.target.value }) };
          return <label key={f.name} className="text-sm">{label(f.name)}
            {f.options ? <select {...props}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
              : f.ref ? <select {...props}><option value="">Choose…</option>{refs[f.name]?.map((r) => <option key={r.id} value={r.id}>{r.name || r.title}</option>)}</select>
              : f.type === 'long' ? <textarea {...props} />
              : f.type === 'check' ? <input type="checkbox" className="ml-2" checked={!!values[f.name]} onChange={(e) => setForm({ ...form, [f.name]: e.target.checked })} />
              : f.type === 'date' || f.type === 'time' ? <Picker type={f.type} name={f.name} value={values[f.name] ?? ''} onChange={(v) => setForm((old) => ({ ...old, [f.name]: v }))} />
              : <input {...props} type={f.type === 'num' ? 'number' : 'text'} min={0} />}
          </label>;
        })}
        <div className="flex gap-2 items-end"><button className="btn">{form.id ? 'Save changes' : 'Add'}</button>{form.id && <button type="button" onClick={() => setForm({})}>Cancel</button>}</div>
      </form>
      {error && <p className="text-red-500">{error}</p>}
      <input className="input max-w-xs" placeholder="Search or filter" value={search} onChange={(e) => setSearch(e.target.value)} />
      {shown.length === 0 && <p className="text-slate-500">Nothing to show yet.</p>}
      {shown.map((r) => (
        <article key={r.id} className="card flex gap-3">
          <dl className="flex flex-1 flex-wrap gap-x-6 gap-y-1">{fields.map((f) => <div key={f.name}><dt className="text-xs text-slate-500">{label(f.name)}</dt><dd className="whitespace-pre-wrap break-words">{show(f, r[f.name]) ?? 'None'}</dd></div>)}</dl>
          <button aria-label="Edit" onClick={() => setForm(r)}><Pencil size={17} /></button>
          <HoldButton label="delete" onConfirm={() => run(() => api.delete(`/data/${table}/${r.id}`))}><Trash2 size={17} /></HoldButton>
        </article>
      ))}
    </section>
  );
}
