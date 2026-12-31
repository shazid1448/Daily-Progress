import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Search, MoreHorizontal } from 'lucide-react';

// 9. Hold to confirm
export function HoldButton({ onConfirm, label, children }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef();
  const start = () => { clearTimeout(timer.current); setHolding(true); timer.current = setTimeout(() => { setHolding(false); onConfirm(); }, 900); };
  const stop = () => { clearTimeout(timer.current); setHolding(false); };
  useEffect(() => stop, []);
  return (
    <button type="button" aria-label={`Hold to ${label}`} title="Press and hold to delete" className={`hold ${holding ? 'holding' : ''}`}
      onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => e.key === 'Enter' && !e.repeat && start()} onKeyUp={stop}>{children}</button>
  );
}
// 1. Search expand
export function SearchExpand({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const input = useRef();
  return (
    <div className={`glass flex items-center overflow-hidden !rounded-full transition-all duration-300 ${open ? 'w-full sm:w-72' : 'w-11'}`}>
      <button type="button" aria-label="Search" className="grid size-11 shrink-0 place-content-center" onClick={() => { setOpen(true); input.current.focus(); }}><Search size={18} /></button>
      <input ref={input} className="min-w-0 flex-1 bg-transparent pr-3 outline-none" tabIndex={open ? 0 : -1} aria-label="Search tasks" placeholder="Search tasks" value={value}
        onChange={(e) => onChange(e.target.value)} onBlur={() => !value && setOpen(false)} />
    </div>
  );
}
// 2. Skeleton handoff
export const Skeleton = () => (
  <div className="space-y-4" aria-label="Loading"><div className="grid gap-4 lg:grid-cols-3">{[1, 2, 3].map((i) => <div key={i} className="glass h-52 animate-pulse" />)}</div><div className="glass h-64 animate-pulse" /></div>
);
// 7. Button to progress
export function ProgressButton({ progress, children, ...props }) {
  const busy = progress !== null;
  return (
    <button {...props} disabled={busy} className="btn relative w-full overflow-hidden">
      {busy && <span className="absolute inset-y-0 left-0 bg-white/30 transition-all" style={{ width: `${progress}%` }} />}
      <span className="relative">{busy ? `${progress}%` : children}</span>
    </button>
  );
}
// 3. Tab pill glide (laptop sidebar, phone bottom bar) and 5. Origin-aware menu
export function Nav({ items, children }) {
  const { pathname } = useLocation();
  const box = useRef();
  const [pill, setPill] = useState(null);
  const [menu, setMenu] = useState(false);
  const [drag, setDrag] = useState(null);
  const press = useRef(null);
  const dragged = useRef(false);
  const navigate = useNavigate();
  // Phone only: drag the glass bubble along the tab bar and let go on a tab.
  const down = (e) => { dragged.current = false; if (window.innerWidth < 768 && pill) press.current = { from: e.clientX, last: e.clientX }; };
  const move = (e) => {
    const p = press.current;
    if (!p || (!dragged.current && Math.abs(e.clientX - p.from) < 8)) return;
    dragged.current = true;
    box.current.setPointerCapture(e.pointerId);
    const r = box.current.getBoundingClientRect();
    const slot = r.width / 5;
    setDrag({ left: Math.min(r.width - slot, Math.max(0, e.clientX - r.left - slot / 2)), width: slot, stretch: Math.min(.35, Math.abs(e.clientX - p.last) / 40) });
    p.last = e.clientX;
  };
  const up = (e) => {
    press.current = null;
    setDrag(null);
    if (!dragged.current || e.type === 'pointercancel') return;
    const r = box.current.getBoundingClientRect();
    const i = Math.min(4, Math.max(0, Math.floor((e.clientX - r.left) / (r.width / 5))));
    if (i === 4) setMenu(true);
    else navigate(items[i][0]);
  };
  useLayoutEffect(() => {
    const place = () => {
      const a = box.current.querySelector('[aria-current="page"]');
      const target = a?.offsetParent ? a : box.current.querySelector('[aria-expanded]');
      setPill(target?.offsetParent ? { top: target.offsetTop, left: target.offsetLeft, width: target.offsetWidth, height: target.offsetHeight } : null);
    };
    place();
    setMenu(false);
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [pathname]);
  const link = ([to, name, Icon], i) => (
    <NavLink key={to} to={to} end draggable={false} className={`relative flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11px] md:flex-row md:gap-3 md:px-3 md:text-base ${i > 3 ? 'max-md:hidden' : 'max-md:flex-1'}`}>
      <Icon size={19} />{name}
    </NavLink>
  );
  return (
    <nav className="glass bottom-nav z-30 flex p-2 md:sticky md:top-3 md:m-3 md:mr-0 md:h-fit md:w-56 md:shrink-0 md:flex-col md:p-3">
      <strong className="mb-3 hidden px-3 py-2 text-lg md:block">Daily Progress</strong>
      <div ref={box} className="tabs relative flex w-full md:flex-col" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onClickCapture={(e) => { if (dragged.current) { e.preventDefault(); e.stopPropagation(); dragged.current = false; } }}>
        {pill && <span className={`pill ${drag ? 'dragging' : ''}`} style={drag ? { ...pill, left: drag.left, width: drag.width, transform: `scale(${1.2 + drag.stretch}, ${1.3 - drag.stretch / 2})` } : pill} />}
        {items.map(link)}
        <button className="relative flex flex-1 flex-col items-center gap-1 py-2 text-[11px] md:hidden" aria-expanded={menu} onClick={() => setMenu(!menu)}><MoreHorizontal size={19} />More</button>
      </div>
      <div className={`menu glass md:!hidden ${menu ? 'open' : ''}`}>
        {items.slice(4).map(([to, name, Icon]) => <NavLink key={to} to={to} onClick={() => setMenu(false)} className="flex items-center gap-3 px-3 py-2.5"><Icon size={18} />{name}</NavLink>)}
        {children}
      </div>
      <div className="hidden md:block">{children}</div>
    </nav>
  );
}
