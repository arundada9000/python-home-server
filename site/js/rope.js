// A rope you can pluck. Each spot along it rings a different note.
import { h } from './dom.js';
import { buzz, sound } from './feel.js';
export function rope(hang) {
  const canvas = h('canvas', { class: 'pluck', 'aria-hidden': 'true', style: { width: '100%', height: '150px', display: 'block', 'touch-action': 'pan-y' } }), c = canvas.getContext('2d');
  const N = 48, y = new Float32Array(N + 1), v = new Float32Array(N + 1); let w = 0, run = 0, last = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off';
  const draw = () => {
    const d = Math.min(2, devicePixelRatio || 1); if (canvas.width !== Math.round(w * d)) { canvas.width = w * d; canvas.height = 150 * d; }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, 150);
    const at = i => [i / N * w, 34 + Math.sin(i / N * Math.PI) * 42 + y[i]], css = getComputedStyle(document.documentElement);
    c.beginPath(); c.moveTo(...at(0)); for (let i = 1; i <= N; i++) c.lineTo(...at(i)); c.strokeStyle = css.getPropertyValue('--rope'); c.lineWidth = 5; c.stroke(); c.setLineDash([2, 7]); c.strokeStyle = css.getPropertyValue('--rope-dark'); c.lineWidth = 5; c.stroke(); c.setLineDash([]);
    hang?.(at, w);
  };
  const tick = () => { let e = 0; for (let k = 0; k < 2; k++) { for (let i = 1; i < N; i++) { v[i] += (y[i - 1] + y[i + 1] - 2 * y[i]) * .34 - y[i] * .004; v[i] *= .988; } for (let i = 1; i < N; i++) { y[i] += v[i]; e += Math.abs(v[i]); } } draw(); run = e > .6 ? requestAnimationFrame(tick) : 0; };
  const pluck = (x, pull) => { const i = Math.max(2, Math.min(N - 2, Math.round(x / w * N))); if (!still) { for (let k = -5; k <= 5; k++) if (y[i + k] !== undefined && i + k > 0 && i + k < N) v[i + k] += pull * (1 - Math.abs(k) / 6); run ||= requestAnimationFrame(tick); } sound.pluck([262, 294, 330, 392, 440, 523, 587, 659, 784, 880][Math.max(0, Math.min(9, Math.floor(x / w * 10)))]); buzz(); };
  const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointermove', e => { const [x, py] = pos(e), line = 34 + Math.sin(x / w * Math.PI) * 42, side = py > line; if (last !== null && last !== side) pluck(x, side ? 9 : -9); last = side; });
  canvas.addEventListener('pointerdown', e => pluck(pos(e)[0], 11)); canvas.addEventListener('pointerleave', () => { last = null; });
  // It arrives still trembling, which also hints that it can be played.
  let hello = !still;
  new ResizeObserver(() => { w = canvas.clientWidth; draw(); if (hello && w) { hello = false; for (let i = 14; i < 24; i++) v[i] = 7; run ||= requestAnimationFrame(tick); } }).observe(canvas);
  return canvas;
}
