import { KEY, today } from './api';

// Pages are drawn on a canvas so that Bangla text is shaped correctly by the browser.
export async function downloadReport() {
  const db = JSON.parse(localStorage.getItem(KEY) || '{}');
  const tasks = db.tracker ?? [], done = db.done ?? [], tables = db.tables ?? {};
  if (!tasks.length && !tables.habits?.length && !tables.study_sessions?.length) throw new Error('There is no progress to report yet.');
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF();
  const canvas = Object.assign(document.createElement('canvas'), { width: 1240, height: 1754 });
  const ctx = canvas.getContext('2d');
  let y, pages = 0;
  const clear = () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1240, 1754); y = 110; };
  const flush = () => { if (pages++) pdf.addPage(); pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297); };
  const fit = (text, width) => { let s = String(text); if (ctx.measureText(s).width <= width) return s; while (ctx.measureText(`${s}…`).width > width) s = s.slice(0, -1); return `${s}…`; };
  function row(cells, { size = 24, bold = false, color = '#1e293b' } = {}) {
    if (y > 1660) { flush(); clear(); }
    ctx.font = `${bold ? 'bold ' : ''}${size}px "Segoe UI", "Nirmala UI", "Noto Sans Bengali", sans-serif`;
    ctx.fillStyle = color;
    const widths = cells.length === 1 ? [1080] : [620, 250, 210];
    let x = 80;
    cells.forEach((c, i) => { ctx.fillText(fit(c, widths[i] - 20), x, y); x += widths[i]; });
    y += size * 1.7;
  }
  const heading = (text) => { y += 24; if (y > 1560) { flush(); clear(); } row([text], { size: 32, bold: true, color: '#6d28d9' }); };
  const percent = (a, b) => `${b ? Math.round((a / b) * 100) : 0}%`;

  const history = [];
  const ticked = new Set(done.map((d) => `${d.task_id}|${d.completion_date}`));
  const totals = new Map(tasks.map((t) => [t.id, { done: 0, all: 0 }]));
  const first = tasks.map((t) => t.start_date).sort()[0];
  for (let d = first; d && d <= today(); d = new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10)) {
    const active = tasks.filter((t) => t.start_date <= d);
    let count = 0;
    for (const t of active) {
      const total = totals.get(t.id);
      total.all++;
      if (ticked.has(`${t.id}|${d}`)) { total.done++; count++; }
    }
    history.push([d, `${count}/${active.length}`, percent(count, active.length)]);
  }
  const sum = [...totals.values()].reduce((a, t) => ({ done: a.done + t.done, all: a.all + t.all }), { done: 0, all: 0 });

  clear();
  row(['Daily Progress Report'], { size: 46, bold: true });
  row([`Name: ${db.name ?? 'My Name'}    Date: ${today()}`]);
  row([`Overall: ${sum.done} of ${sum.all} task days completed (${percent(sum.done, sum.all)})`], { bold: true });
  heading('Tasks');
  row(['Task', 'Days done', 'Progress'], { bold: true });
  tasks.forEach((t) => { const x = totals.get(t.id); row([t.title, `${x.done}/${x.all}`, percent(x.done, x.all)]); });
  heading('Daily history');
  row(['Date', 'Tasks done', 'Progress'], { bold: true });
  history.reverse().forEach((h) => row(h));
  if (tables.habits?.length) {
    heading('Habits');
    tables.habits.forEach((h) => row([h.name, `${(tables.habit_logs ?? []).filter((l) => l.habit_id === h.id).length} days`]));
  }
  if (tables.subjects?.length) {
    heading('Study time');
    tables.subjects.forEach((s) => {
      const minutes = (tables.study_sessions ?? []).filter((x) => x.subject_id === s.id).reduce((a, x) => a + x.minutes, 0);
      row([s.name, `${(minutes / 60).toFixed(1)} hours`]);
    });
  }
  flush();
  pdf.save(`progress-report-${today()}.pdf`);
}
