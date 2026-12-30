import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, NavLink, Route, Routes, Navigate } from 'react-router-dom';
import { LayoutDashboard, CheckSquare, Repeat, BookOpen, Target, Calendar, NotebookPen, Settings as Cog, Moon } from 'lucide-react';
import { api } from './api';
import Dashboard from './Dashboard';
import Resource from './Resource';
import Settings from './Settings';
import Planner from './Planner';
import CalendarView from './CalendarView';
import Clock from './Clock';
import './index.css';

const pages = [
  ['/tasks', 'Tasks', CheckSquare, ['tasks', 'categories']],
  ['/habits', 'Habits', Repeat, ['habits', 'habit_logs']],
  ['/study', 'Study', BookOpen, ['study_sessions', 'subjects']],
  ['/goals', 'Goals', Target, ['goals', 'milestones']],
  ['/events', 'Events', Calendar, ['events']],
  ['/journal', 'Journal', NotebookPen, ['journal_entries']],
];

function App() {
  const [user, setUser] = useState(undefined);
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');
  const load = () => api.get('/auth/me').then((r) => setUser(r.data)).catch(() => setUser(null));
  useEffect(() => { load(); }, []);
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('theme', dark ? 'dark' : 'light'); }, [dark]);
  if (user === undefined) return <p className="p-8">Loading…</p>;
  if (!user) return <p className="p-8">Your saved data could not be read. Do not clear the browser data yet.</p>;
  const link = ({ isActive }) => `flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 ${isActive ? 'bg-gradient-to-r from-violet-500/50 to-sky-400/30 ring-1 ring-white/40 shadow-lg' : 'hover:bg-white/30 dark:hover:bg-white/10'}`;
  return (
    <div className="md:flex min-h-screen">
      <nav className="glass m-3 flex gap-1 overflow-x-auto p-3 md:mr-0 md:w-52 md:shrink-0 md:flex-col">
        <strong className="hidden md:block px-3 py-3 text-lg">Daily Progress</strong>
        {[['/', 'Dashboard', LayoutDashboard], ...pages, ['/settings', 'Settings', Cog]].map(([to, name, Icon]) => (
          <NavLink key={to} to={to} end className={link}><Icon size={18} />{name}</NavLink>
        ))}
        <button onClick={() => setDark(!dark)} className={link({})}><Moon size={18} />Theme</button>
        <Clock name={user.name} />
      </nav>
      <main className="flex-1 min-w-0 p-4 md:p-8">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/tasks" element={<Planner />} />
          <Route path="/events" element={<CalendarView />} />
          {pages.filter(([to]) => to !== '/tasks' && to !== '/events').map(([to, name, , tables]) => <Route key={to} path={to} element={<div key={to} className="space-y-10">{tables.map((t) => <Resource key={t} table={t} />)}</div>} />)}
          <Route path="/settings" element={<Settings user={user} reload={load} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
