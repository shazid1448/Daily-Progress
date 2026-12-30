import { useEffect, useState } from 'react';

export default function Clock({ name }) {
  const [time, setTime] = useState(new Date());
  useEffect(() => { const id = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(id); }, []);
  return (
    <div className="shrink-0 rounded-xl border border-white/30 bg-white/20 px-3 py-2 text-center md:mt-4 dark:bg-white/10">
      <p className="whitespace-nowrap text-xl font-bold tabular-nums">{time.toLocaleTimeString('en-US')}</p>
      <p className="whitespace-nowrap text-xs">{time.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</p>
      <p className="mt-1 break-words text-sm font-semibold">{name}</p>
      <p className="text-xs text-violet-700 dark:text-violet-200">You can do it!</p>
    </div>
  );
}
