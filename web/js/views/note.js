// One note for the whole house. Two people can type at once and both keep their words.
import { copyText, fill, h, iconBtn, saveAs } from '../dom.js';
import { peg } from '../art.js';
import { enter, live, on, send } from '../live.js';
import { ask, toast } from '../ui.js';
import { feel } from '../feel.js';
import { apply, compose, diff, shift, transform } from '../textops.js';
import { here } from './board.js';

export function note(el) {
  const area = h('textarea', { 'aria-label': 'Shared note', placeholder: 'Shopping list, Wi-Fi password, a poem. Everyone on this Wi-Fi sees it as you type.', readOnly: true, spellcheck: false });
  const status = h('span', { role: 'status' }), count = h('span'), people = h('div', { class: 'here' });
  let rev = 0, flying = null, waiting = null, last = '', timer, quiet;
  const tell = t => { status.textContent = t; }, tally = () => { const w = area.value.trim().split(/\s+/).filter(Boolean).length; count.textContent = `${w} ${w === 1 ? 'word' : 'words'}`; };
  const push = () => { if (flying || !waiting) return; flying = waiting; waiting = null; if (!send({ type: 'op', rev, ops: flying })) tell('Waiting for the line…'); };
  area.addEventListener('input', () => { const op = diff(last, area.value); last = area.value; waiting = waiting ? compose(waiting, op) : op; tell('Saving…'); tally(); clearTimeout(timer); timer = setTimeout(push, 60); });
  const offs = [here(people),
    on('note', m => {
      const mineToo = (flying || waiting) && last !== m.text ? last : null;
      rev = m.rev; flying = waiting = null; area.value = last = m.text; area.readOnly = false; tell(m.problem ? 'Refreshed from the server' : 'Saved'); tally();
      // Words typed while the line was down go back in only if the shared note is still what it was.
      if (mineToo !== null) copyOffer(mineToo);
    }),
    on('ack', m => { rev = m.rev; flying = null; if (waiting) push(); else tell('Saved'); }),
    on('op', m => {
      let { ops } = m; rev = m.rev;
      // `ops` was first on the server, so it wins ties, exactly as the server decided.
      if (flying) { const [o, f] = transform(ops, flying); ops = o; flying = f; }
      if (waiting) { const [o, w] = transform(ops, waiting); ops = o; waiting = w; }
      const [a, b, top] = [area.selectionStart, area.selectionEnd, area.scrollTop];
      last = apply(last, ops); area.value = last; area.setSelectionRange(shift(a, ops), shift(b, ops)); area.scrollTop = top; tell(`${m.name} is writing`); tally(); clearTimeout(quiet); quiet = setTimeout(() => !flying && !waiting && tell('Saved'), 1500);
    }),
    on('state', ok => { area.readOnly = true; tell(ok ? 'Back on the line' : 'The live line is down. Reconnecting…'); })];
  const copyOffer = text => toast('The note changed while you were away', { kind: 'bad', action: 'Copy my version', run: async () => toast(await copyText(text) ? 'Your version is copied' : 'Your browser blocked copying'), ms: 20000 });
  const wipe = async () => { if (!area.value) return toast('The note is already blank'); if (!await ask({ title: 'Clear the whole note?', text: 'It clears for everyone.', yes: 'Clear it', danger: true })) return; area.value = ''; area.dispatchEvent(new Event('input')); feel('splash'); };
  fill(el, h('div', { class: 'view-head' }, h('h1', {}, 'The note'), people, iconBtn('Copy everything', 'copy', async () => { toast(await copyText(area.value) ? 'Copied' : 'Your browser blocked copying'); }), iconBtn('Download', 'download', () => { const u = URL.createObjectURL(new Blob([area.value], { type: 'text/plain' })); saveAs(u, 'Shared note.txt'); setTimeout(() => URL.revokeObjectURL(u), 9000); }), iconBtn('Clear', 'bucket', wipe)),
    h('div', { class: 'notepad' }, [12, 88].map(x => { const p = peg(); p.style.left = `calc(${x}% - 7px)`; return p; }), area, h('footer', {}, status, h('span', { class: 'grow' }), count)));
  tell(live.on ? 'Fetching the note…' : 'The live line is down. Reconnecting…'); enter('note');
  return () => { clearTimeout(timer); clearTimeout(quiet); push(); offs.forEach(f => f()); enter(''); };
}
