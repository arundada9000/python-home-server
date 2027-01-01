// The rope that takes you back to the top. Tap it, or pull it: short tugs wind the page up, a long one hauls you all the way.
import { art, calm, h } from './dom.js';
import { buzz, feel, sound } from './feel.js';

const FAR = 170, ENOUGH = 88, NOTCH = 16;

export function pulley() {
  const top = () => { scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); feel('pulley', 'clip'); };
  let from = null, pulled = false;
  const el = h('button', { type: 'button', class: 'to-top', 'aria-label': 'Back to the top', 'data-tip': 'Pull the rope', onclick: e => { if (pulled && e.detail) return; top(); } },
    art(`<svg viewBox="0 0 46 280" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g class="haul"><path d="M14-220v482" stroke="var(--rope)" stroke-width="4"/><path d="M14-220v482" stroke="var(--rope-dark)" stroke-width="4" stroke-dasharray="2 7"/><path d="M5 248h18v12q0 14-9 14t-9-14z" fill="var(--neel)"/><path d="M14 268v-12m-4 4l4-4 4 4" stroke="var(--on-neel)" stroke-width="2.500" fill="none" stroke-linecap="round"/></g><g class="back"><path d="M32-20v216" stroke="var(--rope)" stroke-width="4"/><path d="M32-20v216" stroke="var(--rope-dark)" stroke-width="4" stroke-dasharray="2 7"/><rect x="25" y="178" width="14" height="24" rx="4" fill="var(--peg)" stroke="var(--peg-dark)"/></g></svg>`));

  const move = e => {
    const dy = Math.max(0, e.clientY - from.y);
    if (!pulled && dy < 6) return;
    pulled = true; el.classList.add('held');
    const d = FAR * (1 - Math.exp(-dy / FAR)); // the rope gets heavier the further it goes
    el.style.setProperty('--d', d.toFixed(1));
    const notch = Math.floor(d / NOTCH);
    if (notch !== from.notch) { if (notch > from.notch) { sound.creak(d / FAR); buzz('tick'); } from.notch = notch; }
    const ready = d > ENOUGH;
    if (ready !== from.ready) { from.ready = ready; el.classList.toggle('ready', ready); if (ready) feel('clip', 'hold'); }
    from.far = Math.max(from.far, d); // a pulley has a ratchet: easing off doesn't drop the page
    scrollTo({ top: from.scroll - from.far * 2.5, behavior: 'instant' });
  };
  const end = e => {
    if (!from) return;
    const go = from.ready && e.type === 'pointerup', wound = pulled;
    from = null; el.classList.remove('held', 'ready'); el.style.removeProperty('--d');
    if (go) top(); else if (wound) sound.flap();
    dispatchEvent(new Event('scroll'));
  };
  el.addEventListener('pointerdown', e => {
    if (e.button || from) return;
    pulled = false; from = { y: e.clientY, scroll: scrollY, notch: 0, far: 0, ready: false };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => { if (from) move(e); });
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('dragstart', e => e.preventDefault()); // selected text would otherwise be dragged instead of the rope
  el.addEventListener('contextmenu', e => { if (from) { e.preventDefault(); e.stopPropagation(); } });
  addEventListener('scroll', () => el.classList.toggle('in', !!from || scrollY > innerHeight * .9), { passive: true });
  return el;
}
