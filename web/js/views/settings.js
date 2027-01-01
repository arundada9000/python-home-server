import { btn, fill, h } from '../dom.js';
import { windowFace } from '../art.js';
import { me, post, refreshMe } from '../api.js';
import { iam, live } from '../live.js';
import { feel } from '../feel.js';
import { ask, segments, sheet, toast, toggle } from '../ui.js';
import { pref, setPref } from '../prefs.js';
import { canInstall, install } from '../install.js';

export async function signIn() {
  const ok = await ask({ title: 'Sign in as admin', text: 'The key is in config.json on the computer that runs the server.', input: { type: 'password', label: 'Admin key', placeholder: 'Admin key' }, yes: 'Unlock', check: async key => { try { await post('/api/login', { key }); } catch (e) { return e.message; } } });
  if (ok) { await refreshMe(); feel('landed'); toast('You\'re the admin now'); dispatchEvent(new Event('redraw')); }
}
export async function rename() {
  const n = await ask({ title: 'What should people call you?', input: { value: me.name, max: 40, placeholder: 'Your name' }, yes: 'Save' });
  if (n) { me.name = n; localStorage.setItem('sajilo.name', n); iam(); dispatchEvent(new Event('named')); feel('clip'); }
  return n;
}
export function settings() {
  const who = h('div', { class: 'row' });
  const drawWho = () => fill(who, windowFace(me.name, live.color, 64), h('div', { class: 'grow' }, h('strong', {}, me.name), h('small', { style: { display: 'block' } }, me.admin ? 'Admin' : 'This device')), btn('Rename', 'edit', async () => { await rename(); drawWho(); }));
  drawWho(); const part = (t, ...k) => h('section', { class: 'part' }, h('h3', {}, t), ...k), onoff = (k, label, note) => toggle(label, pref(k) === 'on', v => setPref(k, v ? 'on' : 'off'), note);
  const s = sheet({ title: 'Settings', body: [who, part('Sky', segments('Sky', [['sun', 'Follow the sun'], ['day', 'Day'], ['night', 'Night']], pref('sky'), v => setPref('sky', v))), part('Feel', onoff('sound', 'Sounds', 'Pegs, flaps and splashes'), onoff('haptics', 'Vibration', 'On phones that support it'), onoff('motion', 'Movement', 'Wind, swinging and slides'), onoff('peg', 'Clothes-peg pointer', 'Only with a mouse')),
    part('This device', h('div', { class: 'row' }, canInstall() && btn('Install the app', 'install', () => { s.close(); install(); }, 'main'), me.admin ? btn('Sign out of admin', 'unlock', async () => { await post('/api/logout'); location.reload(); }) : btn('Sign in as admin', 'lock', () => { s.close(); signIn(); }), btn('Show the tour', 'help', () => { s.close(); import('./tour.js').then(t => t.tour()); })), h('p', { style: { 'margin-top': '.8rem' } }, me.admin ? 'You can erase for good, open hidden folders and lock devices out. ' : 'You\'re a guest here. Guests share files, and the admin looks after the line. ', h('a', { href: '/site/blog/admin-and-guests/' }, 'Who can do what'))),
    part('About', h('p', {}, `SajiloCloud ${me.info?.version || ''}, made by `, h('a', { href: '/site/developer/' }, 'Arun Neupane'), ' in Kathmandu.'), h('p', { class: 'row', style: { 'margin-top': '.6rem' } }, ['help', 'blog', 'privacy', 'terms'].map(x => h('a', { href: `/site/${x}/` }, x === 'help' ? 'Guide' : x[0].toUpperCase() + x.slice(1)))))] });
}
