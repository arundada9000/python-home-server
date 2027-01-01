// The line itself: every file hangs here.
import { $, $$, TYPE_NAMES, ago, btn, calm, copyText, editable, ext, fileUrl, fill, h, icon, iconBtn, join, onHold, plural, saveAs, size, thumbUrl, touchy, typeOf, cloth } from '../kit.js';
import { jhola, loader, peg, scenes } from '../art.js';
import { get, may, me, post } from '../api.js';
import { buzz, feel, gust, sound } from '../feel.js';
import { ask, menu, nothing, oops, segments, sheet, toast } from '../ui.js';
import { on } from '../live.js';
import { hangAll, soap, toBucket } from '../motion.js';
import { pref, setPref } from '../prefs.js';
import { edit } from './editor.js';
import { fromDrop, upload } from './uploads.js';
import { view } from './viewer.js';
import { throwTo } from './throw.js';

const S = { path: '', items: [], shown: [], filter: 'all', picked: new Set(), selecting: false, clip: null, mode: 'folder', anchor: -1, fresh: new Set(), query: '' };
const scrolls = new Map();
let root, grid, drawn = 0, watcher, stopLive, ticket = 0;
const BATCH = 90;
const SORTS = { name: ['Name', (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })], new: ['Newest first', (a, b) => b.mtime - a.mtime], old: ['Oldest first', (a, b) => a.mtime - b.mtime], big: ['Biggest first', (a, b) => b.size - a.size], type: ['Kind', (a, b) => ext(a.name).localeCompare(ext(b.name)) || a.name.localeCompare(b.name)] };
export const here = () => (root?.isConnected && S.mode === 'folder' ? S.path : '');
const go = p => { location.hash = p ? `#/f/${p.split('/').map(encodeURIComponent).join('/')}` : '#/'; };
const pathOf = it => (S.mode === 'bin' ? it.name : join(it.path ?? S.path, it.name));
const withPath = it => ({ ...it, path: pathOf(it) });
const ref = it => ({ path: it.path ?? S.path, name: it.name });

