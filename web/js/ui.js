// Dialogs, sheets, menus and toasts. Nothing here uses a browser dialog.
import { $, $$, add, art, btn, calm, h, icon, iconBtn, touchy } from './dom.js';
import { buzz, feel, sound } from './feel.js';
import { peg } from './art.js';

const layers = [];
const FOCUS = 'button:not([disabled]),a[href],input:not([disabled]),textarea,select,[tabindex]:not([tabindex="-1"])';
export const layerOpen = () => layers.length > 0;

function openLayer(cls, box, { label, onclose, dismiss = true, focus } = {}) {
  const back = document.activeElement;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.tabIndex = -1;
  if (label) box.setAttribute('aria-label', label);
  const layer = h('div', { class: `layer ${cls}` }, h('div', { class: 'veil' }), box);
  let done = false, watcher;
  const close = value => {
    if (done) return; done = true;
    layers.splice(layers.indexOf(me), 1);
    watcher?.destroy?.();
    layer.classList.remove('in'); layer.classList.add('out'); layer.inert = true;
    setTimeout(() => layer.remove(), calm() ? 0 : 280);
    if (!layers.length) { document.documentElement.classList.remove('has-layer'); $('#app').inert = false; }
    back?.isConnected && back.focus?.({ preventScroll: true });
    onclose?.(value);
  };
  const me = { layer, box, close, dismiss };
  $('.veil', layer).addEventListener('click', () => dismiss && close());
  layer.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const all = $$(FOCUS, box).filter(x => x.offsetParent);
    if (!all.length) return e.preventDefault();
    const [a, z] = [all[0], all.at(-1)];
    if (e.shiftKey && (document.activeElement === a || document.activeElement === box)) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  layers.push(me);
  document.body.append(layer);
  document.documentElement.classList.add('has-layer'); $('#app').inert = true;
  // The Android back button closes what is on top, like a phone app.
  if ('CloseWatcher' in window && touchy()) try { watcher = new CloseWatcher(); watcher.onclose = () => dismiss && close(); } catch { /* needs a tap first */ }
  layer.offsetWidth; layer.classList.add('in');
  (focus || (touchy() ? box : $(FOCUS, box)) || box).focus({ preventScroll: true });
  return me;
}
export function escapeTop() { const t = layers.at(-1); if (!t) return false; if (t.dismiss) t.close(); return true; }
export const closeAll = () => [...layers].reverse().forEach(l => l.close());

/** An iPhone-style alert. Resolves to true/false, or to the typed text when `input` is given. */
export function ask({ title, text, input, yes = 'OK', no = 'Cancel', danger, check, art: picture }) {
  return new Promise(resolve => {
    const field = input && h('input', { class: 'field', value: input.value || '', placeholder: input.placeholder || '', type: input.type || 'text', maxlength: input.max || 200, 'aria-label': input.label || title, autocomplete: 'off', spellcheck: false, enterkeyhint: 'done' });
    const wrong = h('p', { class: 'alert-wrong', role: 'alert' });
    let layer;
    const ok = async () => {
      const value = field ? field.value.trim() : true;
      const bad = field && !value ? 'This needs a few letters.' : await check?.(value);
      if (bad) { wrong.textContent = bad; feel('no'); box.classList.remove('shake'); box.offsetWidth; box.classList.add('shake'); field?.focus(); return; }
      resolve(value); layer.close(value);
    };
    const box = h('div', { class: 'alert' }, h('div', { class: 'alert-body' }, picture, h('h2', {}, title), text && h('p', {}, text), field, wrong),
      h('div', { class: 'alert-actions' }, no && h('button', { type: 'button', onclick: () => layer.close() }, no),
        h('button', { type: 'button', class: danger ? 'danger' : 'strong', onclick: ok }, yes)));
    field?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
    layer = openLayer('is-alert', box, { label: title, focus: field || $('.alert-actions button:last-child', box), onclose: v => resolve(v ?? (field ? null : false)) });
    if (field) { const dot = input.stem ? field.value.lastIndexOf('.') : -1; field.setSelectionRange?.(0, dot > 0 ? dot : field.value.length); }
  });
}

