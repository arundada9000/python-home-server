// The basket: resumable uploads, three at a time.
import { h, icon, iconBtn, size, plural, wait, $ } from '../dom.js';
import { me } from '../api.js';
import { feel, gust } from '../feel.js';
import { oops } from '../ui.js';
import { soap } from '../motion.js';

const PIECE = 4 * 1024 * 1024;
const jobs = []; let running = 0, box, lock;

const idFor = async (file, path) => {
  let n = 5381n; for (const c of `${path}|${file.name}|${file.size}|${file.lastModified}`) n = (n * 33n ^ BigInt(c.codePointAt(0))) & 0xffffffffffffffffn;
  return 'up' + n.toString(36).padStart(14, '0');
};
export const uploading = () => jobs.some(j => j.state === 'going' || j.state === 'waiting');
addEventListener('beforeunload', e => { if (uploading()) e.preventDefault(); });

export function upload(list, folder, done) {
  const files = [...list]; if (!files.length) return;
  for (const f of files) {
    const file = f.file || f, name = f.name || file.name;
    jobs.push({ file, name, folder, sent: 0, state: 'waiting', done });
  }
  draw(); feel('pulley'); pump();
}
function pump() {
  while (running < 3) {
    const job = jobs.find(j => j.state === 'waiting'); if (!job) break;
    running++; job.state = 'going';
    run(job).catch(e => { if (job.state !== 'stopped') { job.state = 'failed'; job.why = e.message; feel('no'); } }).finally(() => { running--; paint(job); pump(); head(); });
  }
  if (uploading()) navigator.wakeLock?.request('screen').then(l => { lock ||= l; }).catch(() => {}); else { lock?.release(); lock = null; }
}
function sendPiece(job, url, blob) {
  return new Promise((ok, no) => {
    const x = job.xhr = new XMLHttpRequest(), base = job.sent;
    x.open('POST', url); x.setRequestHeader('X-Sajilo-Name', encodeURIComponent(me.name)); x.setRequestHeader('Content-Type', 'application/octet-stream');
    x.upload.onprogress = e => { job.sent = base + e.loaded; paint(job); gust(.5); };
    x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch { /* handled below */ } if (x.status === 200 || (x.status === 409 && 'have' in d)) ok(d); else no(Object.assign(new Error(d.error || `The server said ${x.status}.`), { final: true })); };
    x.onerror = () => { job.sent = base; no(new Error('The line dropped.')); }; x.onabort = () => no(Object.assign(new Error('Stopped'), { final: true }));
    x.send(blob);
  });
}
async function run(job) {
  const { file } = job, id = await idFor(file, `${job.folder}/${job.name}`);
  const url = o => '/api/upload_chunk?' + new URLSearchParams({ id, path: job.folder, name: job.name, total: file.size, offset: o });
  let tries = 0, known = false;
  for (;;) {
    try {
      if (!known) { const r = await sendPiece(job, url(0) + '&ask=1', null); job.sent = Math.min(r.have || 0, file.size); if (job.sent === file.size && file.size) job.sent = 0; known = true; }
      const at = job.sent, r = await sendPiece(job, url(at), file.slice(at, at + PIECE));
      tries = 0; job.sent = r.have;
      if (r.done) { job.state = 'done'; feel('clip', 'clip'); job.done?.(r); return; }
    } catch (e) {
      if (e.final || ++tries > 6) throw e;
      job.why = 'The line dropped. Trying again…'; paint(job); known = false; await wait(700 * 2 ** tries); job.why = '';
    }
  }
}
function draw() {
  if (!box) {
    box = h('section', { class: 'basket', 'aria-label': 'Uploads' }, h('header', {}, h('b', { 'aria-live': 'polite' }), iconBtn('Close', 'x', () => { if (uploading()) return oops(new Error('Still uploading. Stop the files first, or let them finish.')); box.remove(); box = null; jobs.length = 0; })), h('ol'));
    $('#app').append(box);
  }
  for (const j of jobs) if (!j.el) {
    j.bar = h('div', { class: 'haul' }, h('i')); j.note = h('small');
    j.act = h('button', { type: 'button', class: 'icon-btn', onclick: () => { if (j.state === 'failed' || j.state === 'stopped') { j.state = 'waiting'; j.why = ''; paint(j); pump(); } else if (j.state !== 'done') { const was = j.state; j.state = 'stopped'; if (was === 'going') j.xhr?.abort(); paint(j); head(); } } });
    j.el = h('li', {}, h('span', { title: j.name }, j.name), j.act, j.bar, j.note);
    $('ol', box).append(j.el); paint(j);
  }
  head();
}
function paint(j) {
  if (!j.el) return;
  j.el.className = j.state; j.bar.style.setProperty('--p', j.file.size ? j.sent / j.file.size : j.state === 'done' ? 1 : 0);
  j.note.textContent = j.why || { waiting: 'Waiting', going: `${size(j.sent)} of ${size(j.file.size)}`, done: `On the line · ${size(j.file.size)}`, stopped: 'Stopped. It can carry on from here.' }[j.state] || 'Failed';
  const act = { waiting: ['Stop', 'x'], going: ['Stop', 'x'], failed: ['Try again', 'restore'], stopped: ['Carry on', 'play'], done: ['Done', 'check'] }[j.state];
  if (j.act.dataset.tip !== act[0]) { j.act.dataset.tip = act[0]; j.act.setAttribute('aria-label', act[0]); j.act.replaceChildren(icon(act[1])); }
}
function head() {
  if (!box) return;
  const left = jobs.filter(j => j.state === 'going' || j.state === 'waiting').length, bad = jobs.filter(j => j.state === 'failed').length;
  $('b', box).textContent = left ? `Hauling up ${plural(left, 'file')}` : bad ? `${plural(bad, 'file')} didn't make it` : 'All on the line';
  if (!left && !bad && !box.dataset.bye) { box.dataset.bye = 1; soap($('b', box), 10); const b = box; setTimeout(() => { if (b === box && !uploading()) { b.remove(); box = null; jobs.length = 0; } else delete b.dataset.bye; }, 3500); }
}
// Turn a drop into a flat list, keeping folder names.
export async function fromDrop(data) {
  const entries = [...data.items].map(i => i.webkitGetAsEntry?.()).filter(Boolean);
  if (!entries.length) return [...data.files];
  const out = [];
  const walk = async (e, base) => {
    if (e.isFile) { const file = await new Promise((a, b) => e.file(a, b)); out.push({ file, name: base + file.name }); return; }
    const r = e.createReader(); let batch;
    do { batch = await new Promise((a, b) => r.readEntries(a, b)); for (const k of batch) await walk(k, `${base}${e.name}/`); } while (batch.length);
  };
  for (const e of entries) await walk(e, '');
  return out;
}