export function files(el, { mode = 'folder', path = '', query = '' }) {
  root = el; Object.assign(S, { mode, path, query, filter: 'all', selecting: false, anchor: -1 }); S.picked.clear();
  fill(el, h('div', { class: 'pull', 'aria-hidden': 'true' }, 'Keep pulling'), h('div', { class: 'view-head' }), h('div', { class: 'chips', role: 'group', 'aria-label': 'Show only' }), h('div', { class: 'holder' }, loader()), pickbar());
  header(); load(true);
  stopLive = on('files', m => { if (S.mode === 'folder' && m.folders.includes(S.path)) load(); });
  const key = location.hash;
  return () => { scrolls.set(key, scrollY); stopLive(); watcher?.disconnect(); };
}
export async function load(first) {
  const mine = ++ticket, key = location.hash;
  try {
    const data = S.mode === 'bin' ? await get('/api/recycle_bin') : S.mode === 'search' ? await get('/api/search', { q: S.query }) : (await get('/api/list', { path: S.path })).items;
    if (mine !== ticket) return;
    const before = new Set(S.items.map(i => i.name)); if (!first) data.forEach(i => !before.has(i.name) && S.fresh.add(i.name));
    S.items = data; draw(!first);
    if (first && scrolls.has(key)) scrollTo(0, scrolls.get(key));
  } catch (e) {
    if (mine !== ticket) return;
    fill($('.holder', root), nothing(e.status === 0 ? scenes.snapped() : scenes.search(), e.status === 404 ? 'This folder isn\'t on the line' : 'Couldn\'t pull in the line', e.message, btn('Try again', 'restore', () => load(true), 'main'), S.path && btn('Go to Home', 'files', () => go(''))));
  }
}
function header() {
  const head = $('.view-head', root);
  if (S.mode === 'bin') return fill(head, h('h1', {}, 'Wash bucket'), may('purge') && btn('Empty it', 'trash', emptyBin, 'danger'), h('p', {}, 'Deleted things soak here until you hang them back up.'));
  if (S.mode === 'search') return fill(head, h('h1', {}, `“${S.query}”`), viewBtn(), sortBtn(), btn('Back to files', 'files', () => go('')));
  const parts = S.path ? S.path.split('/') : [];
  const crumb = (label, p) => { const b = h('button', { type: 'button', onclick: () => go(p) }, label); target(b, () => p); return b; };
  const crumbs = [crumb('Home', ''), ...parts.flatMap((n, i) => [h('i', { 'aria-hidden': 'true' }, '/'), crumb(n, parts.slice(0, i + 1).join('/'))])];
  crumbs.at(-1).setAttribute('aria-current', 'location');
  fill(head, h('nav', { class: 'crumbs', 'aria-label': 'Folder' }, crumbs), h('div', { class: 'tools' }, viewBtn(), sortBtn(), iconBtn('Select several', 'select', () => selecting(!S.selecting), 'sel-btn', { 'aria-pressed': 'false' }), iconBtn('Wash bucket', 'bucket', () => { location.hash = '#/bin'; }),
    may('edit') && btn('New', 'plus', e => newMenu(e.currentTarget), '', { 'aria-label': 'New' }), may('upload') && btn('Upload', 'upload', e => uploadMenu(e.currentTarget), 'main wide')));
}
const viewBtn = () => iconBtn('Line or list', pref('view') === 'grid' ? 'rows' : 'grid', e => { setPref('view', pref('view') === 'grid' ? 'list' : 'grid'); e.currentTarget.replaceChildren(icon(pref('view') === 'grid' ? 'rows' : 'grid')); feel('flap'); draw(); });
const sortBtn = () => iconBtn('Sort', 'sort', e => menu(e.currentTarget, Object.entries(SORTS).map(([k, [label]]) => ({ label, on: pref('sort') === k, run: () => { setPref('sort', k); feel('flap'); draw(); } })), { title: 'Sort by' }));
export const newMenu = at => menu(at, [{ label: 'New folder', icon: 'newfolder', key: 'N', run: newFolder }, { label: 'New text file', icon: 'newfile', key: 'Shift N', run: newFile }], { title: 'Hang something new' });
export const uploadMenu = at => menu(at, [{ label: 'Choose files', icon: 'upload', key: 'U', run: () => pick() }, !touchy() && { label: 'Choose a whole folder', icon: 'folder', run: () => pick({ folder: true }) }, touchy() && { label: 'Take a photo', icon: 'phone', run: () => pick({ camera: true }) }, may('edit') && '-', may('edit') && { label: 'New folder', icon: 'newfolder', run: newFolder }, may('edit') && { label: 'New text file', icon: 'newfile', run: newFile }], { title: S.path && here() ? `Into ${S.path.split('/').pop()}` : 'Into Home' });
export function pick({ folder, camera } = {}) {
  const i = h('input', { type: 'file', multiple: !camera, accept: camera ? 'image/*' : null, capture: camera ? 'environment' : null }); if (folder) i.webkitdirectory = true;
  i.onchange = () => upload([...i.files].map(f => ({ file: f, name: f.webkitRelativePath || f.name })), here(), () => load()); i.click();
}