/** A sheet that slides up, with a grabber you can pull down to close. */
export function sheet({ title, body, cls = '', onclose, actions, tall, focus }) {
  const head = h('header', { class: 'sheet-head' }, h('div', { class: 'grab', 'aria-hidden': 'true' }), h('h2', {}, title), iconBtn('Close', 'x', () => me.close(), 'quiet'));
  const main = h('div', { class: 'sheet-body' }, body);
  const box = h('section', { class: `sheet ${tall ? 'tall' : ''} ${cls}` }, head, main, actions && h('footer', { class: 'sheet-foot' }, actions));
  const me = openLayer('is-sheet', box, { label: title, onclose, focus: focus || box });
  let y0 = null, dy = 0, t0;
  const down = e => { if (e.target.closest('button,input,textarea') || innerWidth > 760) return; y0 = e.clientY; t0 = e.timeStamp; dy = 0; box.style.transition = 'none'; head.setPointerCapture(e.pointerId); };
  const move = e => { if (y0 === null) return; dy = e.clientY - y0; box.style.transform = `translateY(${dy < 0 ? dy / 8 : dy}px)`; };
  const up = e => { if (y0 === null) return; y0 = null; box.style.transition = ''; box.style.transform = ''; if (dy > 120 || (dy > 30 && dy / (e.timeStamp - t0) > .6)) { buzz(); me.close(); } };
  head.addEventListener('pointerdown', down); head.addEventListener('pointermove', move); head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
  sound.pulley();
  return { ...me, body: main, box };
}

/** Something that fills the whole screen: the viewer and the editor. */
export const openFull = (box, label, onclose, dismiss = true) => openLayer('is-full', box, { label, onclose, dismiss, focus: box });

/** Actions for a thing. A menu beside the pointer on a computer, an action sheet on a phone. */
export function menu(at, items, { title, preview } = {}) {
  items = items.filter(Boolean);
  const phone = innerWidth <= 760;
  let me;
  const row = it => it === '-' ? h('hr') : h('button', { type: 'button', role: 'menuitem', class: it.danger ? 'danger' : '', 'aria-checked': it.on === undefined ? null : String(it.on), onclick: () => { me.close(); buzz(); it.run(); } },
    h('span', {}, it.label), it.key && !touchy() && h('kbd', {}, it.key), it.on ? icon('check', 18) : it.icon && icon(it.icon, 19));
  const list = h('div', { class: 'menu-list', role: 'menu' }, items.map(row)); [...list.children].forEach((b, i) => b.style.setProperty('--n', Math.min(i, 12)));
  const box = h('div', { class: phone ? 'action-sheet' : 'menu' }, phone && (preview || title) && h('div', { class: 'menu-title' }, preview, title && h('strong', {}, title)), list,
    phone && h('button', { type: 'button', class: 'cancel', onclick: () => me.close() }, 'Cancel'));
  me = openLayer(phone ? 'is-actions' : 'is-menu', box, { label: title || 'Actions' });
  box.addEventListener('keydown', e => {
    const all = $$('[role=menuitem]', box), i = all.indexOf(document.activeElement);
    const go = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (go !== undefined) { e.preventDefault(); all.at(go % all.length).focus(); }
    else if (e.key.length === 1 && !e.ctrlKey) all.find((b, k) => k > i && b.textContent.toLowerCase().startsWith(e.key.toLowerCase()))?.focus();
  });
  if (!phone) {
    const r = at.getBoundingClientRect ? at.getBoundingClientRect() : { left: at.x, right: at.x, top: at.y, bottom: at.y };
    const w = box.offsetWidth, ht = box.offsetHeight;
    const x = Math.max(8, Math.min(r.left, innerWidth - w - 8));
    const below = r.bottom + 6 + ht < innerHeight;
    const y = below ? r.bottom + 6 : Math.max(8, Math.min(r.top - ht - 6, innerHeight - ht - 8));
    Object.assign(box.style, { left: `${x}px`, top: `${y}px`, transformOrigin: `${r.left - x + 12}px ${below ? '0' : '100%'}` });
  }
  buzz(phone ? 'hold' : 'tick');
  return me;
}

