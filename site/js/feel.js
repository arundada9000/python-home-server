// Sound, touch and wind. Every sound is made here from scratch, so nothing has to download.
import { calm } from './dom.js';
let ctx;
const pref = k => localStorage.getItem(`sajilo.${k}`) !== 'off';
const audio = () => {
  if (!pref('sound') || !(navigator.userActivation?.hasBeenActive ?? true)) return null;
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};
function tone(freq, { at = 0, len = .1, to = freq, type = 'sine', vol = .12 } = {}) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + .02);
}
function hiss({ at = 0, len = .2, from = 900, to = 300, vol = .1, q = .8 } = {}) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + at, b = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .25); g.gain.linearRampToValueAtTime(0, t + len);
  s.connect(f).connect(g).connect(c.destination); s.start(t);
}
export const sound = {
  clip() { tone(1900, { len: .028, to: 900, type: 'triangle', vol: .13 }); tone(520, { at: .022, len: .05, to: 300, type: 'triangle', vol: .1 }); },
  unclip() { tone(700, { len: .03, to: 1500, type: 'triangle', vol: .1 }); },
  flap() { hiss({ len: .16, from: 700, to: 1700, vol: .09 }); hiss({ at: .11, len: .17, from: 1400, to: 420, vol: .07 }); },
  pulley() { for (let i = 0; i < 3; i++) tone(820 + i * 70, { at: i * .07, len: .05, to: 980 + i * 80, vol: .035 }); },
  creak(t) { tone(150 + t * 190, { len: .07, to: 210 + t * 260, type: 'triangle', vol: .09 }); tone(1500 + t * 500, { at: .03, len: .02, to: 900, vol: .04 }); },
  mew() { tone(620, { len: .12, to: 980, type: 'triangle', vol: .07 }); tone(980, { at: .11, len: .26, to: 520, type: 'triangle', vol: .08 }); },
  pop(n = 0) { tone(520 + n * 90, { len: .06, to: 1150 + n * 120, vol: .05 }); },
  splash() { hiss({ len: .28, from: 1700, to: 340, vol: .13, q: .5 }); tone(420, { at: .09, len: .13, to: 860, vol: .07 }); },
  landed() { [523, 659, 880].forEach((f, i) => tone(f, { at: i * .07, len: .24, vol: .08 })); },
  no() { tone(200, { len: .12, to: 140, type: 'triangle', vol: .16 }); tone(150, { at: .11, len: .16, to: 105, type: 'triangle', vol: .14 }); },
  bell() { for (const at of [0, .5]) { tone(1318, { at, len: 1, vol: .1 }); tone(2637, { at, len: .6, vol: .035 }); } },
  pluck(f) { tone(f, { len: .9, type: 'triangle', vol: .15 }); tone(f * 2, { len: .4, vol: .04 }); },
};
const BUZZ = { tick: 8, clip: 14, hold: 24, done: [12, 40, 18], no: [30, 50, 30] };
export function buzz(kind = 'tick') { if (pref('haptics')) try { navigator.vibrate?.(BUZZ[kind]); } catch { /* not supported */ } }
export function feel(s, b) { sound[s]?.(); buzz(b || (s === 'no' ? 'no' : s === 'landed' ? 'done' : 'tick')); }

// The wind: scrolling and uploads move everything on the line.
// Only the cloths on screen are turned, each by itself: one shared CSS variable would restyle the whole page every frame.
let push = 0, lean = 0, last = 0, busy = false, blown = [];
const weight = new WeakMap(), heavy = el => { if (!weight.has(el)) weight.set(el, parseFloat(getComputedStyle(el).getPropertyValue('--k')) || 1); return weight.get(el); };
const inSight = () => [...document.querySelectorAll('.line-grid .hang')].filter(el => { const r = el.getBoundingClientRect(); return r.bottom > -300 && r.top < innerHeight + 300; }).map(el => el.querySelector('.wash')).filter(Boolean).map(el => [el, heavy(el)]);
export function gust(n) {
  if (calm()) return;
  push = Math.max(-9, Math.min(9, push + n));
  if (!busy) { busy = true; blown = inSight(); requestAnimationFrame(blow); }
}
function blow() {
  lean += (push - lean) * .16; push *= .86;
  const v = Math.abs(lean) < .04 && Math.abs(push) < .04 ? 0 : lean;
  for (const [el, k] of blown) el.style.rotate = v ? `${(v * k).toFixed(2)}deg` : '';
  if (v) requestAnimationFrame(blow); else { lean = push = 0; busy = false; }
}
addEventListener('scroll', () => { const y = scrollY; gust((y - last) * .02); last = y; }, { passive: true });