// ---------- drawing ----------
function draw(keep) {
  if (!root?.isConnected) return;
  const counts = {}; S.items.forEach(i => { const t = typeOf(i); counts[t] = (counts[t] || 0) + 1; });
  if (S.filter !== 'all' && !counts[S.filter]) S.filter = 'all';
  const chips = $('.chips', root), kinds = Object.keys(TYPE_NAMES).filter(t => counts[t]);
  chips.hidden = kinds.length < 2;
  fill(chips, [['all', 'Everything', S.items.length], ...kinds.map(t => [t, TYPE_NAMES[t], counts[t]])].map(([t, n, c]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(S.filter === t), onclick: () => { S.filter = t; feel('flap'); draw(); } }, n, h('b', {}, String(c)))));
  const by = S.mode === 'bin' ? () => 0 : SORTS[pref('sort')]?.[1] || SORTS.name[1];
  S.shown = S.items.filter(i => S.filter === 'all' || typeOf(i) === S.filter).sort((a, b) => (S.mode === 'bin' ? 0 : b.is_dir - a.is_dir) || by(a, b));
  const names = new Set(S.items.map(pathOf)); for (const p of S.picked) if (!names.has(p)) S.picked.delete(p);
  const holder = $('.holder', root), was = keep ? scrollY : null, had = grid?.contains(document.activeElement) && document.activeElement.dataset.p;
  watcher?.disconnect();
  if (!S.shown.length) { grid = null; fill(holder, blank()); return pickUpdate(); }
  const list = pref('view') === 'list' && S.mode !== 'none';
  grid = h('div', { class: list ? 'line-list' : 'line-grid', role: 'grid', 'aria-label': S.mode === 'bin' ? 'Wash bucket' : 'Files', 'aria-multiselectable': 'true' });
  grid.classList.toggle('selecting', S.selecting);
  drawn = 0; wire(grid); fill(holder, grid);
  const tail = h('div', { style: { height: '1px' } }); holder.append(tail);
  more(was ? Math.max(BATCH, S.lastDrawn || 0) : BATCH);
  if (!keep) hangAll(grid);
  watcher = new IntersectionObserver(e => e[0].isIntersecting && more(), { rootMargin: '900px' }); watcher.observe(tail);
  if (was !== null) scrollTo(0, was);
  if (had) $$('.hang', grid).find(n => n.dataset.p === had)?.focus({ preventScroll: true });
  pickUpdate(); S.fresh.clear();
}
function more(n = BATCH) {
  if (drawn >= S.shown.length) return;
  $$('.spare', grid).forEach(x => x.remove());
  const part = document.createDocumentFragment();
  for (const end = Math.min(S.shown.length, drawn + n); drawn < end; drawn++) part.append(hang(S.shown[drawn], drawn));
  // Spare pegs fill the last row so the rope never stops in mid-air.
  if (drawn >= S.shown.length && grid.className.startsWith('line-grid')) { const cols = Math.max(1, Math.floor((root.clientWidth || 900) / Number(innerWidth <= 820 ? 104 : pref('cell')))); for (let k = (cols - (S.shown.length % cols)) % cols; k > 0; k--) part.append(h('div', { class: 'hang spare', 'aria-hidden': 'true' }, peg())); }
  S.lastDrawn = drawn; grid.append(part);
}
const label = it => (S.mode === 'bin' ? it.label : it.name);
export function wash(it, url) {
  const t = typeOf(it), w = h('div', { class: `wash t-${t}` });
  if (t === 'image' && S.mode !== 'bin') {
    const img = h('img', { src: url || thumbUrl(pathOf(it), it), alt: '', loading: 'lazy', decoding: 'async', draggable: false });
    img.onerror = () => { w.className = 'wash t-other'; w.innerHTML = cloth('other'); };
    w.append(h('div', { class: 'photo' }, img));
  } else { w.innerHTML = t === 'folder' ? jhola : cloth(t); const e = it.is_dir ? (it.count ? String(it.count) : '') : ext(label(it)).slice(0, 5); if (e) w.append(h('div', { class: 'stitch' }, e)); }
  return w;
}
function hang(it, i) {
  const p = pathOf(it), w = wash(it); w.style.setProperty('--k', (.6 + ((i * 7) % 5) * .2).toFixed(1));
  const el = h('div', { class: `hang${S.picked.has(p) ? ' picked' : ''}${S.fresh.has(it.name) ? ' new' : ''}`, role: 'row', tabIndex: i ? -1 : 0, 'data-i': i, 'data-p': p, draggable: !touchy() && S.mode === 'folder' && may('edit'), 'aria-selected': String(S.picked.has(p)) },
    peg(), w, h('div', { class: 'label', role: 'gridcell', title: label(it) }, label(it)),
    h('div', { class: 'meta', role: 'gridcell' }, S.mode === 'bin' ? ago(it.mtime) : S.mode === 'search' ? (it.path || 'Home') : it.is_dir ? plural(it.count || 0, 'thing') : size(it.size)),
    pref('view') === 'list' && S.mode === 'folder' && h('div', { class: 'meta when' }, ago(it.mtime)), h('span', { class: 'tick', 'aria-hidden': 'true' }, icon('check', 18)));
  if (S.clip?.op === 'move' && S.clip.items.some(c => join(c.path, c.name) === p)) el.classList.add('cut');
  if (it.is_dir && S.mode === 'folder') target(el, () => p);
  return el;
}
function blank() {
  if (S.mode === 'bin') return nothing(scenes.bin(), 'The bucket is empty', 'Anything you delete waits here first, so a slip of the thumb is never the end.');
  if (S.mode === 'search') return nothing(scenes.search(), 'Nothing on the line by that name', 'Try fewer letters, or part of the name.', btn('Back to files', 'files', () => go('')));
  return nothing(scenes.empty(), 'An empty line', may('upload') ? (touchy() ? 'Tap the basket to hang the first file.' : 'Drop files anywhere on this page, or paste a picture you copied.') : 'Nothing has been hung here yet.', may('upload') && btn('Upload files', 'upload', () => pick(), 'main'), may('edit') && btn('New folder', 'newfolder', newFolder));
}

