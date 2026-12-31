// The shell: header rope, bottom nav, footer street, keys, and which room you're in.
import { $, art, btn, calm, fill, h, icon, plural } from './dom.js';
import { logo, peg, scenes, street, tank, windowFace } from './art.js';
import { get, me, refreshMe, may } from './api.js';
import { connect, live, on, others } from './live.js';
import { buzz, feel } from './feel.js';
import { closeAll, escapeTop, layerOpen, menu, nothing } from './ui.js';
import { applyPrefs, isNight, setPref } from './prefs.js';
import { fileKeys, files, filterSheet, newFile, newFolder, pageDrop, pick, uploadMenu } from './views/files.js';
import { loadChores } from './views/chores.js';
import './views/throw.js';
import { rope } from './rope.js';

const ROOMS = [['', 'Files', 'files'], ['board', 'Sheet', 'board'], ['note', 'Note', 'note'], ['chores', 'Chores', 'chores'], ['links', 'Links', 'links'], ['commands', 'Commands', 'commands'], ['roof', 'Roof', 'roof']];
const app = $('#app'), main = h('main', { id: 'main', tabIndex: -1 });
let leave, room = '', order = 0;
const link = ([id, name, ic]) => h('a', { href: `#/${id}`, 'data-room': id, 'data-tip': name, 'aria-label': name }, icon(ic, 20), h('span', {}, name), peg());
const nav = h('nav', { class: 'nav', 'aria-label': 'Rooms' }, ROOMS.map(link));
const tankBtn = h('a', { class: 'tank-btn', href: '#/roof', 'data-tip': 'Disk space', style: { color: 'inherit', 'text-decoration': 'none' } });
const faceBtn = h('button', { type: 'button', class: 'face-btn', 'aria-label': 'Settings', 'data-tip': 'Settings', onclick: () => openSettings() });
const top = h('header', { class: 'top' }, h('a', { class: 'btn main skip', href: '#main', onclick: e => { e.preventDefault(); main.focus(); } }, 'Skip to the files'), h('a', { class: 'brand', href: '#/', 'aria-label': 'SajiloCloud, home' }, logo(40), h('span', { class: 'wordmark' }, 'SajiloCloud')), nav, h('div', { class: 'grow' }, h('button', { type: 'button', class: 'finder', 'aria-label': 'Find anything', onclick: () => find() }, icon('search'), h('span', {}, 'Find anything'), h('kbd', {}, '/'))), tankBtn, faceBtn);
const dock = h('nav', { class: 'dock', 'aria-label': 'Rooms' }, link(ROOMS[0]), link(ROOMS[1]), h('button', { type: 'button', class: 'hoist', 'aria-label': 'Upload', onclick: e => { buzz('hold'); may('upload') ? uploadMenu(e.currentTarget) : openSettings(); } }, icon('upload', 28), h('span', {}, 'Hang')), link(ROOMS[3]), h('button', { type: 'button', 'data-room': 'more', onclick: e => more(e.currentTarget) }, icon('more', 20), h('span', {}, 'More'), peg()));
const down = h('div', { class: 'downline', role: 'alert' }, h('span', {}, 'The line is down. Check the server and your Wi-Fi.'), h('button', { type: 'button', onclick: () => start() }, 'Try again'));
const houses = h('div', { style: { 'margin-top': 'auto' } }, street(1));
const foot = h('footer', { class: 'end' }, h('span', {}, 'Made by ', h('a', { href: '/site/developer/' }, 'Arun Neupane')), h('a', { href: '/site/help/' }, 'Guide'), h('a', { href: '/site/blog/' }, 'Blog'), h('a', { href: '/site/privacy/' }, 'Privacy'), h('a', { href: '/site/terms/' }, 'Terms'), h('a', { href: 'https://github.com/arundada9000/python-home-server', target: '_blank', rel: 'noopener' }, 'GitHub'));
// A pulley rope you tug to haul yourself back to the top.
const pulley = h('button', { type: 'button', class: 'to-top', 'aria-label': 'Back to the top', 'data-tip': 'Pull to go up', onclick: () => { scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); feel('pulley', 'clip'); } }, art('<svg viewBox="0 0 46 280" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M14 0v262M32 0v196" stroke="var(--rope)" stroke-width="4"/><path d="M14 0v262M32 0v196" stroke="var(--rope-dark)" stroke-width="4" stroke-dasharray="2 7"/><path d="M5 248h18v12q0 14-9 14t-9-14z" fill="var(--neel)"/><path d="M14 268v-12m-4 4l4-4 4 4" stroke="var(--on-neel)" stroke-width="2.500" fill="none" stroke-linecap="round"/><g fill="var(--peg)" stroke="var(--peg-dark)"><rect x="25" y="178" width="14" height="24" rx="4"/></g></svg>'));
app.append(top, down, main, pulley, houses, foot, dock);

