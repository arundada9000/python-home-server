// Find a file or do anything, from the keyboard.
import { fill, fileUrl, h, icon, join, typeOf, editable } from '../dom.js';
import { get } from '../api.js';
import { openFull } from '../ui.js';
import { buzz } from '../feel.js';
const ICON = { folder: 'folder', image: 'board', video: 'play', audio: 'sound', code: 'commands' };
export function palette(acts) {
  const input = h('input', { type: 'text', placeholder: 'Find a file, or type what you want to do', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'finds', 'aria-label': 'Find', autocomplete: 'off', spellcheck: false, enterkeyhint: 'search' });
  const list = h('ul', { id: 'finds', role: 'listbox' }), box = h('div', { class: 'palette' }, input, list); let rows = [], at = 0, ctl, timer, files = [];
  const layer = openFull(box, 'Find'); input.focus(); layer.layer.classList.replace('is-full', 'is-find');
  const run = r => { if (!r) return; layer.close(); buzz(); r.run(); };
  const mark = () => [...list.children].forEach((li, i) => { li.setAttribute('aria-selected', String(i === at)); if (i === at) { input.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); } });
  const draw = note => {
    const q = input.value.trim().toLowerCase(), hit = acts.filter(a => !q || q.split(/\s+/).every(w => `${a.label} ${a.also || ''}`.toLowerCase().includes(w)));
    rows = [...(q ? files : []), ...hit.slice(0, q ? 6 : 30)]; if (q) rows.push({ label: `Search every folder for “${input.value.trim()}”`, icon: 'search', run: () => { location.hash = `#/search/${encodeURIComponent(input.value.trim())}`; } });
    at = Math.min(at, rows.length - 1); fill(list, rows.map((r, i) => h('li', { id: `find${i}`, role: 'option', onclick: () => run(r), onpointermove: () => { if (at !== i) { at = i; mark(); } } }, icon(r.icon || 'right'), h('span', {}, r.label, r.note && h('small', {}, r.note)), r.key && h('kbd', {}, r.key)))); mark();
    if (note) list.append(h('p', { class: 'quiet' }, note));
  };
  input.addEventListener('input', async () => {
    if (input.value.trim().length === 5) { const m = await import('../dusk.js'); if (m.knows(input.value.trim())) { clearTimeout(timer); ctl?.abort(); layer.close(); return m.dusk(); } }
    at = 0; clearTimeout(timer); ctl?.abort(); const q = input.value.trim(); if (!q) { files = []; return draw(); } draw();
    timer = setTimeout(async () => { ctl = new AbortController(); try { const r = await get('/api/search', { q }, ctl.signal); files = r.slice(0, 8).map(f => { const p = join(f.path, f.name); return { label: f.name, note: f.path || 'Home', icon: ICON[typeOf(f)] || 'note', run: async () => { if (f.is_dir) { location.hash = '#/f/' + p.split('/').map(encodeURIComponent).join('/'); return; } const item = { ...f, path: p }; if (editable(f)) (await import('./editor.js')).edit(item); else if (['image', 'video', 'audio', 'pdf'].includes(typeOf(f))) { const F = await import('./files.js'); (await import('./viewer.js')).view([item], 0, { onDetails() { location.hash = '#/f/' + f.path.split('/').map(encodeURIComponent).join('/'); }, onMenu: F.itemMenu }); } else open(fileUrl(p, true), '_self'); } }; }); draw(); } catch (e) { if (e.name !== 'AbortError') draw(e.message); } }, 130);
  });
  box.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); at = (at + d + rows.length) % rows.length; mark(); } else if (e.key === 'Enter') { e.preventDefault(); run(rows[at]); } });
  draw();
}
