// Shared chores with reminders. Peg one when it is done.
import { btn, fill, h, icon, iconBtn, uid } from '../dom.js';
import { scenes } from '../art.js';
import { get, may, post } from '../api.js';
import { on } from '../live.js';
import { soap } from '../motion.js';
import { buzz, feel, sound } from '../feel.js';
import { ask, menu, nothing, oops, segments, sheet, toast } from '../ui.js';

let rows = [], show = 'todo', draw = () => {};
const rung = new Set(JSON.parse(localStorage.getItem('sajilo.rung') || '[]'));
const change = async body => { try { rows = await post('/api/chores', body); draw(); return true; } catch (e) { oops(e); refresh(); return false; } };
const refresh = async () => { try { rows = await get('/api/chores'); draw(); } catch { /* the red banner already says so */ } };
export const loadChores = refresh;
on('chores', refresh);

const when = ts => { const d = new Date(ts * 1000), t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), day = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return `${{ 0: 'Today', 1: 'Tomorrow', '-1': 'Yesterday' }[day] || d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}, ${t}`; };
// Ring for chores that are due, even on another page of the app.
setInterval(() => {
  const now = Date.now() / 1000;
  for (const r of rows) if (!r.done && r.due && r.due <= now && now - r.due < 3600 && !rung.has(r.id + r.due)) {
    rung.add(r.id + r.due); localStorage.setItem('sajilo.rung', JSON.stringify([...rung].slice(-80)));
    sound.bell(); buzz('done'); toast(`Time for: ${r.text}`, { action: 'Done', run: () => change({ op: 'edit', id: r.id, done: true }), ms: 30000 });
    if (document.hidden && window.Notification?.permission === 'granted') navigator.serviceWorker?.ready.then(s => s.showNotification('SajiloCloud', { body: r.text, icon: '/icons/icon-192.png', tag: r.id })).catch(() => {});
  }
}, 5000);

