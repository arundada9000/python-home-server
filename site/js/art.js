// The drawings. Everything in SajiloCloud hangs on a line between rooftops.
import { art } from './dom.js';

export const logo = (px = 36) => art(`<svg class="logo" viewBox="0 0 64 64" width="${px}" height="${px}" aria-hidden="true">
<path d="M0 13Q32 25 64 13" fill="none" stroke="var(--rope)" stroke-width="3"/>
<path d="M17 54C10 54 5 49 5 42.500S10 31 16.500 31C18 23.500 24.500 19 32 19s14 4.500 15.500 12C54 31 59 36 59 42.500S54 54 47 54Z" fill="var(--neel)"/>
<path d="M14 46q9 5 18 0t18 0" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".9"/>
<g fill="var(--peg)" stroke="var(--peg-dark)" stroke-width="1.200"><rect x="18.500" y="11.500" width="5" height="15" rx="2"/><rect x="40.500" y="11.500" width="5" height="15" rx="2"/></g></svg>`);

export const peg = () => art(`<svg class="peg" viewBox="0 0 14 30" width="14" height="30" aria-hidden="true">
<path d="M2 2.500Q2 1 3.500 1H6v28H4Q2 29 2 26.500Z" fill="var(--peg)"/><path d="M12 2.500Q12 1 10.500 1H8v28h2q2 0 2-2.500Z" fill="var(--peg)"/>
<path d="M2 2.500Q2 1 3.500 1H6v28H4Q2 29 2 26.500ZM12 2.500Q12 1 10.500 1H8v28h2q2 0 2-2.500Z" fill="none" stroke="var(--peg-dark)" stroke-width=".9"/>
<path d="M1 11.500h12M1 14h12" stroke="#7d8797" stroke-width="1.700" stroke-linecap="round"/></svg>`);

// One cloth per kind of file: its own dye and its own hem, so you can tell them apart from across the room.
const HEM = {
  video: 'L108 92l-8 8-8-8-8 8-8-8-8 8-8-8-8 8-8-8-8 8-8-8-8 8-8-8Z',
  audio: 'L108 90q-8 12-16 0-8 12-16 0-8 12-16 0-8 12-16 0-8 12-16 0-8 12-16 0Z',
  pdf: 'L108 98H12Z', text: 'L108 96q-24 7-48 0t-48 0Z', code: 'L108 98H64l-4-7-4 7H12Z',
  sheet: 'L108 98H12Z', archive: 'L100 100H20Z', other: 'L108 95q-48 8-96 0Z',
};
const MARK = {
  video: '<path d="M50 38l24 14-24 14z" fill="currentColor"/>',
  audio: '<path d="M52 66V40l20-5v26" fill="none" stroke="currentColor" stroke-width="4.500"/><circle cx="47" cy="66" r="6" fill="currentColor"/><circle cx="67" cy="61" r="6" fill="currentColor"/>',
  pdf: '<path d="M38 40h44M38 50h44M38 60h28" stroke="currentColor" stroke-width="4.500" stroke-linecap="round"/>',
  text: '<path d="M34 38h52M34 48h52M34 58h52M34 68h30" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/>',
  code: '<path d="M48 40L36 52l12 12M72 40l12 12-12 12" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  sheet: '<path d="M34 36h52v34H34zM34 47h52M34 58h52M51 36v34M69 36v34" fill="none" stroke="currentColor" stroke-width="3.500"/>',
  archive: '<path d="M60 30v8m0 5v8m0 5v8" stroke="currentColor" stroke-width="7"/><rect x="53" y="66" width="14" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="4"/>',
  other: '<circle cx="60" cy="52" r="15" fill="none" stroke="currentColor" stroke-width="4.500"/><circle cx="60" cy="52" r="4" fill="currentColor"/>',
};
export const cloth = type => `<svg viewBox="0 0 120 108" aria-hidden="true"><path class="dye" d="M12 6Q60 14 108 6${HEM[type] || HEM.other}"/>
<path d="M30 12q-4 40 2 82M92 12q5 40-2 82" fill="none" stroke="#000" stroke-opacity=".09" stroke-width="6"/><g class="mark" transform="translate(9 1) scale(.85)">${MARK[type] || MARK.other}</g></svg>`;

// A folder is a jhola, the woven shoulder bag.
export const jhola = `<svg viewBox="0 0 120 108" aria-hidden="true"><path d="M26 40Q60-34 94 40" fill="none" stroke="var(--jhola-strap)" stroke-width="7"/>
<path class="dye" d="M14 36Q60 46 106 36L102 96Q60 104 18 96Z"/><path d="M17 62q43 8 86 0l-1 16q-42 8-84 0Z" fill="var(--marigold)"/>
<path d="M19 70l7-5 7 6 7-5 7 6 7-5 7 5 7-5 7 5 7-6 7 5 7-6 6 5" fill="none" stroke="var(--rani)" stroke-width="3.500" stroke-linejoin="round"/>
<path d="M30 99v7M45 101v6M60 102v6M75 101v6M90 99v7" stroke="var(--marigold)" stroke-width="3.500" stroke-linecap="round"/></svg>`;