// ---------- hands ----------
const itemOf = el => S.shown[el?.dataset.i];
function wire(g) {
  g.addEventListener('click', e => {
    const el = e.target.closest('.hang:not(.spare)'); if (!el) return;
    const i = Number(el.dataset.i);
    if (e.shiftKey && S.anchor >= 0) { const [a, b] = [Math.min(S.anchor, i), Math.max(S.anchor, i)]; for (let k = a; k <= b; k++) S.picked.add(pathOf(S.shown[k])); selecting(true); return marks(); }
    if (S.selecting || e.ctrlKey || e.metaKey) return togglePick(el, i);
    buzz(); open_(itemOf(el));
  });
  g.addEventListener('dragstart', e => {
    const el = e.target.closest('.hang'); if (!el) return;
    const it = itemOf(el), all = S.picked.has(pathOf(it)) ? chosen() : [it];
    e.dataTransfer.setData('application/x-sajilo', JSON.stringify(all.map(ref))); e.dataTransfer.effectAllowed = 'move';
    if (!it.is_dir && all.length === 1) e.dataTransfer.setData('DownloadURL', `application/octet-stream:${it.name}:${location.origin}${fileUrl(pathOf(it), true)}`);
    sound.unclip();
  });
  g.addEventListener('keydown', e => keys(e));
  onHold(g, t => t.closest('.hang:not(.spare)'), (el, e, held) => { const it = itemOf(el); if (held) { buzz('hold'); sound.unclip(); } itemMenu(it, held ? el : { x: e.clientX || el.getBoundingClientRect().left + 40, y: e.clientY || el.getBoundingClientRect().top + 40 }); });
  // List rows: swipe left to delete, right to pick.
  let sw = null, swiped = 0;
  g.addEventListener("click", e => { if (Date.now() - swiped < 400) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  g.addEventListener('pointerdown', e => { const el = e.target.closest('.line-list .hang'); if (el && e.pointerType !== 'mouse' && !S.selecting) sw = { el, x: e.clientX, y: e.clientY, d: 0 }; });
  g.addEventListener('pointermove', e => { if (!sw) return; const dx = e.clientX - sw.x; if (!sw.d && Math.abs(dx) < 14) { if (Math.abs(e.clientY - sw.y) > 12) sw = null; return; } sw.d = dx; $$(':scope>*', sw.el).forEach(k => { k.style.transform = `translateX(${dx}px)`; }); sw.el.style.background = dx < 0 ? 'var(--danger)' : 'var(--neel)'; });
  const end = () => { if (!sw) return; const { el, d } = sw; sw = null; if (!d) return; $$(':scope>*', el).forEach(k => { k.style.transform = ''; }); el.style.background = ''; if (d < -90 && S.mode !== 'search') (S.mode === 'bin' ? hangBack([itemOf(el)]) : remove([itemOf(el)])); else if (d > 90) { selecting(true); togglePick(el, Number(el.dataset.i)); } swiped = Date.now(); };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', () => { if (sw) { $$(':scope>*', sw.el).forEach(k => { k.style.transform = ''; }); sw.el.style.background = ''; sw = null; } });
}
// Anything you can drop a file onto.
function target(el, where) {
  const ok = e => e.dataTransfer.types.includes('application/x-sajilo') || e.dataTransfer.types.includes('Files');
  el.addEventListener('dragover', e => { if (!ok(e)) return; e.preventDefault(); e.stopPropagation(); el.classList.add(el.classList.contains('hang') ? 'drop-in' : 'drop-to'); });
  const off = () => el.classList.remove('drop-in', 'drop-to'); el.addEventListener('dragleave', off);
  el.addEventListener('drop', async e => {
    if (!ok(e)) return; e.preventDefault(); e.stopPropagation(); off(); $('#app').classList.remove('dropping');
    const mine = e.dataTransfer.getData('application/x-sajilo');
    if (mine) moveTo(JSON.parse(mine), where()); else if (may('upload')) upload(await fromDrop(e.dataTransfer), where(), () => load());
  });
}
export function pageDrop(app) {
  let depth = 0;
  const ok = e => e.dataTransfer?.types.includes('Files') && !e.dataTransfer.types.includes('application/x-sajilo') && may('upload') && !document.documentElement.classList.contains('has-layer');
  addEventListener('dragenter', e => { if (ok(e)) { depth++; app.classList.add('dropping'); } });
  addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; app.classList.remove('dropping'); } });
  addEventListener('dragover', e => ok(e) && e.preventDefault());
  addEventListener('drop', async e => { depth = 0; app.classList.remove('dropping'); if (!ok(e)) return; e.preventDefault(); upload(await fromDrop(e.dataTransfer), here(), () => load()); });
  addEventListener('paste', e => { if (e.target.closest?.('input,textarea') || document.documentElement.classList.contains('has-layer') || !may('upload')) return; const f = [...e.clipboardData.files]; if (f.length) { e.preventDefault(); upload(f.map(x => ({ file: x, name: /^image\.\w+$/.test(x.name) ? `Pasted ${new Date().toLocaleString('sv').replace(/:/g, '.')}.${x.name.split('.').pop()}` : x.name })), here(), () => load()); } });
  // Pull the line down to refresh.
  let y0 = null, d = 0;
  addEventListener('touchstart', e => { y0 = scrollY <= 0 && root?.isConnected && e.touches.length === 1 && !document.documentElement.classList.contains('has-layer') ? e.touches[0].clientY : null; d = 0; }, { passive: true });
  addEventListener('touchmove', e => { if (y0 === null || !root?.isConnected) return; d = Math.max(0, e.touches[0].clientY - y0) * .45; const p = $('.pull', root); if (!p || d < 12) return; p.style.height = `${Math.min(d, 96)}px`; p.textContent = d > 66 ? 'Let go to refresh' : 'Keep pulling'; gust(.4); }, { passive: true });
  addEventListener('touchend', async () => { if (y0 === null) return; y0 = null; const p = root && $('.pull', root); if (!p) return; if (d > 66) { p.textContent = 'Pulling in the line…'; feel('pulley', 'clip'); await load(); } p.style.transition = 'height .3s'; p.style.height = '0'; setTimeout(() => { p.style.transition = ''; }, 300); });
}