/** A small tag pegged to the line at the top. */
export function toast(text, { kind = 'ok', action, run, ms = 4200 } = {}) {
  const line = $('#toasts');
  while (line.children.length > (innerWidth > 760 ? 1 : 0)) line.firstChild.remove();
  const el = h('div', { class: `toast ${kind}`, role: kind === 'bad' ? 'alert' : 'status' }, peg(), h('span', {}, text), action && h('button', { type: 'button', onclick: () => { off(); run(); } }, action));
  let t, x0 = null;
  const off = () => { clearTimeout(t); el.classList.add('off'); setTimeout(() => el.remove(), calm() ? 0 : 260); };
  const start = () => { t = setTimeout(off, action ? Math.max(ms, 7000) : ms); };
  el.addEventListener('pointerenter', () => clearTimeout(t)); el.addEventListener('pointerleave', () => { clearTimeout(t); start(); });
  el.addEventListener('pointerdown', e => { if (!e.target.closest('button')) x0 = e.clientX; });
  el.addEventListener('pointermove', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) { x0 = null; off(); } });
  line.append(el); start();
  if (kind === 'bad') feel('no');
  return off;
}
export const oops = e => toast(e?.message || 'That didn\'t work. Try again.', { kind: 'bad' });

export function toggle(label, on, change, note) {
  const b = h('button', { type: 'button', role: 'switch', class: 'switch-row', 'aria-checked': String(on), onclick: () => { on = !on; b.setAttribute('aria-checked', String(on)); feel('clip', 'clip'); change(on); } },
    h('span', {}, h('b', {}, label), note && h('small', {}, note)), h('i', { class: 'switch', 'aria-hidden': 'true' }));
  return b;
}
export function segments(label, options, value, change) {
  const box = h('div', { class: 'segments', role: 'radiogroup', 'aria-label': label });
  // The chosen one sits on a slip that slides along.
  const slip = h('i', { class: 'slip', 'aria-hidden': 'true' }), place = () => { const b = $('[aria-checked=true]', box); if (!b?.offsetWidth) return; box.style.setProperty('--x', `${b.offsetLeft}px`); box.style.setProperty('--w', `${b.offsetWidth}px`); requestAnimationFrame(() => box.classList.add('ready')); };
  new ResizeObserver(place).observe(box);
  const draw = () => { box.replaceChildren(slip, ...options.map(([v, text]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === value), tabIndex: v === value ? 0 : -1, onclick: () => { value = v; draw(); buzz(); change(v); } }, text))); place(); };
  box.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const i = options.findIndex(o => o[0] === value); value = options.at((i + d) % options.length)[0]; draw(); change(value); $('[aria-checked=true]', box).focus();
  });
  draw(); return box;
}
export const nothing = (picture, title, text, ...actions) => h('div', { class: 'nothing' }, picture, h('h2', {}, title), text && h('p', {}, text), actions.length ? h('div', { class: 'row' }, actions) : null);

// Labels on hover and keyboard focus.
let tip;
const hideTip = () => { tip?.remove(); tip = null; };
document.addEventListener('pointerover', e => { const el = e.pointerType === 'mouse' && e.target.closest?.('[data-tip]'); hideTip(); if (el) showTip(el); });
document.addEventListener('focusin', e => { hideTip(); const el = e.target.closest?.('[data-tip]'); if (el?.matches(':focus-visible')) showTip(el); });
for (const ev of ['pointerdown', 'scroll', 'focusout']) document.addEventListener(ev, hideTip, true);
function showTip(el) {
  tip = h('div', { class: 'tip', 'aria-hidden': 'true' }, el.dataset.tip, el.dataset.key && h('kbd', {}, el.dataset.key));
  document.body.append(tip);
  const r = el.getBoundingClientRect(), w = tip.offsetWidth;
  tip.style.left = `${Math.max(6, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 6))}px`;
  tip.style.top = `${r.bottom + 40 > innerHeight ? r.top - tip.offsetHeight - 8 : r.bottom + 8}px`;
}
export { add, art, btn };