function wheel(start) {
  const col = (items, at) => { const u = h('ul', { tabIndex: 0 }, items.map(([, t]) => h('li', {}, t))); u.onclick = e => { const i = [...u.children].indexOf(e.target); if (i >= 0) u.scrollTo({ top: i * 40, behavior: 'smooth' }); }; let was = at; u.onscroll = () => { const i = Math.round(u.scrollTop / 40); if (i !== was) { was = i; buzz(); } }; setTimeout(() => { u.scrollTop = at * 40; }); u.value_ = () => items[Math.max(0, Math.min(items.length - 1, Math.round(u.scrollTop / 40)))][0]; return u; };
  const days = Array.from({ length: 60 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return [d.getTime(), i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })]; });
  const d0 = new Date(start), di = Math.max(0, days.findIndex(x => x[0] === new Date(d0).setHours(0, 0, 0, 0)));
  const a = col(days, di), b = col(Array.from({ length: 24 }, (_, i) => [i, new Date(2000, 0, 1, i).toLocaleTimeString([], { hour: 'numeric' })]), d0.getHours()), c = col(Array.from({ length: 12 }, (_, i) => [i * 5, String(i * 5).padStart(2, '0')]), Math.floor(d0.getMinutes() / 5));
  a.setAttribute('aria-label', 'Day'); b.setAttribute('aria-label', 'Hour'); c.setAttribute('aria-label', 'Minute');
  const el = h('div', { class: 'wheel' }, a, b, c); el.get = () => { const d = new Date(a.value_()); d.setHours(b.value_(), c.value_()); return d.getTime(); }; return el;
}
function remind(r, at) {
  const set = ms => { change({ op: 'edit', id: r.id, due: ms ? Math.round(ms / 1000) : null }); if (ms) { feel('clip', 'clip'); if (window.Notification?.permission === 'default' && isSecureContext) Notification.requestPermission(); } };
  const at_ = (days, hr) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hr, 0, 0, 0); return d.getTime(); };
  menu(at, [{ label: 'In 10 minutes', icon: 'bell', run: () => set(Date.now() + 6e5) }, { label: 'In an hour', icon: 'bell', run: () => set(Date.now() + 36e5) }, new Date().getHours() < 19 && { label: 'This evening at 7', icon: 'moon', run: () => set(at_(0, 19)) }, { label: 'Tomorrow at 8', icon: 'sun', run: () => set(at_(1, 8)) },
    { label: 'Pick a time…', icon: 'clock', run: () => { const w = wheel(r.due && r.due * 1000 > Date.now() ? r.due * 1000 : Date.now() + 36e5); const s = sheet({ title: 'Remind everyone', body: [h('p', {}, r.text), w], actions: [btn('Set reminder', 'bell', () => { s.close(); set(w.get()); }, 'main')] }); } }, r.due && { label: 'No reminder', icon: 'x', danger: true, run: () => set(null) }], { title: 'Ring the bell' });
}
export function chores(el) {
  const input = h('input', { class: 'field', placeholder: 'Buy milk', maxlength: 300, 'aria-label': 'New chore', enterkeyhint: 'done' }), list = h('ul', { class: 'chores' }), holder = h('div', {});
  let fresh = '';
  const put = async () => { const text = input.value.trim(); if (!text) { input.focus(); return; } const id = uid(); fresh = id; input.value = ''; feel('clip', 'clip'); show = 'todo'; if (!await change({ op: 'add', id, text })) input.value = text; input.focus(); };
  input.addEventListener('keydown', e => e.key === 'Enter' && put());
  const row = r => {
    const can = may('edit'), flip = () => { if (!can) return; if (!r.done) soap(li.querySelector('.pegbox'), 8); feel(r.done ? 'unclip' : 'landed', 'clip'); change({ op: 'edit', id: r.id, done: !r.done }); }, drop = async () => { if (await change({ op: 'remove', id: r.id })) { feel('splash'); toast('Chore removed', { action: 'Undo', run: () => change({ op: 'add', id: r.id, text: r.text, due: r.due, who: r.who, done: r.done }) }); } };
    const late = r.due && !r.done && r.due < Date.now() / 1000;
    const li = h('li', { class: `chore ${r.done ? 'done' : ''} ${fresh === r.id ? 'fresh' : ''}` }, h('button', { type: 'button', class: 'pegbox', role: 'checkbox', 'aria-checked': String(r.done), 'aria-label': r.text, disabled: !can, onclick: flip }, h('i', {}, icon('check', 18))),
      h('div', { class: 'text' }, h('span', {}, r.text), h('small', {}, r.done ? `Done by ${r.done_by || 'someone'}` : `From ${r.by}`, r.due && !r.done && h('span', { class: late ? 'late' : '' }, ` · ${late ? 'Was due' : 'Rings'} ${when(r.due)}`))),
      can && !r.done && iconBtn('Remind', 'bell', e => remind(r, e.currentTarget)), can && iconBtn('More', 'more', e => menu(e.currentTarget, [{ label: 'Edit', icon: 'edit', run: async () => { const t = await ask({ title: 'Edit chore', input: { value: r.text, max: 300 }, yes: 'Save' }); if (t) change({ op: 'edit', id: r.id, text: t }); } }, { label: 'Remove', icon: 'bucket', danger: true, run: drop }], { title: r.text })));
    let x0 = null, d = 0;
    li.addEventListener('pointerdown', e => { if (can && e.pointerType !== 'mouse' && !e.target.closest('button')) { x0 = e.clientX; d = 0; } });
    li.addEventListener('pointermove', e => { if (x0 === null) return; d = e.clientX - x0; if (Math.abs(d) > 12) li.style.transform = `translateX(${d}px) rotate(${d / 60}deg)`; });
    const end = () => { if (x0 === null) return; x0 = null; li.style.transform = ''; if (d > 90) flip(); else if (d < -90) drop(); }; li.addEventListener('pointerup', end); li.addEventListener('pointercancel', () => { x0 = null; li.style.transform = ''; });
    return li;
  };
  const pick = segments('Show', [['todo', 'To do'], ['done', 'Done'], ['all', 'All']], show, v => { show = v; draw(); });
  draw = () => {
    const seen = rows.filter(r => show === 'all' || r.done === (show === 'done'));
    if (seen.length) { fill(list, seen.map(row)); fill(holder, list); } else fill(holder, nothing(scenes.empty(), rows.length && show === 'todo' ? 'All pegged up' : 'Nothing here', show === 'todo' ? (rows.length ? 'Every chore is done. Go sit in the sun.' : 'Add the first chore. Everyone on this Wi-Fi sees it.') : 'Finished chores gather here.'));
    fresh = '';
  };
  const old = (() => { try { return JSON.parse(localStorage.getItem('nexus_v6_tasks') || '[]').filter(t => (t.title || t.text || t.name) && !t.completed && !t.done); } catch { return []; } })();
  const bring = async () => { for (const t of old) await post('/api/chores', { op: 'add', id: uid(), text: String(t.title || t.text || t.name) }).catch(oops); localStorage.setItem('nexus_v6_tasks_moved', '1'); hint?.remove(); refresh(); feel('landed'); };
  const hint = old.length && !localStorage.getItem('nexus_v6_tasks_moved') && may('edit') ? h('div', { class: 'hint row', style: { 'margin-bottom': '1rem', 'max-width': '46rem' } }, h('p', { class: 'grow' }, `This device has ${old.length} tasks from the old To-do page.`), btn('Bring them here', 'move', bring)) : null;
  fill(el, h('div', { class: 'view-head' }, h('h1', {}, 'Chores'), pick, iconBtn('Clear finished ones', 'bucket', async () => { const n = rows.filter(r => r.done).length; if (!n) return toast('Nothing finished yet'); if (await ask({ title: `Clear ${n} finished?`, text: 'They disappear for everyone.', yes: 'Clear', danger: true })) { change({ op: 'clear' }); feel('splash'); } })),
    hint, may('edit') && h('div', { class: 'chore-form' }, input, btn('Add', 'plus', put, 'main keep')), holder);
  draw(); refresh();
  return () => { draw = () => {}; };
}
