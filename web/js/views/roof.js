// The roof: who is on the line, how full the tank is, and what happened lately.
import { ago, btn, copyText, fill, h, size } from '../dom.js';
import { loader, scenes, tank, windowFace } from '../art.js';
import { get, me, post } from '../api.js';
import { live, on, send } from '../live.js';
import { ask, menu, nothing, oops, toast } from '../ui.js';
import { throwText } from './throw.js';
import { signIn } from './settings.js';
const VERB = { Upload: 'hung up', Delete: 'put in the bucket:', 'Batch Delete': 'put in the bucket:', Rename: 'renamed', Move: 'moved', Copy: 'copied', Save: 'saved', Restore: 'hung back up', Erase: 'erased', 'New folder': 'made the folder' };
export function roof(el) {
  const homes = h('div', {}, loader('Looking across the roofs')), gauges = h('div', { class: 'gauges' }), log = h('ol', { class: 'log' }); let devices = [], dead = false;
  const face = d => h('button', { type: 'button', class: `home ${d.online ? '' : 'away'}`, onclick: e => {
    const p = live.people.find(x => x.name === d.name && x.id !== live.id);
    menu(e.currentTarget, [p && { label: 'Throw a message', icon: 'throw', run: async () => { const text = await ask({ title: `Throw to ${d.name}`, input: { max: 20000, placeholder: 'Type or paste it here' }, yes: 'Throw' }); if (text) { send({ type: 'throw', to: p.id, item: { text } }); } } }, me.admin && { label: `Copy address ${d.ip}`, icon: 'copy', run: async () => { await copyText(d.ip); toast('Copied'); } },
      me.admin && { label: d.blocked ? 'Let back in' : 'Lock out', icon: d.blocked ? 'unlock' : 'lock', danger: !d.blocked, run: async () => { if (!d.blocked && !await ask({ title: `Lock out ${d.name || d.ip}?`, text: 'They can\'t open anything here until you let them back in.', yes: 'Lock out', danger: true })) return; try { await post('/api/neighbours', { ip: d.ip, blocked: !d.blocked }); load(); } catch (x) { oops(x); } } }, !p && !me.admin && { label: d.online ? 'On the line now' : `Last here ${ago(d.last)}`, icon: 'clock', run() {} }], { title: d.name || d.system }); } },
  windowFace(d.name || d.system, live.people.find(x => x.name === d.name)?.color, 82), h('b', {}, d.name || 'No name yet'), h('small', {}, d.blocked ? 'Locked out' : d.online ? d.system : `${d.system}, ${ago(d.last)}`, me.admin && d.sent + d.received > 0 && h('span', { style: { display: 'block' } }, `${size(d.sent)} down, ${size(d.received)} up`)));
  const load = async () => {
    try {
      const [n, sys, acts] = await Promise.all([get('/api/neighbours'), get('/api/sysinfo'), get('/api/activity')]); if (dead) return; devices = n;
      fill(homes, devices.length ? h('div', { class: 'homes' }, devices.map(face)) : nothing(scenes.alone(), 'Nobody here yet'));
      const g = (pct, name, note) => pct !== null && h('div', { class: 'gauge' }, tank(pct, 84), h('span', {}, `${Math.round(pct)}%`), h('small', {}, name), note && h('small', {}, note));
      fill(gauges, g(sys.disk.percent, 'Disk', `${size(sys.disk.free)} free`), g(sys.ram, 'Memory'), g(sys.cpu, 'Processor'));
      fill(log, acts.length ? acts.map(a => h('li', {}, h('b', {}, a.user), ` ${VERB[a.action] || a.action.toLowerCase()} ${a.filename}`, h('small', {}, `${a.timestamp}${a.ip ? ` · ${a.ip}` : ''}`))) : h('li', {}, 'Nothing has happened yet.'));
    } catch (e) { if (!dead) fill(homes, nothing(scenes.snapped(), 'Can\'t see the roofs', e.message, btn('Try again', 'restore', load, 'main'))); }
  };
  fill(el, h('div', { class: 'view-head' }, h('h1', {}, 'The roof'), btn('Throw a message', 'throw', throwText), me.admin ? btn('Sign out', 'unlock', async () => { await post('/api/logout'); location.reload(); }) : btn('Admin', 'lock', signIn), h('p', {}, me.admin ? 'You\'re signed in as admin. Pick a window to lock a device out.' : 'Each window is a device that has used this server. Lit ones are here now.')),
    h('div', { class: 'roof' }, h('div', {}, homes, h('section', { class: 'part' }, h('h3', {}, 'Lately'), log)), h('div', {}, h('h3', { style: { 'margin-bottom': '1rem' } }, 'The server'), gauges, h('section', { class: 'part steps', style: { 'justify-items': 'start', 'text-align': 'left' } }, h('h3', {}, 'Bring someone up'), h('img', { class: 'welcome-qr', style: { margin: '0' }, src: '/api/qr', alt: `QR code for ${me.info.url}` }), h('p', {}, h('strong', { style: { color: 'var(--ink)' } }, me.info.url), me.info.names.length ? ` or http://${me.info.names[0]}${/:\d+$/.exec(me.info.url)?.[0] || ''}` : ''), btn('Copy address', 'copy', async () => toast(await copyText(me.info.url) ? 'Copied' : 'Your browser blocked copying'))))));
  load(); const t = setInterval(() => !document.hidden && load(), 8000), off = on('people', load);
  return () => { dead = true; clearInterval(t); off(); };
}
