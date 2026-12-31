// A pocket reference of commands that works with no internet.
import { copyText, fill, h, iconBtn, btn, plural } from '../dom.js';
import { loader, scenes } from '../art.js';
import { feel } from '../feel.js';
import { ask, nothing, toast } from '../ui.js';
const SETS = [['git', 'Git'], ['linux', 'Linux'], ['windows', 'Windows'], ['mac', 'macOS'], ['npm', 'npm'], ['pnpm', 'pnpm'], ['nextjs', 'Next.js'], ['vscode', 'VS Code'], ['davinci', 'DaVinci Resolve']];
const cache = {}, favs = new Set(JSON.parse(localStorage.getItem('favCommands') || '[]')); let set = 'git', q = '';
export function commands(el) {
  const list = h('ul', { class: 'cmds' }), holder = h('div', {}, loader()), chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Reference' }), count = h('small');
  const find = h('input', { class: 'field', placeholder: 'What do you want to do?', 'aria-label': 'Find a command', style: { 'max-width': '24rem' } }); find.value = q; find.addEventListener('input', () => { q = find.value; draw(); });
  const copy = async cmd => { let out = cmd; for (const gap of new Set(cmd.match(/<[^<>]+>/g) || [])) { const v = await ask({ title: gap.slice(1, -1).replace(/_/g, ' '), text: cmd, input: { label: gap, max: 400 }, yes: 'Next' }); if (v === null) return; out = out.replaceAll(gap, v); } toast(await copyText(out) ? `Copied: ${out}` : 'Your browser blocked copying'); feel('clip', 'clip'); };
  const draw = () => {
    fill(chips, [['fav', `Pegged ${favs.size || ''}`.trim()], ...SETS].map(([k, n]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(k === set), onclick: () => { set = k; feel('flap'); load(); } }, n)));
    const words = q.toLowerCase().split(/\s+/).filter(Boolean), pool = set === 'fav' ? Object.values(cache).flat().filter(c => favs.has(c.command)) : cache[set] || [];
    const hit = pool.filter(c => { const t = `${c.command} ${c.description} ${(c.tags || []).join(' ')}`.toLowerCase(); return words.every(w => t.includes(w)); });
    count.textContent = plural(hit.length, 'command');
    fill(holder, hit.length ? fill(list, hit.map(c => h('li', { class: 'cmd' }, h('div', {}, h('code', {}, c.command), h('p', {}, c.description)), iconBtn(favs.has(c.command) ? 'Unpeg' : 'Peg for later', 'pin', e => { favs.has(c.command) ? favs.delete(c.command) : favs.add(c.command); localStorage.setItem('favCommands', JSON.stringify([...favs])); feel('clip'); const y = scrollY; draw(); scrollTo(0, y); e.stopPropagation(); }, favs.has(c.command) ? 'on' : ''), iconBtn('Copy', 'copy', () => copy(c.command))))) : nothing(scenes.search(), set === 'fav' && !favs.size ? 'Nothing pegged yet' : 'No command like that', set === 'fav' ? 'Press the pin beside a command to keep it here.' : 'Try another word, or a different reference.', q && btn('Clear search', 'x', () => { q = find.value = ''; draw(); })));
  };
  const load = async () => { try { await Promise.all((set === 'fav' ? SETS.map(s => s[0]) : [set]).map(async k => { cache[k] ||= await fetch(`/data/commands/${k}.json`).then(r => { if (!r.ok) throw new Error('This reference didn\'t load.'); return r.json(); }); })); draw(); } catch (e) { fill(holder, nothing(scenes.snapped(), 'Couldn\'t fetch the commands', e.message, btn('Try again', 'restore', load, 'main'))); } };
  fill(el, h('div', { class: 'view-head' }, h('h1', {}, 'Commands'), find, count), chips, holder); load();
}
