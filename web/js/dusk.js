// A quiet evening on the roof. It opens only for someone who knows what to type.
import { art, calm, h } from './dom.js';
import { buzz, sound } from './feel.js';

const KNOWN = 3674193558;
const stamp = s => { let n = 2166136261; for (const c of `roof:${s}`) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0; return n; };
export const knows = s => s.length > 3 && stamp(s.toLowerCase()) === KNOWN;

let open = false;
export function dusk() {
  if (open) return; open = true;
  const stars = Array.from({ length: 110 }, (_, i) => `<circle class="d-star" style="animation-delay:${-(i % 7) * .6}s" cx="${(Math.abs(Math.sin(i * 12.99) * 43758) % 1 * 800).toFixed(0)}" cy="${(Math.abs(Math.sin(i * 78.23) * 12543) % 1 * 950 - 700).toFixed(0)}" r="${1 + (i % 3) * .5}"/>`).join('');
  const person = (x, hair, shirt, flip) => `<g transform="translate(${x} 318) scale(${flip ? -1 : 1} 1)"><path d="M-22 44q4-32 22-32t22 32z" fill="${shirt}"/><circle r="15" fill="#a66b48"/><path d="${hair}" fill="#1b1420"/><path class="d-eyes" d="M3 0h.1M10 0h.1" stroke="#17101a" stroke-width="3" stroke-linecap="round"/><path d="M4 7q4 3 7 0" stroke="#17101a" stroke-width="1.800" fill="none" stroke-linecap="round"/></g>`;
  const house = (x, n, who) => `<path d="M${x} 236h150v900h-150z" fill="#4a2f5c"/><path d="M${x - 8} 226h166v14h-166z" fill="#5d3d70"/><g class="d-lit d${n}"><rect x="${x + 41}" y="286" width="68" height="78" rx="4" fill="#ffcf6b"/>${who}</g><rect x="${x + 41}" y="286" width="68" height="78" rx="4" fill="none" stroke="#a35341" stroke-width="7"/><path d="M${x + 34} 366h82" stroke="#a35341" stroke-width="8" stroke-linecap="round"/>`;
  const peg = '<path d="M-7-12q0-2 2-2H5q2 0 2 2v26q0 3-2 3h-3l-2-10-2 10h-3q-2 0-2-3z" fill="#ecc083" stroke="#7d5b2b"/>';
  const pic = art(`<svg viewBox="${innerWidth < 640 ? '62 0 676 500' : '0 0 800 500'}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${stars}<circle class="d-moon" cx="400" cy="92" r="34" fill="#fff3d1"/>
<path d="M-700 430L-420 300l200 90 210-130 190 110 210-130 170 120 200-110 260 140 320-110v900h-2240z" fill="#33224f"/>${house(40, 1, person(115, 'M-16 2q-3-22 17-22t15 17q-10-9-32 5z', '#2743d9'))}${house(610, 2, person(685, 'M-16 20V-4q0-16 16-16t16 16q-8-8-20-5-6 12-5 29z', '#d8336d', 1))}
<path class="d-rope" pathLength="1" d="M150 300C250 380 340 388 400 388S550 380 650 300" fill="none" stroke="#c79c61" stroke-width="5" stroke-linecap="round"/>
<path class="d-heart" pathLength="1" d="M400 388C340 340 322 300 346 276q28-24 54 12 26-36 54-12c24 24 6 64-54 112z" fill="none" stroke="#ff7fab" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<g class="d-peg left">${peg}</g><g class="d-peg right">${peg}</g></svg>`);
  const box = h('button', { type: 'button', class: 'dusk', 'aria-label': 'Close this quiet moment' }, pic, h('span', {}, 'Every line needs two ends.'));
  const notes = [[262, 700], [330, 1000], [392, 1300], [523, 2300], [494, 2700], [392, 3100], [440, 3900], [523, 4300], [659, 4700], [784, 5500]], timers = notes.map(([f, at]) => setTimeout(() => sound.pluck(f), at));
  const floats = calm() ? 0 : setInterval(() => { const x = 42 + Math.random() * 16; box.append(h('i', { class: 'd-float', style: { left: `${x}%`, '--s': (.5 + Math.random() * .8).toFixed(2), '--r': `${Math.random() * 60 - 30}deg` }, onanimationend: e => e.target.remove() })); }, 520);
  const back = document.activeElement;
  const close = () => { if (!open) return; open = false; timers.forEach(clearTimeout); clearInterval(floats); removeEventListener('keydown', key, true); box.classList.add('over'); setTimeout(() => box.remove(), calm() ? 0 : 900); back?.focus?.({ preventScroll: true }); };
  const key = e => { e.stopPropagation(); if (e.key !== 'Tab') { e.preventDefault(); close(); } };
  timers.push(setTimeout(() => buzz('done'), 5500), setTimeout(close, 18000));
  box.onclick = close; setTimeout(() => open && addEventListener('keydown', key, true), 400);
  document.body.append(box); box.focus({ preventScroll: true });
}
