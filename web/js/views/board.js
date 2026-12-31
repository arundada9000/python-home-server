// A bedsheet on the line that everyone can draw on. It is always 1600 x 1000, so it looks the same on every screen.
import { fill, h, iconBtn, saveAs, uid } from '../dom.js';
import { peg, windowFace } from '../art.js';
import { may } from '../api.js';
import { enter, live, on, others, send } from '../live.js';
import { buzz, feel, sound } from '../feel.js';
import { ask, menu, toast } from '../ui.js';
import { upload } from './uploads.js';
const W = 1600, H = 1000, INKS = ['#101a3a', '#2743d9', '#d8336d', '#0b7f63', '#ffb21a', '#b3452b'];
const mem = { tool: 'pen', color: INKS[1], size: 6 };
let strokes = []; const mine = [];

export function here(el) { const draw = () => fill(el, others().slice(0, 6).map(p => h('span', { 'data-tip': p.name }, windowFace(p.name, p.color, 34)))); draw(); return on('people', draw); }
function paint(c, s) {
  const p = s.points; c.save(); c.lineCap = c.lineJoin = 'round'; c.lineWidth = s.size; c.strokeStyle = s.color;
  if (s.tool === 'eraser') c.globalCompositeOperation = 'destination-out'; if (s.tool === 'marker') { c.globalAlpha = .35; c.lineCap = 'butt'; }
  c.beginPath(); const [a, z] = [p[0], p.at(-1)];
  if (s.tool === 'line') { c.moveTo(...a); c.lineTo(...z); } else if (s.tool === 'box') c.rect(Math.min(a[0], z[0]), Math.min(a[1], z[1]), Math.abs(z[0] - a[0]), Math.abs(z[1] - a[1]));
  else if (s.tool === 'oval') c.ellipse((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, Math.abs(z[0] - a[0]) / 2, Math.abs(z[1] - a[1]) / 2, 0, 0, 7);
  else { c.moveTo(...a); if (p.length === 1) c.lineTo(a[0] + .1, a[1]); for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); if (p.length > 1) c.lineTo(...z); }
  c.stroke(); c.restore();
}
export function board(el) {
  const base = h('canvas', { width: W, height: H, 'aria-label': 'Shared drawing', role: 'img' }), top = h('canvas', { width: W, height: H, 'aria-hidden': 'true' }), hands = h('div', { 'aria-hidden': 'true' });
  const pegs = [6, 35, 64, 93].map(x => { const p = peg(); p.style.left = `calc(${x}% - 7px)`; return p; }), cloth = h('div', { class: 'bedsheet' }, pegs, base, top, hands), people = h('div', { class: 'here' });
  const bc = base.getContext('2d'), tc = top.getContext('2d'), say = h('p', { role: 'status' });
  const tools = [['pen', 'Pen', 'P'], ['marker', 'Marker', 'M'], ['line', 'Line', 'L'], ['box', 'Box', 'B'], ['oval', 'Circle', 'C'], ['eraser', 'Eraser', 'E']];
  const bar = h('div', { class: 'inkbar', role: 'toolbar', 'aria-label': 'Drawing tools' });
  const drawBar = () => fill(bar, tools.map(([t, n, k]) => iconBtn(n, t, () => { mem.tool = t; drawBar(); feel('clip'); }, '', { 'aria-pressed': String(mem.tool === t), 'data-key': k })), h('span', { class: 'bar-gap' }),
    INKS.map(c => h('button', { type: 'button', class: 'dab', role: 'radio', 'aria-checked': String(mem.color === c), 'aria-label': `Ink ${INKS.indexOf(c) + 1}`, style: { '--c': c }, onclick: () => { mem.color = c; if (mem.tool === 'eraser') mem.tool = 'pen'; drawBar(); buzz(); } })), h('span', { class: 'bar-gap' }),
    iconBtn('Thickness', 'rows', e => menu(e.currentTarget, [[3, 'Fine'], [6, 'Normal'], [14, 'Thick'], [34, 'Very thick']].map(([v, label]) => ({ label, on: mem.size === v, run: () => { mem.size = v; } })), { title: 'Thickness' })), iconBtn('Undo my last stroke', 'undo', undo, '', { 'data-key': 'Ctrl Z' }));
  drawBar();
  const redraw = () => { bc.clearRect(0, 0, W, H); strokes.forEach(s => paint(bc, s)); };
  const state = () => { say.textContent = live.on ? (others().length ? 'Everyone here can draw on this sheet.' : 'Open this page on another device and draw together.') : 'The live line is down, so you can\'t draw right now. Reconnecting…'; cloth.style.opacity = live.on ? '' : '.5'; };
  const at = e => { const r = cloth.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * W * 10) / 10, Math.round((e.clientY - r.top) / r.height * H * 10) / 10]; };
  let cur = null, sent = 0;
  const shape = () => ['line', 'box', 'oval'].includes(cur.tool);
  cloth.addEventListener('pointerdown', e => { if (!live.on || e.button || cur) return; cloth.setPointerCapture(e.pointerId); cur = { id: uid(), tool: mem.tool, color: mem.color, size: mem.tool === 'eraser' ? mem.size * 5 : mem.tool === 'marker' ? mem.size * 4 : mem.size, points: [at(e)], pid: e.pointerId }; if (cur.size > 80) cur.size = 80; });
  cloth.addEventListener('pointermove', e => {
    const now = performance.now(); if (now - sent > 45 && live.on) { sent = now; const [x, y] = at(e); send({ type: 'cursor', x: x / W, y: y / H }); }
    if (!cur || e.pointerId !== cur.pid) return;
    for (const c of e.getCoalescedEvents?.() || [e]) { const p = at(c); if (shape()) cur.points[1] = p; else if (cur.points.length < 4000) cur.points.push(p); }
    tc.clearRect(0, 0, W, H); if (cur.tool === 'eraser') { redraw(); paint(bc, cur); } else paint(tc, cur);
  });
  const end = e => { if (!cur || e.pointerId !== cur.pid) return; const { pid, ...s } = cur; cur = null; tc.clearRect(0, 0, W, H); strokes.push(s); mine.push(s.id); redraw(); send({ type: 'stroke', stroke: s }); };
  cloth.addEventListener('pointerup', end); cloth.addEventListener('pointercancel', end);
  function undo() { const id = mine.pop(); if (!id) return toast('Nothing of yours left to undo'); strokes = strokes.filter(s => s.id !== id); redraw(); send({ type: 'unstroke', id }); feel('unclip'); }
  const clear = async () => { if (!strokes.length) return toast('The sheet is already clean'); if (!await ask({ title: 'Wash the whole sheet?', text: 'Everyone\'s drawing disappears, not only yours.', yes: 'Wash it', danger: true })) return; strokes = []; mine.length = 0; redraw(); send({ type: 'clear' }); feel('splash'); };
  const picture = cb => { const c = h('canvas', { width: W, height: H }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(base, 0, 0); c.toBlob(cb, 'image/png'); };
  const name = () => `Sheet ${new Date().toLocaleString('sv').replace(/:/g, '.')}.png`;
  const more = e => menu(e.currentTarget, [{ label: 'Download picture', icon: 'download', run: () => picture(b => { const u = URL.createObjectURL(b); saveAs(u, name()); setTimeout(() => URL.revokeObjectURL(u), 9000); }) }, may('upload') && { label: 'Hang it with the files', icon: 'files', run: () => picture(b => upload([new File([b], name(), { type: 'image/png' })], '')) }, '-', { label: 'Wash the sheet', icon: 'bucket', danger: true, run: clear }], { title: 'This sheet' });
  fill(el, h('div', { class: 'view-head' }, h('h1', {}, 'The sheet'), people, iconBtn('More', 'more', more), say), h('div', { class: 'sheetboard' }, cloth, bar));
  const cursors = new Map();
  const offs = [here(people), on('board', m => { strokes = m.strokes; redraw(); }), on('stroke', m => { strokes.push(m.stroke); paint(bc, m.stroke); }), on('unstroke', m => { strokes = strokes.filter(s => s.id !== m.id); redraw(); }), on('clear', m => { strokes = []; mine.length = 0; redraw(); sound.splash(); toast(`${m.name} washed the sheet`); }), on('state', state), on('people', state),
    on('cursor', m => { let c = cursors.get(m.id); if (!c) { c = { el: h('div', { class: 'hand', style: { '--c': m.color } }, peg(), h('span', {}, m.name)) }; cursors.set(m.id, c); hands.append(c.el); } c.el.style.transform = `translate(${m.x * cloth.clientWidth}px,${m.y * cloth.clientHeight}px)`; clearTimeout(c.t); c.t = setTimeout(() => { c.el.remove(); cursors.delete(m.id); }, 4000); })];
  enter('board'); state(); redraw();
  const keys = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); } else if (!e.ctrlKey && !e.metaKey && !e.target.closest('input,textarea') && !document.documentElement.classList.contains('has-layer')) { const t = tools.find(x => x[2].toLowerCase() === e.key.toLowerCase()); if (t) { mem.tool = t[0]; drawBar(); } } };
  document.addEventListener('keydown', keys);
  return () => { offs.forEach(f => f()); document.removeEventListener('keydown', keys); enter(''); };
}
