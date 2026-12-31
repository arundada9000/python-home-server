// The live line: who is here, what they draw, type and throw.
import { me } from './api.js';
const hooks = new Map();
export const live = { on: false, id: 0, color: '#2743d9', people: [], room: '' };
let ws, tries = 0, timer, beat;

export const on = (type, fn) => { if (!hooks.has(type)) hooks.set(type, new Set()); hooks.get(type).add(fn); return () => hooks.get(type).delete(fn); };
const tell = (type, data) => hooks.get(type)?.forEach(fn => fn(data));
export const send = m => ws?.readyState === 1 && (ws.send(JSON.stringify(m)), true);
export const kind = () => (/iPad|Tablet/i.test(navigator.userAgent) ? 'tablet' : /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'phone' : 'computer');
export const iam = () => send({ type: 'iam', name: me.name, kind: kind() });
export function enter(room) { live.room = room; send({ type: 'room', room }); }
export const others = () => live.people.filter(p => p.id !== live.id);

export function connect() {
  clearTimeout(timer);
  if (!me.info?.live || (ws && ws.readyState < 2)) return;
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.hostname.includes(':') ? `[${location.hostname}]` : location.hostname}:${me.info.ws_port}`);
  ws.onopen = () => { tries = 0; live.on = true; iam(); if (live.room) enter(live.room); tell('state', true); clearInterval(beat); beat = setInterval(() => send({ type: 'ping' }), 20000); };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.type === 'hello') { live.id = m.id; live.color = m.color; }
    if (m.type === 'people') live.people = m.people;
    tell(m.type, m);
  };
  ws.onclose = () => { clearInterval(beat); const was = live.on; live.on = false; live.people = []; if (was) { tell('state', false); tell('people', { people: [] }); } timer = setTimeout(connect, Math.min(15000, 800 * 2 ** tries++)); };
}
addEventListener('online', () => { tries = 0; connect(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tries = 0; connect(); } });