// ---------- picking ----------
const chosen = () => S.items.filter(i => S.picked.has(pathOf(i)));
function selecting(v) { S.selecting = v; if (!v) S.picked.clear(); grid?.classList.toggle('selecting', v); $('.sel-btn', root)?.setAttribute('aria-pressed', String(v)); marks(); }
function togglePick(el, i) { const p = el.dataset.p; S.picked.has(p) ? S.picked.delete(p) : S.picked.add(p); S.anchor = i; feel(S.picked.has(p) ? 'clip' : 'unclip', 'clip'); if (!S.selecting && S.picked.size) { S.selecting = true; grid.classList.add('selecting'); $('.sel-btn', root)?.setAttribute('aria-pressed', 'true'); } marks(); }
function marks() { $$('.hang:not(.spare)', grid || root).forEach(el => { const yes = S.picked.has(el.dataset.p); el.classList.toggle('picked', yes); el.setAttribute('aria-selected', String(yes)); }); pickUpdate(); }
function pickbar() {
  const b = (l, i, f) => iconBtn(l, i, f);
  return h('div', { class: 'pickbar', role: 'toolbar', 'aria-label': 'Selected' }, h('b', { 'aria-live': 'polite' }), S.mode === 'bin' ? [b('Hang back up', 'restore', () => hangBack(chosen())), may('purge') && b('Erase for good', 'trash', () => erase(chosen()))]
    : [b('Download as zip', 'download', () => zip(chosen())), may('edit') && b('Move to…', 'move', () => place(chosen(), 'move')), may('edit') && b('Copy to…', 'copy', () => place(chosen(), 'copy')), may('delete') && b('Delete', 'bucket', () => remove(chosen()))], b('Done', 'x', () => selecting(false)));
}
function pickUpdate() { const bar = $('.pickbar', root); if (!bar) return; const n = S.picked.size; bar.classList.toggle('in', n > 0); bar.inert = !n; if (n) $('b', bar).textContent = `${n} pegged`; }

