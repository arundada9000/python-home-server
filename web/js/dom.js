import { ICONS } from './icons.js';

const SVG = 'http://www.w3.org/2000/svg';
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Build elements. Text always goes in as text, never as HTML.
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === false || v === null || v === undefined) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== 'string' && k !== 'role') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
export function add(el, kids) {
  for (const kid of [kids].flat(Infinity)) if (kid !== null && kid !== undefined && kid !== false) el.append(kid);
  return el;
}
export const fill = (el, ...kids) => { el.replaceChildren(); return add(el, kids); };

// For our own drawings only. Never pass it anything a person typed.
export function art(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup;
  return t.content.firstElementChild;
}
export function icon(name, size = 20) {
  const s = document.createElementNS(SVG, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, class: 'icon', 'data-icon': name, 'aria-hidden': 'true' })) s.setAttribute(k, v);
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', ICONS[name] || ICONS.info); p.setAttribute('pathLength', '1');
  if (name === 'more') p.setAttribute('stroke-width', '3');
  s.append(p);
  return s;
}
export const btn = (label, ic, onclick, cls = '', props = {}) =>
  h('button', { type: 'button', class: `btn ${cls}`, onclick, ...props }, ic && icon(ic, 18), label && h('span', {}, label));
export const iconBtn = (label, ic, onclick, cls = '', props = {}) =>
  h('button', { type: 'button', class: `icon-btn ${cls}`, 'aria-label': label, 'data-tip': label, onclick, ...props }, icon(ic));

export function size(n) {
  if (!n) return '0 KB';
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(4, Math.floor(Math.log(n) / Math.log(1024)));
  const v = n / 1024 ** i;
  return `${i < 2 ? Math.max(1, Math.round(v)) : v.toFixed(v < 10 ? 1 : 0)} ${u[i]}`;
}
export function ago(sec) {
  const d = Date.now() / 1000 - sec;
  if (d < 60) return 'just now';
  if (d < 3600) return `${Math.floor(d / 60)} min ago`;
  if (d < 86400) return `${Math.floor(d / 3600)} h ago`;
  if (d < 7 * 86400) return `${Math.floor(d / 86400)} d ago`;
  return new Date(sec * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off';
export const touchy = () => matchMedia('(pointer: coarse)').matches;
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
export const wait = ms => new Promise(r => setTimeout(r, ms));

export const TYPES = {
  image: 'jpg jpeg png gif webp svg bmp ico avif', video: 'mp4 webm mkv avi mov flv mpeg m4v', audio: 'mp3 wav ogg aac flac m4a opus',
  pdf: 'pdf', text: 'txt md log ini cfg doc docx rtf odt', archive: 'zip rar 7z tar gz', sheet: 'csv xls xlsx xlsm ods',
  code: 'html htm css scss c h cpp hpp cc py js mjs jsx ts tsx java cs go rs php rb sh bat ps1 swift kt dart lua r sql json xml yml yaml toml vue svelte',
};
const MAP = Object.fromEntries(Object.entries(TYPES).flatMap(([t, l]) => l.split(' ').map(e => [e, t])));
export const ext = name => (name.includes('.') ? name.split('.').pop().toLowerCase() : '');
export const typeOf = item => (item.is_dir ? 'folder' : MAP[ext(item.name)] || 'other');
const PLAIN = new Set('txt md log ini cfg csv gitignore env'.split(' '));
export const editable = item => !item.is_dir && item.size < 2e6 && (typeOf(item) === 'code' || PLAIN.has(ext(item.name)) || (ext(item.name) === '' && item.size < 2e5));
export const TYPE_NAMES = { folder: 'Folders', image: 'Photos', video: 'Videos', audio: 'Music', pdf: 'PDFs', text: 'Text', code: 'Code', sheet: 'Sheets', archive: 'Zips', other: 'Other' };

export const join = (...p) => p.filter(Boolean).join('/');
export const fileUrl = (path, download) => '/files/' + path.split('/').map(encodeURIComponent).join('/') + (download ? '?download=1' : '');
export const thumbUrl = (path, item) => (/\.(svg|ico|avif)$/i.test(path) ? fileUrl(path) : `/api/thumb?path=${encodeURIComponent(path)}&v=${item.mtime || 0}`);

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* plain http has no clipboard API */ }
  const t = h('textarea', { style: { position: 'fixed', top: '0', opacity: '0' }, readOnly: true });
  t.value = text;
  (document.querySelector('.layer:last-of-type') || document.body).append(t);
  t.select();
  const ok = document.execCommand('copy');
  t.remove();
  return ok;
}
export function saveAs(url, name) {
  const a = h('a', { href: url, download: name || '' });
  document.body.append(a); a.click(); a.remove();
}

// Press and hold for touch, right click for a mouse: one callback for both.
export function onHold(el, pick, run) {
  let timer, x, y, fired = 0;
  // Lifting the finger after a hold must not press whatever just appeared under it.
  const mute = () => { const eat = e => { e.stopPropagation(); e.preventDefault(); }, up = () => setTimeout(() => removeEventListener('click', eat, true), 320); addEventListener('click', eat, true); addEventListener('pointerup', up, { capture: true, once: true }); addEventListener('pointercancel', up, { capture: true, once: true }); };
  const stop = () => { clearTimeout(timer); timer = 0; };
  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    const hit = pick(e.target); if (!hit) return;
    x = e.clientX; y = e.clientY;
    hit.classList.add('pressing');
    timer = setTimeout(() => { fired = Date.now(); hit.classList.remove('pressing'); mute(); run(hit, e, true); }, 420);
    const end = () => { hit.classList.remove('pressing'); stop(); };
    el.addEventListener('pointerup', end, { once: true }); el.addEventListener('pointercancel', end, { once: true });
  });
  el.addEventListener('pointermove', e => { if (timer && Math.hypot(e.clientX - x, e.clientY - y) > 9) { stop(); $$('.pressing', el).forEach(n => n.classList.remove('pressing')); } });
  el.addEventListener('contextmenu', e => {
    const hit = pick(e.target); if (!hit) return;
    e.preventDefault();
    if (Date.now() - fired > 900) run(hit, e, false);
  });
  el.addEventListener('click', e => { if (Date.now() - fired < 700) { e.stopPropagation(); e.preventDefault(); } }, true);
}
