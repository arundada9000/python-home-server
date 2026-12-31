// 404, 403 and offline share one thing: a rope you can play while you work out where to go.
import { $, h } from './dom.js';
import { rope } from './rope.js';
import { scenes, street } from './art.js';
import { applyPrefs } from './prefs.js';
applyPrefs();
const kind = document.body.dataset.kind;
$('#rope').append(rope()); $('#picture').append((kind === 'offline' ? scenes.snapped : kind === '403' ? scenes.alone : scenes.search)());
document.body.append(h('div', { style: { 'margin-top': 'auto' } }, street(kind === 'offline' ? 0 : 1)));
const again = $('#again'); if (again) { const look = () => fetch('/api/info', { cache: 'no-store' }).then(r => r.ok && location.reload()).catch(() => {}); again.onclick = look; setInterval(look, 5000); }
