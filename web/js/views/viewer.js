// Look at a photo, video, song or PDF without leaving the line.
import { $, btn, cloth, fileUrl, h, icon, iconBtn, size, saveAs, typeOf, thumbUrl } from '../kit.js';
import { buzz, feel } from '../feel.js';
import { openFull } from '../ui.js';

const clock = s => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

export function view(list, index, { onMenu, onDetails }) {
  const stage = h('div', { class: 'stage' }), title = h('b'), sub = h('small'), foot = h('div');
  let item, media, scale = 1, px = 0, py = 0, layer;
  const close = () => layer.close();
  const box = h('div', { class: 'viewer' }, h('header', {}, h('div', {}, title, sub), iconBtn('Details', 'info', () => onDetails(item)), iconBtn('Download', 'download', () => { saveAs(fileUrl(item.path, true), item.name); feel('pulley'); }), iconBtn('More', 'more', e => onMenu(item, e.currentTarget, close)), iconBtn('Close', 'x', close)), stage, foot);
  const place = (anim) => { const el = stage.firstElementChild; if (!el) return; el.style.transition = anim ? 'transform .28s var(--out)' : 'none'; el.style.transform = `translate(${px}px,${py}px) scale(${scale})`; };
  function show(i, dir = 0) {
    index = (i + list.length) % list.length; item = list[index];
    title.textContent = item.name; sub.textContent = `${size(item.size)}${list.length > 1 ? ` · ${index + 1} of ${list.length}` : ''}`;
    media?.pause(); media = null; scale = 1; px = py = 0; foot.replaceChildren(); stage.replaceChildren();
    const type = typeOf(item), url = fileUrl(item.path);
    if (type === 'image') {
      const img = h('img', { alt: item.name, draggable: false, src: url });
      img.style.cssText = `background:url("${thumbUrl(item.path, item)}") center/contain no-repeat`;
      img.onload = () => { img.style.background = ''; }; img.onerror = () => cannot(item);
      stage.append(img);
      for (const n of [1, -1]) { const k = list[(index + n + list.length) % list.length]; if (k !== item && typeOf(k) === 'image') new Image().src = fileUrl(k.path); }
    } else if (type === 'video' || type === 'audio') {
      media = h(type, { src: url, autoplay: true, playsInline: true, preload: 'metadata' });
      media.onerror = () => cannot(item);
      if (type === 'audio') { const w = h('div', { class: 'wash t-audio' }); w.innerHTML = cloth('audio'); stage.append(h('div', { class: 'disc' }, w, media)); } else stage.append(media);
      foot.append(player(media, stage, type));
    } else if (type === 'pdf') stage.append(h('iframe', { src: url, title: item.name }));
    else cannot(item);
    if (dir) stage.firstElementChild?.animate?.([{ transform: `translateX(${dir * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' });
    if (list.length > 1) stage.append(iconBtn('Previous', 'left', () => step(-1), 'step prev'), iconBtn('Next', 'right', () => step(1), 'step next'));
  }
  const cannot = it => { foot.replaceChildren(); const w = h('div', { class: `wash t-${typeOf(it)}` }); w.innerHTML = cloth(typeOf(it)); stage.replaceChildren(h('div', { class: 'disc' }, w, h('p', {}, 'Your browser can\'t show this kind of file, but you can download it.'), btn('Download', 'download', () => saveAs(fileUrl(it.path, true), it.name), 'main'))); };
  const step = d => { if (list.length > 1) { show(index + d, d); buzz(); } };

  // Swipe sideways to move on, down to close, pinch or double tap to zoom.
  const fingers = new Map(); let start, lastTap = 0;
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('button,iframe,a')) return;
    fingers.set(e.pointerId, e); stage.setPointerCapture(e.pointerId);
    const [a, b] = [...fingers.values()];
    start = b ? { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), scale } : { x: e.clientX, y: e.clientY, px, py, t: e.timeStamp };
  });
  stage.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, e);
    const [a, b] = [...fingers.values()];
    if (b && start.d) { scale = Math.max(1, Math.min(8, start.scale * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / start.d)); place(); return; }
    if (start.d) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (scale > 1) { px = start.px + dx; py = start.py + dy; place(); } else if (e.pointerType !== 'mouse') { const el = stage.firstElementChild; el.style.transition = 'none'; el.style.transform = Math.abs(dx) > Math.abs(dy) ? `translateX(${dx}px)` : `translateY(${Math.max(0, dy)}px) scale(${1 - Math.max(0, dy) / 1400})`; }
  });
  const end = e => {
    if (!fingers.delete(e.pointerId) || fingers.size || !start) return;
    const s = start; start = null; if (s.d) { if (scale < 1.05) { scale = 1; px = py = 0; } place(true); return; }
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.hypot(dx, dy) < 8) {
      const twice = e.timeStamp - lastTap < 320; lastTap = e.timeStamp;
      if (twice && typeOf(item) === 'image') { scale = scale > 1 ? 1 : 2.5; px = py = 0; place(true); buzz(); } else if (media && !twice && typeOf(item) === 'video') media.paused ? media.play() : media.pause();
      return;
    }
    if (scale > 1) return;
    if (e.pointerType !== 'mouse' && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    else if (e.pointerType !== 'mouse' && dy > 110) close(); else place(true);
  };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  stage.addEventListener('wheel', e => { if (typeOf(item) !== 'image') return; e.preventDefault(); scale = Math.max(1, Math.min(8, scale * (e.deltaY < 0 ? 1.15 : .87))); if (scale === 1) px = py = 0; place(); }, { passive: false });
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1);
    else if (e.key === ' ' && media && !e.target.closest('button')) { e.preventDefault(); media.paused ? media.play() : media.pause(); }
  });
  layer = openFull(box, 'Viewer', () => media?.pause());
  show(index);
}

function player(media, stage, type) {
  const now = h('span', {}, '0:00'), all = h('span', {}, '0:00'), scrub = h('div', { class: 'scrub', role: 'slider', tabIndex: 0, 'aria-label': 'Position', 'aria-valuemin': '0', 'aria-valuemax': '100' }, h('i'));
  const play = iconBtn('Play or pause', 'pause', () => (media.paused ? media.play() : media.pause()));
  const loud = iconBtn('Sound on or off', 'sound', () => { media.muted = !media.muted; loud.replaceChildren(icon(media.muted ? 'mute' : 'sound')); });
  const sync = () => { play.replaceChildren(icon(media.paused ? 'play' : 'pause')); stage.classList.toggle('playing', !media.paused); };
  media.onplay = media.onpause = sync; media.autoplay && media.play().catch(sync);
  media.ontimeupdate = () => { const p = media.currentTime / media.duration || 0; scrub.style.setProperty('--p', p); scrub.setAttribute('aria-valuenow', Math.round(p * 100)); scrub.setAttribute('aria-valuetext', clock(media.currentTime)); now.textContent = clock(media.currentTime); all.textContent = clock(media.duration); };
  const seek = e => { const r = scrub.getBoundingClientRect(); if (media.duration) media.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * media.duration; };
  scrub.onpointerdown = e => { scrub.setPointerCapture(e.pointerId); seek(e); }; scrub.onpointermove = e => e.buttons && seek(e);
  scrub.onkeydown = e => { const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (d) { e.stopPropagation(); media.currentTime += d; } };
  return h('div', { class: 'player' }, play, now, scrub, all, loud, type === 'video' && iconBtn('Full screen', 'full', () => (media.requestFullscreen?.() || media.webkitEnterFullscreen?.())));
}
