// Moments that CSS can't time by itself: cloths arriving, flying to the bucket, and soap bubbles.
import { $, calm, h } from './dom.js';
import { sound } from './feel.js';

const visible = r => r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
const middle = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/** Hang everything in a grid, one after another. Only what's on the first screen or two has to wait its turn. */
export function hangAll(grid) {
  if (calm()) return;
  [...grid.children].slice(0, 60).forEach((el, i) => el.style.setProperty('--d', `${Math.min(i, 24) * 24}ms`));
  grid.classList.add('hanging');
  setTimeout(() => grid.classList.remove('hanging'), 1750);
}

/** A few soap bubbles rising from a place or an element. */
export function soap(at, n = 9) {
  if (calm()) return;
  const [x, y] = Array.isArray(at) ? at : middle(at), box = h('div', { class: 'soap', 'aria-hidden': 'true' });
  let last = 0;
  for (let i = 0; i < n; i++) {
    const s = 7 + Math.random() * 17, far = (Math.random() - .5) * 130, up = 60 + Math.random() * 110, ms = 800 + Math.random() * 800, b = h('i', { style: { width: `${s}px`, height: `${s}px`, left: `${x - s / 2}px`, top: `${y - s / 2}px` } });
    box.append(b); last = Math.max(last, ms);
    b.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: `translate(${far * .5}px,${-up * .45}px) scale(1)`, opacity: 1, offset: .35 }, { transform: `translate(${far}px,${-up}px) scale(1)`, opacity: 1, offset: .92 }, { transform: `translate(${far}px,${-up}px) scale(1.5)`, opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' });
  }
  document.body.append(box); sound.pop(0); setTimeout(() => sound.pop(2), 130); setTimeout(() => box.remove(), last + 60);
}

function launch(wash, from, to, { ms = 560, turn = 200, end = .2, lift = 90 } = {}) {
  const c = h('div', { class: 'airborne', 'aria-hidden': 'true', style: { width: `${from.width}px` } }, wash);
  document.body.append(c);
  const top = Math.min(from.top, to[1]) - lift, mid = (from.left + to[0] - from.width / 2) / 2;
  return c.animate([{ transform: `translate(${from.left}px,${from.top}px)` }, { transform: `translate(${mid}px,${top}px) rotate(${turn * .45}deg) scale(.8)`, offset: .45, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${to[0] - from.width / 2}px,${to[1]}px) rotate(${turn}deg) scale(${end})`, opacity: .9 }], { duration: ms, easing: 'cubic-bezier(.2,.6,.5,1)' }).finished.catch(() => {}).then(() => c.remove());
}

/** Deleted things fly into the wash bucket. Returns false if the bucket is out of sight. */
export function toBucket(hangs) {
  const bucket = $('.tools [data-tip="Wash bucket"]');
  if (calm() || !bucket || !visible(bucket.getBoundingClientRect())) return false;
  const seen = hangs.filter(el => visible(el.getBoundingClientRect())).slice(0, 7), to = middle(bucket);
  if (!seen.length) return false;
  const trips = seen.map((el, i) => { const w = $('.wash', el), r = w.getBoundingClientRect(), copy = w.cloneNode(true); return new Promise(ok => setTimeout(() => launch(copy, r, to, { turn: i % 2 ? -190 : 200 }).then(ok), i * 55)); });
  hangs.forEach(el => { el.style.visibility = 'hidden'; });
  trips[0].then(() => { bucket.classList.add('wet'); soap(to, 7); setTimeout(() => bucket.classList.remove('wet'), 1300); });
  return true;
}

/** A cloth crosses the sky: out towards a neighbour, or in from one. */
export function across(wash, out = true) {
  if (calm()) return Promise.resolve();
  const width = Math.min(120, innerWidth * .28), here = { width, left: innerWidth / 2 - width / 2, top: innerHeight * .45 };
  return out ? launch(wash, here, [innerWidth + width, innerHeight * .08], { ms: 760, turn: 300, end: .5, lift: 60 })
    : launch(wash, { width, left: -width, top: innerHeight * .1 }, [innerWidth / 2, innerHeight * .4], { ms: 720, turn: 360, end: 1, lift: 40 });
}
