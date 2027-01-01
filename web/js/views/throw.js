// Throw a file, link or message across the roof to one person.
import { copyText, fileUrl, h, saveAs, typeOf } from '../dom.js';
import { cloth, jhola, windowFace, scenes } from '../art.js';
import { across } from '../motion.js';
import { ask, nothing, sheet, toast } from '../ui.js';
import { live, on, others, send } from '../live.js';
import { feel } from '../feel.js';

const washOf = item => { const t = item.text ? 'text' : typeOf(item), w = h('div', { class: `wash t-${t}` }); w.innerHTML = t === 'folder' ? jhola : cloth(t); return w; };

export function throwTo(item) {
  const list = h('div', { class: 'homes' });
  const body = h('div', {});
  const draw = () => { const who = others(); list.replaceChildren(...who.map(p => h('button', { type: 'button', class: 'home', onclick: () => { s.close(); send({ type: 'throw', to: p.id, item }); feel('flap', 'clip'); across(washOf(item)); } }, windowFace(p.name, p.color, 72), h('b', {}, p.name), h('small', {}, p.kind)))); body.replaceChildren(who.length ? list : nothing(scenes.alone(), 'Nobody else is on the roof', live.on ? 'Open SajiloCloud on another device on this Wi-Fi, and it appears here.' : 'Live tools aren\'t connected right now.')); };
  const off = on('people', draw);
  const s = sheet({ title: item.text ? 'Throw this message to' : `Throw ${item.name} to`, body, onclose: off }); draw();
}
export async function throwText() { const text = await ask({ title: 'Throw a message', text: 'A link, a Wi-Fi password, an address. It lands on their screen.', input: { placeholder: 'Type or paste it here', max: 20000 }, yes: 'Choose who' }); if (text) throwTo({ text }); }

on('throw_landed', m => { feel('landed'); toast(`It landed at ${m.to}'s window`); });
on('throw_missed', () => toast('They just left the roof. Try again when they\'re back.', { kind: 'bad' }));
on('catch', async m => {
  feel('flap', 'done'); const face = windowFace(m.from, m.color, 64), { item } = m; await across(washOf(item), false);
  if (item.text) {
    const link = /^https?:\/\/\S+$/i.test(item.text.trim()) && item.text.trim();
    if (await ask({ title: `${m.from} threw you something`, text: item.text, art: face, yes: link ? 'Open link' : 'Copy', no: 'Close' })) link ? open(link, '_blank', 'noopener') : toast(await copyText(item.text) ? 'Copied' : 'Your browser blocked copying');
  } else if (await ask({ title: `${m.from} threw you ${item.is_dir ? 'a folder' : 'a file'}`, text: item.name, art: face, yes: item.is_dir ? 'Open it' : 'Download', no: 'Not now' })) {
    if (item.is_dir) location.hash = '#/f/' + item.path.split('/').map(encodeURIComponent).join('/'); else saveAs(fileUrl(item.path, true), item.name);
  }
});