export const tank = (pct, px = 40) => {
  const top = 46 - 34 * Math.min(100, pct) / 100;
  return art(`<svg class="tank ${pct > 90 ? 'full' : ''}" viewBox="0 0 48 52" width="${px}" height="${px * 52 / 48}" aria-hidden="true">
<defs><clipPath id="tk${px}"><path d="M7 14Q7 10 12 9h24q5 1 5 5v29q0 4-5 4H12q-5 0-5-4Z"/></clipPath></defs>
<path d="M18 5h12v5H18z" fill="var(--tank)"/><path d="M7 14Q7 10 12 9h24q5 1 5 5v29q0 4-5 4H12q-5 0-5-4Z" fill="var(--tank-in)"/>
<g clip-path="url(#tk${px})"><path class="water" d="M-24 ${top}q6-3.500 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0V60H-24Z"/></g>
<path d="M7 14Q7 10 12 9h24q5 1 5 5v29q0 4-5 4H12q-5 0-5-4ZM7 21h34M7 35h34" fill="none" stroke="var(--tank)" stroke-width="2.500"/><path d="M10 47v4M38 47v4" stroke="var(--tank)" stroke-width="3"/></svg>`);
};

// The street. Lit windows are real: one for each device that is here now.
export function street(lit = 1) {
  const houses = [[0, 130, 92, 'a', 3], [126, 96, 138, 'b', 2], [218, 150, 76, 'c', 3], [364, 104, 118, 'a', 2], [464, 84, 168, 'd', 2], [544, 138, 96, 'b', 3], [678, 112, 146, 'c', 2], [786, 152, 84, 'a', 3], [934, 92, 128, 'd', 2], [1022, 130, 104, 'b', 3], [1148, 98, 154, 'c', 2], [1242, 200, 88, 'a', 4]];
  let out = '', left = lit;
  const spots = [];
  houses.forEach(([x, w, t, c, cols], i) => {
    const y = 250 - t;
    out += `<path class="wall ${c}" d="M${x} ${y}h${w}v${t + 4}h-${w}z"/><path class="ledge" d="M${x - 4} ${y - 5}h${w + 8}v8h-${w + 8}z"/>`;
    if (i % 3 === 1) out += `<g class="rooftank"><path d="M${x + w - 42} ${y - 9}v-24q0-5 5-5h20q5 0 5 5v24z"/><path d="M${x + w - 40} ${y - 9}v5M${x + w - 14} ${y - 9}v5"/></g>`;
    if (i % 4 === 2) out += `<path class="aerial" d="M${x + 24} ${y - 5}v-36M${x + 12} ${y - 36}h24M${x + 16} ${y - 28}h16"/>`;
    for (let r = 0; r < Math.floor((t - 24) / 34); r++) for (let k = 0; k < cols; k++) spots.push([x + 16 + k * ((w - 32) / cols) + 4, y + 20 + r * 34, i]);
  });
  const order = spots.map((s, i) => [s, (i * 37) % spots.length]).sort((a, b) => a[1] - b[1]);
  for (const [[x, y]] of order) { out += `<rect class="win${left > 0 ? ' on' : ''}" x="${x.toFixed(0)}" y="${y}" width="15" height="19" rx="1.500"/>`; left--; }
  out += '<path class="wire" d="M92 158Q160 176 190 112M344 174Q400 190 420 132M548 82Q620 190 660 154M790 104Q850 190 900 166M1026 122Q1100 190 1180 96"/>';
  return art(`<svg class="street" viewBox="0 0 1440 250" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<path class="hills" d="M0 170L120 92l80 50 130-98 150 110 120-72 140 84 150-116 130 90 110-60 140 92 170-96V250H0Z"/>${out}</svg>`);
}

