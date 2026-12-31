// Links and bits of text the whole house keeps needing.
import { btn, copyText, fill, h, iconBtn } from '../dom.js';
import { loader, scenes } from '../art.js';
import { get, may, post } from '../api.js';
import { on } from '../live.js';
import { feel } from '../feel.js';
import { ask, menu, nothing, oops, sheet, toast } from '../ui.js';
import { throwTo } from './throw.js';
let rows = [], q = '', tag = '';
const href = v => (/^https?:\/\//i.test(v) ? v : /^[\w.-]+\.\w+(:\d+)?(\/|$)/.test(v) ? `http://${v}` : '');

export function links(el) {
  const holder = h('div', {}, loader()), chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Topics' }), find = h('input', { class: 'field', placeholder: 'Find a link', type: 'text', 'aria-label': 'Find a link', style: { 'max-width': '20rem' } });
  find.value = q; find.addEventListener('input', () => { q = find.value; draw(); });
  const save = async next => { try { await post('/api/portal_data', { links: next }); rows = next; feel('clip', 'clip'); draw(); return true; } catch (e) { oops(e); return false; } };
  const form = (it) => {
    const f = (label, key, more = {}) => { const i = h(more.area ? 'textarea' : 'input', { class: 'field', maxlength: 4000, placeholder: more.hint || '', rows: 3 }); i.value = key === 'tags' ? (it?.tags || []).join(', ') : it?.[key] || ''; return [h('label', { style: { display: 'grid', gap: '.25rem', 'margin-bottom': '1rem', 'font-weight': '600' } }, label, i), i]; };
    const [a, title] = f('Name', 'title', { hint: 'Router settings' }), [b, value] = f('Link or text', 'value', { hint: 'https://… or any text worth keeping', area: true }), [c, desc] = f('What it\'s for', 'desc', {}), [d, tags] = f('Topics, with commas between', 'tags', { hint: 'home, wifi' });
    const s = sheet({ title: it ? 'Edit' : 'Pin something', body: [a, b, c, d], actions: [btn('Save', 'check', async () => { if (!title.value.trim() || !value.value.trim()) { toast('It needs a name and a link or text', { kind: 'bad' }); return; } const v = value.value.trim(), x = { ...(it || {}), title: title.value.trim(), value: v, type: href(v) ? 'url' : 'text', desc: desc.value.trim(), tags: tags.value.split(',').map(t => t.trim()).filter(Boolean) }; if (await save(it ? rows.map(r => (r === it ? x : r)) : [x, ...rows])) s.close(); }, 'main')] });
  };
  const card = it => { const u = href(String(it.value || '')); return h('article', { class: 'tag' }, h('h3', {}, it.title), h('p', {}, it.desc || it.description || (u ? u.replace(/^https?:\/\/(www\.)?/, '') : '')), !u && h('p', { style: { color: 'var(--ink)' } }, it.value), h('div', { class: 'row' }, u ? h('a', { class: 'btn plain', href: u, target: '_blank', rel: 'noopener noreferrer' }, 'Open') : btn('Copy', '', async () => toast(await copyText(it.value) ? 'Copied' : 'Your browser blocked copying'), 'plain'),
    iconBtn(`More for ${it.title}`, 'more', e => menu(e.currentTarget, [{ label: 'Copy', icon: 'copy', run: async () => toast(await copyText(it.value) ? 'Copied' : 'Your browser blocked copying') }, { label: 'Throw to a neighbour', icon: 'throw', run: () => throwTo({ text: String(it.value) }) }, may('edit') && { label: 'Edit', icon: 'edit', run: () => form(it) }, may('edit') && { label: 'Remove', icon: 'bucket', danger: true, run: async () => { if (await ask({ title: `Remove ${it.title}?`, text: 'It disappears for everyone.', yes: 'Remove', danger: true })) save(rows.filter(r => r !== it)); } }], { title: it.title })))); };
  const draw = () => {
    const all = [...new Set(rows.flatMap(r => r.tags || []))].sort((a, b) => a.localeCompare(b)); if (tag && !all.includes(tag)) tag = '';
    chips.hidden = !all.length; fill(chips, ['', ...all].map(t => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(tag === t), onclick: () => { tag = t; feel('flap'); draw(); } }, t || 'Everything')));
    const k = q.toLowerCase(), seen = rows.filter(r => (!tag || r.tags?.includes(tag)) && (!k || `${r.title} ${r.value} ${r.desc || ''} ${(r.tags || []).join(' ')}`.toLowerCase().includes(k)));
    fill(holder, seen.length ? h('div', { class: 'tags' }, seen.map(card)) : nothing(rows.length ? scenes.search() : scenes.empty(), rows.length ? 'No link like that' : 'Nothing pinned yet', rows.length ? 'Try another word or topic.' : 'Keep the router page, the school portal or the Wi-Fi password here.', may('edit') && !rows.length && btn('Pin something', 'plus', () => form(), 'main')));
  };
  const load = async () => { try { rows = (await get('/api/portal_data')).links; draw(); } catch (e) { fill(holder, nothing(scenes.snapped(), 'Couldn\'t fetch the links', e.message, btn('Try again', 'restore', load, 'main'))); } };
  fill(el, h('div', { class: 'view-head' }, h('h1', {}, 'Links'), find, may('edit') && btn('Pin something', 'plus', () => form(), 'main')), chips, holder); load();
  return on('links', load);
}
