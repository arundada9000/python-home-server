// Small life for the website: the hauled line, the day and night rope, copy buttons and the developer's clock.
import { $, $$, calm, copyText, h } from './dom.js';
import { cloth, jhola, peg, street, windowFace } from './art.js';
import { buzz, sound } from './feel.js';
import { rope } from './rope.js';
import { applyPrefs } from './prefs.js';
applyPrefs();


// Inside the app these pages live under /site/, so there are files to go back to. Return to the folder or room you left.
if (location.pathname.startsWith('/site/')) {
  let was = ''; try { was = sessionStorage.getItem('sajilo.back') || ''; } catch { /* private mode */ }
  $('.bar').append(h('a', { class: 'btn main to-files', href: '/' + (was.startsWith('#/') ? was : '') }, peg(), 'Open my files'));
}
// How far down the page you are: a cloth hauled along the rope at the top.
const bar = $('.bar'), reader = h('div', { class: 'reader', 'aria-hidden': 'true' }, h('div', { class: 'trolley' }, h('i')));
bar.append(reader);
if (!CSS.supports('animation-timeline', 'scroll()')) addEventListener('scroll', () => { reader.firstChild.style.transform = `translateX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 100}%)`; }, { passive: true });

// Things below the fold wait off the line and arrive in their own way. Nothing is hidden if this script never runs.
const ARRIVE = { hang: '.pic,.answer,.works li', unroll: '.daynight', shutter: '.maker>div:first-child', peg: '.setup li,.years dt', cloth: '.posts li', row: '.plain tbody tr,.faq details,.years dd,.reach>*,.toc li', rise: 'section .lead,.maker p,.maker .row,.pair>div:not(.pic)>p,.body>p,.body>ul>li,.body>ol>li,.body>pre,.body>blockquote,.next,.hint' };
if (!calm()) {
  const words = el => { if (el.children.length) return; const parts = el.textContent.split(/(\s+)/); el.replaceChildren(...parts.map((w, i) => /^\s*$/.test(w) ? w : h('span', { class: 'word', style: { '--w': i / 2 } }, w))); };
  let batch = 0, last = 0;
  const seen = new IntersectionObserver(all => { for (const { target: el, isIntersecting } of all) if (isIntersecting) { const now = performance.now(); batch = now - last < 90 ? Math.min(batch + 1, 9) : 0; last = now; el.style.setProperty('--d', `${batch * 65}ms`); el.classList.replace('waiting-in', 'arrived'); seen.unobserve(el); } }, { rootMargin: '0px 0px -7% 0px' });
  const wait = (el, how) => { if (el.getBoundingClientRect().top < innerHeight * .96) return; el.classList.add('waiting-in', `by-${how}`); seen.observe(el); };
  $$('main h2').forEach(el => { if (el.getBoundingClientRect().top >= innerHeight * .96) words(el); wait(el, 'words'); });
  for (const how in ARRIVE) $$(ARRIVE[how]).forEach(el => wait(el, how));
  // Jumping to a heading or printing must never land on something still waiting.
  const all = () => $$('.waiting-in').forEach(el => el.classList.remove('waiting-in')); addEventListener('beforeprint', all); if (location.hash) addEventListener('load', all); addEventListener('hashchange', all);
}
const end = $('#street'); if (end) end.append(street(7));
$$('[data-pegs]').forEach(x => x.prepend(peg(), peg()));
$$('[data-cloth]').forEach(x => { const t = x.dataset.cloth; x.className = `wash t-${t}`; x.innerHTML = t === 'folder' ? jhola : cloth(t); });
$$('[data-face]').forEach(x => x.append(windowFace(x.dataset.face, x.dataset.dye || '#2743d9', 190)));
$$('.works li').forEach(x => x.prepend(peg()));
$$('pre').forEach(p => { const b = h('button', { type: 'button', class: 'copy' }, 'Copy'); b.onclick = async () => { const ok = await copyText($('code', p)?.textContent || p.textContent.replace(/Copy$/, '')); b.textContent = ok ? 'Copied' : 'Blocked'; sound.clip(); buzz(); setTimeout(() => { b.textContent = 'Copy'; }, 1600); }; p.append(b); });
$$('#rope').forEach(x => x.append(rope()));

