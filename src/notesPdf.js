import { KEY, today } from './api';

// Drawn on a canvas so that Bangla text is shaped correctly.
export async function downloadNotes() {
  const notes = JSON.parse(localStorage.getItem(KEY) || '{}').tables?.notes ?? [];
  if (!notes.length) throw new Error('There are no notes to download yet.');
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF();
  const canvas = Object.assign(document.createElement('canvas'), { width: 1240, height: 1754 });
  const ctx = canvas.getContext('2d');
  let y, pages = 0;
  const clear = () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1240, 1754); y = 110; };
  const flush = () => { if (pages++) pdf.addPage(); pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297); };
  function write(text, size = 26, bold = false, color = '#1e293b') {
    const font = `${bold ? 'bold ' : ''}${size}px "Segoe UI", "Nirmala UI", "Noto Sans Bengali", sans-serif`;
    const put = (line) => {
      if (y > 1660) { flush(); clear(); }
      ctx.font = font; ctx.fillStyle = color;
      ctx.fillText(line, 80, y);
      y += size * 1.6;
    };
    for (const paragraph of String(text).split('\n')) {
      let line = '';
      for (let word of paragraph.split(' ')) {
        ctx.font = font;
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width <= 1080) { line = next; continue; }
        if (line) put(line);
        ctx.font = font;
        // A single word wider than the page is cut into pieces.
        while (ctx.measureText(word).width > 1080) {
          let n = word.length;
          while (ctx.measureText(word.slice(0, n)).width > 1080) n--;
          put(word.slice(0, n));
          word = word.slice(n);
          ctx.font = font;
        }
        line = word;
      }
      put(line);
    }
  }
  clear();
  write('My Study Notes', 46, true);
  write(`Downloaded: ${today()}    Total: ${notes.length}`, 22);
  [...notes].sort((a, b) => (a.subject ?? '').localeCompare(b.subject ?? '') || b.pinned - a.pinned).forEach((n) => {
    y += 36;
    if (y > 1500) { flush(); clear(); }
    write(n.title, 32, true, '#6d28d9');
    write([n.tag, n.subject, n.updated].filter(Boolean).join('  ·  '), 20, false, '#64748b');
    write(n.body);
  });
  flush();
  pdf.save(`my-notes-${today()}.pdf`);
}