// ---------- actions ----------
export function open_(it) {
  if (S.mode === 'bin') return itemMenu(it, $(`[data-p="${CSS.escape(it.name)}"]`, grid) || grid);
  const full = withPath(it), t = typeOf(it);
  if (it.is_dir) { sound.flap(); return go(full.path); }
  if (['image', 'video', 'audio', 'pdf'].includes(t)) { const set = t === 'pdf' ? [full] : S.shown.filter(x => (t === 'audio' ? typeOf(x) === 'audio' : ['image', 'video'].includes(typeOf(x)))).map(withPath); sound.flap(); return view(set, Math.max(0, set.findIndex(x => x.path === full.path)), { onDetails: details, onMenu: (x, at, close) => itemMenu(S.items.find(y => pathOf(y) === x.path) || it, at, close) }); }
  if (editable(it)) return edit(full, { onSaved: () => load() });
  details(full);
}
export function itemMenu(it, at, closeViewer) {
  const full = withPath(it), one = [it], end = f => () => { closeViewer?.(); f(); };
  if (S.mode === 'bin') return menu(at, [{ label: 'Hang back up', icon: 'restore', run: () => hangBack(one) }, may('purge') && { label: 'Erase for good', icon: 'trash', danger: true, run: () => erase(one) }], { title: it.label, preview: wash(it) });
  menu(at, [
    !closeViewer && { label: 'Open', icon: 'open', key: 'Enter', run: () => open_(it) },
    { label: it.is_dir ? 'Download as zip' : 'Download', icon: 'download', run: () => (it.is_dir ? zip(one) : (saveAs(fileUrl(full.path, true), it.name), sound.pulley())) },
    { label: 'Throw to a neighbour', icon: 'throw', run: () => throwTo({ path: full.path, name: it.name, is_dir: it.is_dir }) },
    { label: 'Show QR code', icon: 'qr', run: () => showQr(full) }, { label: 'Copy link', icon: 'link', run: () => copyLink(full) }, may('edit') && '-',
    may('edit') && { label: 'Rename', icon: 'edit', key: 'F2', run: end(() => rename(it)) }, may('edit') && { label: 'Move to…', icon: 'move', run: end(() => place(one, 'move')) }, may('edit') && { label: 'Copy to…', icon: 'copy', run: () => place(one, 'copy') },
    !closeViewer && { label: 'Select', icon: 'select', run: () => { S.picked.add(full.path); selecting(true); } }, { label: 'Details', icon: 'info', run: () => details(full) }, may('delete') && '-',
    may('delete') && { label: 'Delete', icon: 'bucket', key: 'Del', danger: true, run: end(() => remove(one)) },
  ], { title: it.name, preview: wash(it) });
}
const linkOf = it => location.origin.replace(/\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, () => '//' + me.info.url.split('//')[1]) + (it.is_dir ? `/#/f/${it.path.split('/').map(encodeURIComponent).join('/')}` : fileUrl(it.path));
async function copyLink(it) { toast(await copyText(linkOf(it)) ? 'Link copied. It opens on any device on this Wi-Fi.' : 'Your browser blocked copying'); }
function showQr(it) { const u = linkOf(it); sheet({ title: 'Scan to open', body: h('div', { class: 'steps' }, h('img', { class: 'welcome-qr', src: `/api/qr?text=${encodeURIComponent(u)}`, alt: 'QR code' }), h('strong', {}, it.name), h('p', {}, 'Point a phone camera at this. The phone has to be on the same Wi-Fi.'), btn('Copy link', 'link', () => copyLink(it))) }); }
export async function newFolder() {
  const parent = here();
  const name = await ask({ title: 'New folder', input: { placeholder: 'Holiday photos', label: 'Folder name' }, yes: 'Hang it', check: async v => { try { await post('/api/mkdir', { path: parent, folder: v }); } catch (e) { return e.message; } } });
  if (name) { feel('clip', 'clip'); S.fresh.add(name); load(); }
}
export async function newFile() {
  const parent = here(), fix = v => (/\.\w+$/.test(v) ? v : `${v}.txt`);
  const name = await ask({ title: 'New text file', input: { value: 'Untitled.txt', stem: true, label: 'File name' }, yes: 'Create', check: async v => { try { await post('/api/save_json', { filename: join(parent, fix(v)), raw: true, content: '', new: true }); } catch (e) { return e.message; } } });
  if (name) { feel('clip', 'clip'); await load(); edit({ name: fix(name), path: join(parent, fix(name)), size: 0 }, { onSaved: () => load() }); }
}
async function rename(it) {
  const name = await ask({ title: `Rename ${it.is_dir ? 'folder' : 'file'}`, input: { value: it.name, stem: !it.is_dir, label: 'New name' }, yes: 'Rename', check: async v => { if (v === it.name) return ''; try { await post('/api/rename', { path: ref(it).path, old_name: it.name, new_name: v }); } catch (e) { return e.message; } } });
  if (name) { feel('clip', 'clip'); load(); }
}
async function remove(list) {
  if (!list.length || !may('delete')) return;
  try {
    const r = await post('/api/delete', { items: list.map(ref) }); feel('splash', 'clip');
    const gone = new Set(list.map(pathOf)), leaving = $$('.hang', grid || root).filter(el => gone.has(el.dataset.p)), flying = toBucket(leaving);
    if (!flying) leaving.forEach(el => el.classList.add('gone'));
    if (S.picked.size) selecting(false);
    setTimeout(load, calm() ? 0 : flying ? 420 : 300);
    toast(list.length === 1 ? `${list[0].name} is in the wash bucket` : `${list.length} things are in the wash bucket`, { action: 'Undo', run: async () => { try { await post('/api/restore', { names: r.binned.map(b => b.name) }); feel('clip', 'clip'); load(); } catch (e) { oops(e); } } });
  } catch (e) { oops(e); }
}
async function hangBack(list) { try { const r = await post('/api/restore', { names: list.map(i => i.name) }); feel('landed'); selecting(false); load(); toast(`Back where it was: ${r.restored[0]}${r.restored.length > 1 ? ` and ${r.restored.length - 1} more` : ''}`); } catch (e) { oops(e); } }
async function erase(list) {
  if (!await ask({ title: `Erase ${list.length === 1 ? list[0].label : plural(list.length, 'thing')} for good?`, text: 'This can\'t be undone.', yes: 'Erase', danger: true })) return;
  try { for (const i of list) await post('/api/purge', { name: i.name }); feel('splash'); selecting(false); load(); } catch (e) { oops(e); }
}
async function emptyBin() { if (!S.items.length) return toast('The bucket is already empty'); if (!await ask({ title: 'Empty the wash bucket?', text: `${plural(S.items.length, 'thing')} will be erased for good. This can't be undone.`, yes: 'Empty it', danger: true })) return; try { await post('/api/purge', { all: true }); feel('splash'); soap([innerWidth / 2, innerHeight * .55], 22); load(); } catch (e) { oops(e); } }
function zip(list) {
  if (list.length === 1) { const it = list[0]; saveAs(it.is_dir ? `/api/zip?path=${encodeURIComponent(pathOf(it))}` : fileUrl(pathOf(it), true), it.is_dir ? `${it.name}.zip` : it.name); sound.pulley(); return; }
  toast('Packing a zip. It downloads when it\'s ready.');
  fetch('/api/zip', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: list.map(ref), filename: 'SajiloCloud.zip' }) }).then(async r => { if (!r.ok) throw new Error((await r.json()).error); const u = URL.createObjectURL(await r.blob()); saveAs(u, 'SajiloCloud.zip'); setTimeout(() => URL.revokeObjectURL(u), 60000); feel('landed'); }).catch(oops);
}
async function moveTo(items, to) {
  items = items.filter(i => i.path !== to && join(i.path, i.name) !== to); if (!items.length) return;
  const done = [];
  try { for (const i of items) { const r = await post('/api/rename', { path: i.path, old_name: i.name, to }); done.push({ path: to, name: r.path.split('/').pop(), back: i.path }); } } catch (e) { oops(e); }
  if (!done.length) return;
  feel('clip', 'clip'); selecting(false); load();
  toast(`Moved ${plural(done.length, 'thing')} to ${to.split('/').pop() || 'Home'}`, { action: 'Undo', run: async () => { try { for (const d of done) await post('/api/rename', { path: d.path, old_name: d.name, to: d.back }); load(); } catch (e) { oops(e); } } });
}
async function copyTo(items, to) { try { await post('/api/copy', { items, to }); feel('clip', 'clip'); selecting(false); load(); toast(`Copied to ${to.split('/').pop() || 'Home'}`); } catch (e) { oops(e); } }
async function place(list, op) {
  const items = list.map(ref), own = list.filter(i => i.is_dir).map(pathOf);
  let all; try { all = await get('/api/all_folders'); } catch (e) { return oops(e); }
  const out = h('ul', { class: 'cmds' }), q = h('input', { class: 'field', placeholder: 'Find a folder', 'aria-label': 'Find a folder' });
  const s = sheet({ title: op === 'move' ? 'Move to' : 'Copy to', tall: true, body: [q, out] });
  const row = f => h('li', {}, h('button', { type: 'button', class: 'btn plain', style: { width: '100%', 'justify-content': 'flex-start', 'padding-left': `${14 + (q.value ? 0 : Math.min(6, f ? f.split('/').length : 0) * 20)}px` }, onclick: () => { s.close(); (op === 'move' ? moveTo : copyTo)(items, f); } }, icon(f ? 'folder' : 'files'), h('span', {}, q.value ? f || 'Home' : f.split('/').pop() || 'Home')));
  const show = () => { const k = q.value.toLowerCase(); const hit = all.filter(f => !own.some(o => f === o || f.startsWith(o + '/')) && (!k || (f || 'home').toLowerCase().includes(k))).slice(0, 300); fill(out, hit.length ? hit.map(row) : h('li', {}, 'No folder by that name.')); };
  q.addEventListener('input', show); show();
}
async function details(it) {
  const talk = h('ul', { class: 'talk' }), say = h('input', { class: 'field', placeholder: 'Leave a note for others', maxlength: 2000, 'aria-label': 'Note' });
  const put = rows => fill(talk, rows.length ? rows.map(r => h('li', {}, h('small', {}, `${r.author} · ${r.timestamp}`), h('p', {}, r.text))) : h('li', {}, h('small', {}, 'Nobody has said anything about this yet.')));
  const send = async () => { if (!say.value.trim()) return; try { put(await post('/api/comments', { path: it.path, text: say.value, author: me.name })); say.value = ''; feel('clip'); } catch (e) { oops(e); } };
  say.addEventListener('keydown', e => e.key === 'Enter' && send());
  const pic = wash({ ...it }, it.is_dir ? '' : thumbUrl(it.path, it)); pic.style.margin = '0 auto 18px';
  sheet({ title: it.name, body: [pic, h('dl', { class: 'details' }, ...[['Kind', it.is_dir ? 'Folder' : `${ext(it.name).toUpperCase() || 'Plain'} file`], ['Size', it.is_dir ? plural(it.count || 0, 'thing') : size(it.size)], ['Changed', it.mtime ? new Date(it.mtime * 1000).toLocaleString() : 'Unknown'], ['Where', `Home/${it.path}`]].flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])), h('section', { class: 'part' }, h('h3', {}, 'Notes'), talk, h('div', { class: 'row' }, h('div', { class: 'grow' }, say), iconBtn('Send', 'throw', send)))],
    actions: it.is_dir ? null : [btn('Download', 'download', () => saveAs(fileUrl(it.path, true), it.name), 'main'), btn('Throw', 'throw', () => throwTo({ path: it.path, name: it.name }))] });
  try { put(await get('/api/comments', { path: it.path })); } catch (e) { put([]); }
}