// Haul the line: drag it, and the washing travels from one house to the other.
const town = $('.town');
if (town) {
  const things = [['image', 'Trek photos'], ['audio', 'Song for Aama.mp3'], ['folder', 'School'], ['pdf', 'Assignment.pdf'], ['text', 'Shopping list.txt'], ['video', 'Wedding dance.mp4'], ['sheet', 'Bills.csv'], ['code', 'timer.py'], ['archive', 'Fonts.zip']];
  const riders = things.map(([t, n]) => { const w = h('div', { class: `wash t-${t}` }); w.innerHTML = t === 'folder' ? jhola : cloth(t); const el = h('div', { class: 'rider', 'aria-hidden': 'true' }, peg(), w, h('b', {}, n)); town.append(el); return el; });
  const path = $('.town .line path'), right = $('.house.r .face', town); let off = 0, v = 0, last = 0, on = false, x0 = null, touched = false, W = 0, H = 0, gap = 0, raf;
  const size = () => { W = town.clientWidth; H = town.clientHeight; gap = Math.max(W / 5.2, riders[0].offsetWidth * 1.25); path.setAttribute('d', `M0 ${H * .16}Q${W / 2} ${H * .42} ${W} ${H * .16}`); town.querySelector('.line').setAttribute('viewBox', `0 0 ${W} ${H}`); put(); };
  const y = t => { const a = H * .16, b = H * .42; return (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * a; };
  const put = () => { const all = gap * riders.length, w = riders[0].offsetWidth; riders.forEach((r, i) => { let x = ((i * gap + off) % all + all) % all - gap; const was = r.x; r.x = x; const t = Math.max(0, Math.min(1, x / W)), tilt = Math.max(-13, Math.min(13, -v * .9)) + Math.sin(last / 900 + i) * (calm() ? 0 : 1.2); r.style.transform = `translate(${x - w / 2}px,${y(t)}px) rotate(${tilt}deg)`; r.style.transformOrigin = '50% 0'; r.style.visibility = x < -w || x > W + w ? 'hidden' : ''; if (was !== undefined && was < W * .84 && x >= W * .84 && x - was < 90) { right.animate?.([{ translate: '0 0' }, { translate: '0 -9px' }, { translate: '0 0' }], { duration: 380, easing: 'ease-out' }); if (touched) { sound.clip(); buzz(); } } }); };
  const tick = t => { const dt = Math.min(40, t - last || 16); last = t; if (x0 === null) { v += (.55 - v) * .03; off += v * dt / 16; } put(); raf = on ? requestAnimationFrame(tick) : 0; };
  new ResizeObserver(size).observe(town);
  new IntersectionObserver(([e]) => { on = e.isIntersecting && !calm(); if (on && !raf) raf = requestAnimationFrame(tick); }).observe(town);
  town.addEventListener('pointerdown', e => { x0 = e.clientX; v = 0; touched = true; town.setPointerCapture(e.pointerId); sound.unclip(); });
  town.addEventListener('pointermove', e => { if (x0 === null) return; const d = e.clientX - x0; x0 = e.clientX; off += d; v = v * .6 + d * .4; if (!on) put(); });
  const up = () => { x0 = null; }; town.addEventListener('pointerup', up); town.addEventListener('pointercancel', up);
  town.addEventListener('keydown', e => { const d = { ArrowRight: 14, ArrowLeft: -14 }[e.key]; if (d) { e.preventDefault(); touched = true; if (on) v = d; else { off += d * 4; put(); } } });
}
const dn = $('.daynight');
if (dn) {
  const b = $('button', dn), set = x => { x = Math.max(4, Math.min(96, x)); dn.style.setProperty('--x', `${x}%`); b.setAttribute('aria-valuenow', Math.round(x)); dn.x = x; }; set(58); b.append(peg());
  const move = e => { const r = dn.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
  dn.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !e.target.closest('button')) return; dn.setPointerCapture(e.pointerId); move(e); sound.pulley(); dn.onpointermove = move; });
  const stop = () => { dn.onpointermove = null; }; dn.addEventListener('pointerup', stop); dn.addEventListener('pointercancel', stop);
  b.addEventListener('keydown', e => { const d = { ArrowLeft: -4, ArrowRight: 4 }[e.key]; if (d) { e.preventDefault(); set(dn.x + d); } });
}
const works = $('.works');
if (works) { let x0 = null, s0, moved; works.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { x0 = e.clientX; s0 = works.scrollLeft; moved = 0; } }); addEventListener('pointermove', e => { if (x0 !== null) { moved = Math.abs(e.clientX - x0); works.style.scrollSnapType = 'none'; works.scrollLeft = s0 - (e.clientX - x0); } }); addEventListener('pointerup', () => { if (x0 !== null) { x0 = null; works.style.scrollSnapType = ''; } }); works.addEventListener('click', e => moved > 6 && e.preventDefault(), true); works.addEventListener('dragstart', e => e.preventDefault()); }
const clock = $('.clock');
if (clock) { const t = () => { const d = new Date(Date.now() + (345 + new Date().getTimezoneOffset()) * 6e4), hr = d.getHours(); clock.textContent = `${hr % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${hr < 12 ? 'AM' : 'PM'}`; const up = hr >= 9 || hr < 3; $('#awake').textContent = hr < 3 ? 'His light is on. This is when most commits happen.' : up ? 'His light is on.' : 'His light is off. He was up late.'; $$('.lamp').forEach(l => { l.style.opacity = up ? 1 : .12; }); }; t(); setInterval(t, 10000); }
