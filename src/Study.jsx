import { useEffect, useRef, useState } from 'react';
import Resource from './Resource';

// Saved as timestamps, so it stays correct after changing page or locking the phone.
function useClock(key) {
  const [s, setS] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) || { base: 0, since: null }; }
    catch { return { base: 0, since: null }; }
  });
  const [now, setNow] = useState(Date.now());
  useEffect(() => { localStorage.setItem(key, JSON.stringify(s)); }, [s]);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(id); }, []);
  return {
    running: s.since !== null,
    elapsed: s.base + (s.since ? Math.max(0, now - s.since) : 0),
    start: () => { setNow(Date.now()); setS((o) => ({ base: o.base, since: Date.now() })); },
    pause: () => setS((o) => ({ base: o.base + (o.since ? Date.now() - o.since : 0), since: null })),
    reset: () => setS({ base: 0, since: null }),
  };
}
const show = (seconds) => [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');
const Face = ({ title, value, clock, onStart, children }) => (
  <div className="w-full shrink-0 snap-center space-y-4 p-4 text-center">
    <h2 className="font-semibold">{title}</h2>
    <p className="text-5xl font-bold tabular-nums sm:text-7xl">{value}</p>
    {children}
    <div className="flex justify-center gap-3">
      <button className="btn min-w-28" onClick={clock.running ? clock.pause : onStart}>{clock.running ? 'Pause' : 'Start'}</button>
      <button className="glass px-5" onClick={clock.reset}>Reset</button>
    </div>
  </div>
);

export default function Study() {
  const timer = useClock('study-timer');
  const watch = useClock('study-stopwatch');
  const [minutes, setMinutes] = useState(() => Number(localStorage.getItem('study-minutes')) || 25);
  const [page, setPage] = useState(0);
  const slider = useRef();
  const audio = useRef();
  const left = Math.max(0, Math.ceil((minutes * 60000 - timer.elapsed) / 1000));

  useEffect(() => {
    if (!timer.running || left > 0) return;
    timer.pause();
    navigator.vibrate?.([400, 200, 400]);
    const ctx = audio.current;
    if (!ctx) return;
    [0, 0.5, 1].forEach((at) => {
      const tone = ctx.createOscillator();
      tone.connect(ctx.destination);
      tone.frequency.value = 880;
      tone.start(ctx.currentTime + at);
      tone.stop(ctx.currentTime + at + 0.25);
    });
  }, [left, timer.running]);

  function startTimer() {
    // Sound must be unlocked by a tap, especially on iPhone.
    audio.current ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.current.resume();
    if (left === 0) timer.reset();
    timer.start();
  }
  function choose(value) {
    const next = Math.min(600, Math.max(1, Math.round(Number(value)) || 1));
    setMinutes(next);
    localStorage.setItem('study-minutes', next);
    timer.reset();
  }
  const go = (i) => slider.current.scrollTo({ left: i * slider.current.clientWidth, behavior: 'smooth' });

  return (
    <div className="space-y-8">
      <section className="card !p-0">
        <div className="flex justify-center gap-2 pt-3">
          {['Timer', 'Stopwatch'].map((name, i) => <button key={name} className={`rounded-full px-4 py-1.5 ${page === i ? 'bg-violet-500 text-white' : ''}`} onClick={() => go(i)}>{name}</button>)}
        </div>
        <div ref={slider} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" onScroll={(e) => setPage(Math.round(e.target.scrollLeft / e.target.clientWidth))}>
          <Face title={left === 0 ? 'Time’s up!' : 'Countdown'} value={show(left)} clock={timer} onStart={startTimer}>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {[25, 45, 60].map((n) => <button key={n} className={`glass px-3 py-1 ${minutes === n ? 'ring-2 ring-violet-400' : ''}`} onClick={() => choose(n)}>{n} min</button>)}
              <input key={minutes} className="input !w-20" type="number" inputMode="numeric" min={1} max={600} aria-label="Custom minutes" defaultValue={minutes} onBlur={(e) => Number(e.target.value) !== minutes && choose(e.target.value)} />
            </div>
          </Face>
          <Face title="Stopwatch" value={show(Math.floor(watch.elapsed / 1000))} clock={watch} onStart={watch.start} />
        </div>
      </section>
      <Resource table="subjects" />
    </div>
  );
}
