// The first visit: pick a name, then hang your first cloth by hand.
import { $, art, btn, fill, h, touchy } from '../dom.js';
import { cloth, logo, peg, windowFace } from '../art.js';
import { me } from '../api.js';
import { iam } from '../live.js';
import { buzz, feel, sound } from '../feel.js';
import { sheet } from '../ui.js';
import { canInstall, install } from '../install.js';
const NAMES = ['Asha', 'Bikram', 'Chandra', 'Deepa', 'Gita', 'Hari', 'Kamala', 'Mina', 'Nabin', 'Sita'], THINGS = ['phone', 'laptop', 'desk', 'sofa', 'balcony'];
const guess = () => `${NAMES[Math.floor(Math.random() * 10)]}'s ${touchy() ? 'phone' : THINGS[1 + Math.floor(Math.random() * 4)]}`;
export function tour() {
  let n = 0; const stage = h('div', { class: 'steps' }), dots = h('div', { class: 'dots', 'aria-hidden': 'true' }), name = h('input', { class: 'field', maxlength: 40, 'aria-label': 'Your name', autocomplete: 'nickname', enterkeyhint: 'next' }); name.value = me.name || guess();
  const keep = () => { me.name = name.value.trim() || guess(); localStorage.setItem('sajilo.name', me.name); iam(); dispatchEvent(new Event('named')); };
  const next = btn('Next', 'right', () => { if (n === 0) keep(); if (++n >= steps.length) { s.close(); feel('landed'); } else draw(); }, 'main');
  const first = () => { const face = h('div', {}); const look = () => fill(face, windowFace(name.value, '#2743d9', 132)); name.oninput = look; name.onkeydown = e => e.key === 'Enter' && next.click(); look(); return [logo(64), h('h2', {}, 'A washing line between your devices'), h('p', {}, 'Hang a file here and every phone and computer on this Wi-Fi can take it down. Nothing goes to the internet.'), face, h('label', { style: { width: 'min(100%,20rem)', 'font-weight': '600' } }, 'What should people call this device?', name)]; };
  const second = () => {
    const rope = art('<svg class="rope" viewBox="0 0 400 60" height="60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8Q200 44 400 8" fill="none" stroke="var(--rope)" stroke-width="4" vector-effect="non-scaling-stroke"/></svg>'), w = h('div', { class: 'wash t-video', tabIndex: 0, role: 'button', 'aria-label': 'Hang the cloth' }), box = h('div', { class: 'practice' }, rope, peg(), w), say = h('p', { role: 'status' }, 'Drag the cloth up to the rope.'); w.innerHTML = cloth('video');
    let y0 = null, x0, dy = 0;
    const hung = () => { if (box.classList.contains('done')) return; box.classList.add('done'); w.style.transition = 'transform .35s var(--spring)'; w.style.transform = 'translate(0,-102px)'; setTimeout(() => { w.style.transition = ''; feel('clip', 'clip'); }, 220); say.textContent = 'That\'s all there is to it. Real files work the same way: drop them anywhere.'; next.disabled = false; next.focus({ preventScroll: true }); };
    w.onpointerdown = e => { if (box.classList.contains('done')) return; y0 = e.clientY; x0 = e.clientX; w.setPointerCapture(e.pointerId); buzz(); sound.unclip(); }; w.onpointermove = e => { if (y0 === null) return; dy = e.clientY - y0; w.style.transform = `translate(${e.clientX - x0}px,${dy}px) rotate(${(e.clientX - x0) / 12}deg)`; };
    w.onpointerup = w.onpointercancel = () => { if (y0 === null) return; y0 = null; if (dy < -50) hung(); else { w.style.transition = 'transform .3s'; w.style.transform = ''; setTimeout(() => { w.style.transition = ''; }, 300); } }; w.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hung(); } };
    return [h('h2', {}, 'Hang your first one'), box, say];
  };
  const third = () => [h('h2', {}, touchy() ? 'Press and hold for more' : 'Right click for more'), h('dl', { class: 'keys', style: { 'text-align': 'left', width: '100%' } }, (touchy() ? [['Press and hold a file', 'All its actions'], ['The basket at the bottom', 'Upload'], ['Pull down', 'Refresh'], ['More', 'Chores, links, settings']] : [['Right click a file', 'All its actions'], ['Drag onto a folder', 'Move it'], ['Press /', 'Find anything'], ['Press ?', 'Every shortcut']]).flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, h('strong', {}, b))])), h('p', {}, 'Throw a file straight to one person from its actions menu.')];
  const fourth = () => [h('h2', {}, 'Bring the others up'), h('img', { class: 'welcome-qr', src: '/api/qr', alt: 'QR code for this server' }), h('p', {}, 'Scan this with another phone on the same Wi-Fi. It\'s also on the roof page whenever you need it.'), canInstall() && touchy() && btn('Put it on my home screen', 'install', () => { s.close(); install(); })];
  const steps = [first, second, third, fourth];
  const draw = () => { fill(stage, steps[n]()); stage.animate?.([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: document.documentElement.dataset.motion === 'off' ? 0 : 260, easing: 'ease-out' }); fill(dots, steps.map((_, i) => h('i', { class: i <= n ? 'on' : '' }))); next.disabled = false; $('span', next).textContent = n === steps.length - 1 ? 'Start' : n === 1 ? 'Skip or continue' : 'Next'; };
  const s = sheet({ title: 'Welcome', tall: true, body: [stage], actions: [dots, next], onclose: () => { keep(); localStorage.setItem('sajilo.toured', '1'); } }); draw();
}