const openSettings = async () => (await import('./views/settings.js')).settings();
const openHelp = async () => (await import('./views/help.js')).help();
const night = () => { setPref('sky', isNight() ? 'day' : 'night'); feel('flap'); };
function more(at) {
  menu(at, [...ROOMS.filter(r => ['note', 'links', 'commands', 'roof'].includes(r[0])).map(([id, label, ic]) => ({ label: id === 'roof' ? 'Roof: devices and server' : label, icon: ic, run: () => { location.hash = `#/${id}`; } })), { label: 'Wash bucket', icon: 'bucket', run: () => { location.hash = '#/bin'; } }, '-', { label: isNight() ? 'Switch to day' : 'Switch to night', icon: isNight() ? 'sun' : 'moon', run: night }, { label: 'How to do things', icon: 'help', run: openHelp }, { label: 'Settings', icon: 'settings', run: openSettings }], { title: 'More rooms' });
}
async function find() {
  const go = r => () => { location.hash = `#/${r}`; };
  const acts = [may('upload') && { label: 'Upload files', icon: 'upload', key: 'U', also: 'add hang send', run: () => pick() }, may('edit') && { label: 'New folder', icon: 'newfolder', key: 'N', also: 'create make', run: newFolder }, may('edit') && { label: 'New text file', icon: 'newfile', key: 'Shift N', also: 'create note write', run: newFile },
    ...ROOMS.map(([id, n, ic], i) => ({ label: `Go to ${n}`, icon: ic, key: String(i + 1), also: { board: 'draw doodle whiteboard', roof: 'devices server disk admin', chores: 'todo tasks reminders' }[id], run: go(id) })), { label: 'Wash bucket', icon: 'bucket', also: 'recycle bin trash deleted restore', run: go('bin') },
    { label: 'Throw a message to someone', icon: 'throw', also: 'send share text', run: async () => (await import('./views/throw.js')).throwText() }, { label: 'How the line looks', icon: 'grid', also: 'size list grid layout', run: filterSheet }, { label: isNight() ? 'Switch to day' : 'Switch to night', icon: isNight() ? 'sun' : 'moon', key: 'D', also: 'dark light theme', run: night }, { label: 'Settings', icon: 'settings', also: 'sound vibration name admin', run: openSettings }, { label: 'How to do things', icon: 'help', key: '?', also: 'help shortcuts keys gestures', run: openHelp }, { label: 'About the developer', icon: 'info', also: 'arun neupane', run: () => { location.href = '/site/developer/'; } }].filter(Boolean);
  (await import('./views/palette.js')).palette(acts);
}