const LINE = '<path d="M0 34Q160 62 320 34" fill="none" stroke="var(--rope)" stroke-width="3.500"/>';
const P = (x, y) => `<g transform="translate(${x - 7} ${y - 12})"><path d="M2 2Q2 1 3.500 1h7Q12 1 12 2v24q0 3-2 3H4q-2 0-2-3Z" fill="var(--peg)" stroke="var(--peg-dark)"/><path d="M7 1v28M1 12h12" stroke="var(--peg-dark)"/></g>`;
const scene = inner => art(`<svg class="scene" viewBox="0 0 320 190" aria-hidden="true">${inner}</svg>`);
export const scenes = {
  empty: () => scene(`${LINE}${P(84, 46)}${P(128, 48)}${P(206, 47)}<g class="swing" style="transform-origin:166px 48px">${P(166, 48)}</g>
    <path d="M118 128l8 44q34 8 68 0l8-44Z" fill="var(--marigold)"/><path d="M114 128q46 12 92 0" fill="none" stroke="var(--peg-dark)" stroke-width="5" stroke-linecap="round"/><path d="M124 144q36 9 72 0M127 158q33 8 66 0" stroke="var(--peg-dark)" stroke-width="2" fill="none" opacity=".55"/><path d="M130 126q8-22 26-8 10-20 24-2 14-6 14 10" fill="var(--cloth)" stroke="var(--edge)"/>`),
  bin: () => scene(`<path d="M104 70h112l-12 96q-44 10-88 0Z" fill="var(--sky-deep)"/><path d="M104 70Q160-14 216 70" fill="none" stroke="var(--tank)" stroke-width="4"/><ellipse cx="160" cy="70" rx="56" ry="11" fill="var(--water)"/><g fill="var(--cloth)" stroke="var(--edge)"><circle class="bubble" cx="140" cy="64" r="9"/><circle class="bubble b2" cx="163" cy="58" r="13"/><circle class="bubble b3" cx="186" cy="65" r="8"/></g>`),
  search: () => scene(`${LINE}<g class="swing" style="transform-origin:160px 48px">${P(160, 48)}<path d="M132 66q28 7 56 0v60q-28 8-56 0Z" fill="var(--cloth)" stroke="var(--edge)"/><path d="M152 88q0-10 9-10t9 8q0 6-9 10v6M161 112h.1" fill="none" stroke="var(--neel)" stroke-width="5" stroke-linecap="round"/></g>`),
  snapped: () => scene(`<path class="snap-l" d="M0 30Q70 46 104 110" fill="none" stroke="var(--rope)" stroke-width="3.500"/><path class="snap-r" d="M320 30Q246 50 214 118" fill="none" stroke="var(--rope)" stroke-width="3.500"/><path d="M104 110l-5 12M104 110l4 13M214 118l-4 12M214 118l6 11" stroke="var(--rope)" stroke-width="2"/><path d="M122 158q16-30 38-14 24-16 40 14-38 12-78 0Z" fill="var(--neel)"/><path d="M138 156q18-8 44 0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`),
  alone: () => scene(`${LINE}<path d="M18 190V92h84v98zM214 190V76h88v114z" fill="var(--wall-b)"/><rect x="44" y="116" width="26" height="32" rx="2" fill="var(--window)"/><rect x="244" y="104" width="26" height="32" rx="2" fill="var(--wall-c)"/>${P(160, 48)}`),
};
const FACE = ['M30 78q20-34 40 0', 'M26 80q24-26 48 0', 'M32 80q18-40 36 0'];
// Each neighbour is somebody at a window.
export function windowFace(name = '', color = '#2743d9', px = 40) {
  let n = 0; for (const c of name) n = (n * 31 + c.codePointAt(0)) >>> 0;
  const skin = ['#8d5a3b', '#b57a52', '#6f4630', '#d09a6e'][n % 4], hair = ['#1b1420', '#3a2418', '#20202c'][n % 3];
  const style = ['M31 44q0-24 19-24t19 24q-6-12-19-12t-19 12z', 'M30 58V42q0-23 20-23t20 23v16q-4-22-20-24-16 2-20 24z', 'M32 42q2-22 18-22t18 22q-18-14-36 0zM50 20q0-10 8-8'][n % 3];
  return art(`<svg class="face" viewBox="0 0 100 100" width="${px}" height="${px}" aria-hidden="true"><rect x="6" y="6" width="88" height="88" rx="10" fill="var(--window)"/>
<path d="${FACE[n % 3]}V96H30Z" fill="${/^#[0-9a-f]{6}$/i.test(color) ? color : '#2743d9'}"/><circle cx="50" cy="46" r="17" fill="${skin}"/><path d="${style}" fill="${hair}"/>
<path d="M43 47h.1M57 47h.1" stroke="#17101a" stroke-width="4" stroke-linecap="round"/><path d="M44 54q6 5 12 0" stroke="#17101a" stroke-width="2.200" fill="none" stroke-linecap="round"/>
<rect x="6" y="6" width="88" height="88" rx="10" fill="none" stroke="var(--brick)" stroke-width="8"/><path d="M2 92h96" stroke="var(--brick)" stroke-width="9" stroke-linecap="round"/></svg>`);
}
export const loader = (label = 'Pulling in the line') => art(`<div class="loader" role="status"><svg viewBox="0 0 200 70" width="200" aria-hidden="true"><path d="M0 12Q100 30 200 12" fill="none" stroke="var(--rope)" stroke-width="3"/>
<g class="ride"><path d="M-18 20h22v26q-11 5-22 0z" fill="var(--neel)"/></g><g class="ride r2"><path d="M-18 20h22v26q-11 5-22 0z" fill="var(--marigold)"/></g><g class="ride r3"><path d="M-18 20h22v26q-11 5-22 0z" fill="var(--rani)"/></g></svg><span>${label}</span></div>`);
