import { useRef, useState } from 'react';
import { CalendarDays, Clock3, ChevronLeft, ChevronRight } from 'lucide-react';
import { today } from './api';
import { time } from './tasks';

const pad = (n) => String(n).padStart(2, '0');
const chip = (on) => `rounded-lg py-2 ${on ? 'bg-violet-500 text-white shadow-lg' : 'hover:bg-violet-400/25'}`;

export default function Picker({ type, name, value, defaultValue = '', onChange }) {
  const [own, setOwn] = useState(defaultValue);
  const current = (value ?? own).slice(0, type === 'time' ? 5 : 10);
  const [month, setMonth] = useState('');
  const dialog = useRef();
  const set = (v) => { setOwn(v); onChange?.(v); };
  const [y, m] = (month || current || today()).split('-').map(Number);
  const move = (n) => { const d = new Date(y, m - 1 + n, 1); setMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); };
  const [h, min] = (current || '08:00').split(':').map(Number);
  const setTime = (hour, minute) => set(`${pad(hour)}:${pad((minute + 60) % 60)}`);
  const Icon = type === 'date' ? CalendarDays : Clock3;
  const text = !current ? `Select ${type}` : type === 'time' ? time(current) : new Date(`${current}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <>
      <button type="button" className="input flex min-w-36 items-center justify-between gap-2 text-left" onClick={() => { setMonth(''); dialog.current.showModal(); }}>
        <span className={current ? '' : 'opacity-60'}>{text}</span><Icon size={18} />
      </button>
      <input type="hidden" name={name} value={current} />
      <dialog ref={dialog} className="picker" onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (e.target === dialog.current) dialog.current.close(); }}>
        <div className="space-y-3 p-4">
          {type === 'date' ? <>
            <div className="flex items-center justify-between font-semibold">
              <button type="button" aria-label="Previous month" className="p-2" onClick={() => move(-1)}><ChevronLeft /></button>
              {new Date(y, m - 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
              <button type="button" aria-label="Next month" className="p-2" onClick={() => move(1)}><ChevronRight /></button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-sm">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <b key={i} className="opacity-60">{d}</b>)}
              {[...Array(new Date(y, m - 1, 1).getDay())].map((_, i) => <span key={`b${i}`} />)}
              {[...Array(new Date(y, m, 0).getDate())].map((_, i) => {
                const d = `${y}-${pad(m)}-${pad(i + 1)}`;
                return <button type="button" key={d} className={`${chip(d === current)} ${d === today() ? 'ring-1 ring-violet-400' : ''}`} onClick={() => { set(d); dialog.current.close(); }}>{i + 1}</button>;
              })}
            </div>
          </> : <>
            <p className="text-center text-3xl font-bold tabular-nums">{time(`${pad(h)}:${pad(min)}`)}</p>
            <div className="grid grid-cols-6 gap-1">{[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => <button type="button" key={n} className={chip(h % 12 === n % 12)} onClick={() => setTime((n % 12) + (h >= 12 ? 12 : 0), min)}>{n}</button>)}</div>
            <p className="text-sm opacity-60">Minutes</p>
            <div className="grid grid-cols-6 gap-1">{[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((n) => <button type="button" key={n} className={chip(min === n)} onClick={() => setTime(h, n)}>{pad(n)}</button>)}</div>
            <div className="grid grid-cols-4 gap-2">
              <button type="button" className={chip(false)} onClick={() => setTime(h, min - 1)}>−1 min</button>
              <button type="button" className={chip(false)} onClick={() => setTime(h, min + 1)}>+1 min</button>
              <button type="button" className={chip(h < 12)} onClick={() => setTime(h % 12, min)}>AM</button>
              <button type="button" className={chip(h >= 12)} onClick={() => setTime((h % 12) + 12, min)}>PM</button>
            </div>
          </>}
          <div className="flex justify-between">
            <button type="button" className="px-3" onClick={() => { set(''); dialog.current.close(); }}>Clear</button>
            <button type="button" className="btn" onClick={() => { if (type === 'time' && !current) setTime(h, min); dialog.current.close(); }}>Done</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