// ---------- keyboard ----------
function keys(e) {
  const el = e.target.closest('.hang'); if (!el) return;
  const i = Number(el.dataset.i), it = itemOf(el), all = $$('.hang:not(.spare)', grid), mod = e.ctrlKey || e.metaKey;
  const cols = grid.className.startsWith('line-list') ? 1 : Math.max(1, all.findIndex(x => x.offsetTop > all[0].offsetTop)) || all.length;
  const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: all.length - 1 }[e.key];
  const use = () => (S.picked.size ? chosen() : [it]);
  if (to !== undefined && !e.altKey) { e.preventDefault(); const n = all[Math.max(0, Math.min(all.length - 1, to))]; all.forEach(x => { x.tabIndex = -1; }); n.tabIndex = 0; n.focus(); if (e.shiftKey) { S.picked.add(el.dataset.p); S.picked.add(n.dataset.p); S.selecting || selecting(true); marks(); } }
  else if (e.key === 'Enter') open_(it); else if (e.key === ' ') { e.preventDefault(); togglePick(el, i); }
  else if (e.key === 'F2' && S.mode !== 'bin' && may('edit')) { e.preventDefault(); rename(it); }
  else if (e.key === 'Delete') S.mode === 'bin' ? may('purge') && erase(use()) : remove(use());
  else if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); itemMenu(it, el); }
  else if (mod && /^[cx]$/i.test(e.key) && S.mode !== 'bin' && may('edit')) { if (String(getSelection())) return; S.clip = { op: e.key.toLowerCase() === 'x' ? 'move' : 'copy', items: use().map(ref) }; feel('unclip'); toast(`${plural(S.clip.items.length, 'thing')} ready. Open a folder and press Ctrl V.`); if (S.clip.op === 'move') draw(true); }
  else return;
  e.stopPropagation();
}
export function fileKeys(e) {
  if (!root?.isConnected) return false;
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod && k === 'a' && S.shown.length) { S.shown.forEach(i => S.picked.add(pathOf(i))); selecting(true); return true; }
  if (mod && k === 'v' && S.clip && S.mode === 'folder') { const c = S.clip; if (c.op === 'move') S.clip = null; (c.op === 'move' ? moveTo : copyTo)(c.items, S.path); return true; }
  if (e.key === 'Escape' && S.selecting) { selecting(false); return true; }
  if (e.key === 'Backspace' && !mod && (S.path || S.mode !== 'folder')) { go(S.mode === 'folder' ? S.path.split('/').slice(0, -1).join('/') : ''); return true; }
  if (!mod && (e.key === 'ArrowDown' || e.key === 'ArrowRight') && grid && !grid.contains(document.activeElement)) { $('.hang', grid)?.focus(); return true; }
  return false;
}
export function filterSheet() {
  sheet({ title: 'How the line looks', body: [h('section', {}, h('h3', {}, 'Layout'), segments('Layout', [['grid', 'On the line'], ['list', 'In a list']], pref('view'), v => { setPref('view', v); draw(); })), h('section', { class: 'part' }, h('h3', {}, 'Size'), segments('Size', [['112', 'Small'], ['138', 'Medium'], ['176', 'Large']], pref('cell'), v => { setPref('cell', v); draw(); }))] });
}