const decode = s => s.split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } }).join('/');
async function route() {
  if (!me.info) return;
  const [, id = '', rest = ''] = location.hash.match(/^#\/([^/]*)\/?(.*)$/) || [];
  if (layerOpen()) closeAll();
  const now = { f: '', search: '', bin: '' }[id] ?? id, n = ROOMS.findIndex(r => r[0] === now), depth = n * 100 + (id === 'f' ? rest.split('/').length : id === 'bin' ? 50 : 0);
  main.style.setProperty('--way', depth < order ? -1 : 1); order = depth; room = now;
  leave?.(); leave = null;
  const view = h('section', { class: 'view' }); fill(main, view);
  for (const a of document.querySelectorAll('[data-room]')) { const yes = a.dataset.room === room || (a.dataset.room === 'more' && ['note', 'links', 'commands', 'roof'].includes(room)); yes ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }
  document.title = `${id === 'f' ? decode(rest).split('/').pop() : id === 'bin' ? 'Wash bucket' : ROOMS[n]?.[1] || 'Not found'} · SajiloCloud`;
  if (id === 'f') leave = files(view, { path: decode(rest) });
  else if (id === '') leave = files(view, {});
  else if (id === 'bin') leave = files(view, { mode: 'bin' });
  else if (id === 'search') leave = files(view, { mode: 'search', query: decode(rest) });
  else if (n > 0) { const mine = view, mod = await import(`./views/${id}.js`).catch(() => null); if (!mine.isConnected) return; if (mod) leave = mod[id](view); else fill(view, lost('This room didn\'t load', 'Check the connection, then try again.', btn('Try again', 'restore', () => location.reload(), 'main'))); }
  else fill(view, rope(), lost('Nothing is pegged here', 'That address doesn\'t lead to a room. Pluck the rope while you think.', btn('Back to files', 'files', () => { location.hash = '#/'; }, 'main')));
  if (!location.hash.startsWith('#/f') && id) scrollTo(0, 0);
}
const lost = (t, p, ...a) => nothing(scenes.search(), t, p, ...a);

const drawFace = () => fill(faceBtn, windowFace(me.name, live.color, 42));
async function drawTank() { try { const { disk } = await get('/api/sysinfo'); fill(tankBtn, tank(disk.percent, 30)); tankBtn.dataset.tip = `Disk ${Math.round(disk.percent)}% full`; tankBtn.setAttribute('aria-label', tankBtn.dataset.tip); } catch { /* the banner says so */ } }

async function start() {
  try { await refreshMe(); } catch (e) { app.classList.add('is-down'); fill(main, rope(), nothing(scenes.snapped(), 'The line snapped', e.message, btn('Tie it back', 'restore', start, 'main'))); return setTimeout(() => !me.info && start(), 6000); }
  app.classList.remove('is-down'); drawFace(); drawTank(); connect(); loadChores(); route();
  if (!localStorage.getItem('sajilo.toured')) setTimeout(async () => (await import('./views/tour.js')).tour(), 900);
}
// Old addresses from version 1 keep working.
const old = new URLSearchParams(location.search);
if (old.has('path')) history.replaceState(null, '', `/#/f/${old.get('path').split('/').map(encodeURIComponent).join('/')}`); else if (location.search) history.replaceState(null, '', `/${location.hash}`);

addEventListener('hashchange', route);
addEventListener('redraw', route);
addEventListener('named', drawFace);
addEventListener('line', e => { const was = app.classList.contains('is-down'); app.classList.toggle('is-down', !e.detail); if (was && e.detail) { feel('clip'); connect(); } });
on('hello', drawFace);
let count = 0;
on('people', () => { const n = Math.max(1, live.people.length); if (n !== count) { count = n; fill(houses, street(n)); } foot.dataset.tip = `${plural(others().length, 'other device')} on the line`; });

addEventListener('scroll', () => { pulley.classList.toggle('in', scrollY > innerHeight * .9); }, { passive: true });
document.addEventListener('click', e => { const a = e.target.closest('.nav a,.dock a'); if (a) { feel('clip'); if (a.dataset.room === room) scrollTo({ top: 0, behavior: 'smooth' }); } });
// No browser menus on our own things. Text fields, links out and selected text keep theirs.
document.addEventListener('contextmenu', e => { if (!e.defaultPrevented && !e.shiftKey && !e.target.closest('input,textarea,a[target],.code,.prose,pre,code') && !String(getSelection())) { e.preventDefault(); if (!layerOpen()) menu({ x: e.clientX, y: e.clientY }, [{ label: 'Find anything', icon: 'search', key: '/', run: find }, may('upload') && { label: 'Upload files', icon: 'upload', key: 'U', run: () => pick() }, may('edit') && { label: 'New folder', icon: 'newfolder', key: 'N', run: newFolder }, '-', { label: isNight() ? 'Switch to day' : 'Switch to night', icon: isNight() ? 'sun' : 'moon', key: 'D', run: night }, { label: 'How to do things', icon: 'help', key: '?', run: openHelp }, { label: 'Settings', icon: 'settings', run: openSettings }], { title: 'SajiloCloud' }); } });
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || !me.info) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && k === 'k') { e.preventDefault(); if (!layerOpen()) find(); return; }
  if (e.key === 'Escape' && escapeTop()) { e.preventDefault(); return; }
  if (layerOpen() || e.target.closest('input,textarea') || e.altKey) return;
  if (fileKeys(e)) { e.preventDefault(); return; }
  if (mod) return;
  const n = Number(e.key), run = { '/': find, '?': openHelp, d: night, u: may('upload') && (() => pick()), n: may('edit') && (e.shiftKey ? newFile : newFolder) }[k] || (n >= 1 && n <= 7 && (() => { location.hash = `#/${ROOMS[n - 1][0]}`; feel('clip'); }));
  if (run) { e.preventDefault(); run(); }
});
applyPrefs(); setInterval(applyPrefs, 60000); setInterval(() => !document.hidden && drawTank(), 60000);
drawFace(); pageDrop(app); start();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
