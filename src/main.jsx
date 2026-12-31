import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, CheckSquare, BookOpen, Target, Calendar, NotebookPen, Settings as Cog, Upload } from 'lucide-react';
import { api } from './api';
import { Nav } from './ui';
import Dashboard from './Dashboard';
import Resource from './Resource';
import Settings from './Settings';
import Planner from './Planner';
import CalendarView from './CalendarView';
import Routine from './Routine';
import Clock from './Clock';
import Study from './Study';
import Goals from './Goals';
import Notes from './Notes';
import './index.css';

const items = [['/', 'Home', LayoutDashboard], ['/tasks', 'Tasks', CheckSquare], ['/events', 'Calendar', Calendar], ['/upload', 'Upload', Upload],
  ['/study', 'Study', BookOpen], ['/goals', 'Goals', Target], ['/notes', 'Notes', NotebookPen], ['/settings', 'Settings', Cog]];
const tables = { };

function App() {
  const { pathname } = useLocation();
  const [user, setUser] = useState(undefined);
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');
  const load = () => api.get('/auth/me').then((r) => setUser(r.data)).catch(() => setUser(null));
  useEffect(() => { load(); }, []);
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('theme', dark ? 'dark' : 'light'); }, [dark]);
  if (user === undefined) return null;
  if (!user) return <p className="p-8">Your saved data could not be read. Do not clear the browser data yet.</p>;
  return (
    <div className="min-h-dvh md:flex">
      <Nav items={items}>
        {/* 4. Toggle squash */}
        <button role="switch" aria-checked={dark} onClick={() => setDark(!dark)} className="flex w-full items-center justify-between px-3 py-3">Dark mode<span className="toggle"><span /></span></button>
        <Clock name={user.name} />
      </Nav>
      <main className="safe min-w-0 flex-1 p-3 md:p-5">
        <div key={pathname} className="page">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tasks" element={<Planner />} />
            <Route path="/events" element={<CalendarView />} />
            <Route path="/upload" element={<Routine />} />
            <Route path="/study" element={<Study />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/settings" element={<Settings user={user} reload={load} />} />
            {Object.entries(tables).map(([to, list]) => <Route key={to} path={to} element={<div key={to} className="space-y-10">{list.map((t) => <Resource key={t} table={t} />)}</div>} />)}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
