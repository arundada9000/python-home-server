import { btn, h, touchy } from '../dom.js';
import { segments, sheet } from '../ui.js';
const KEYS = [['Find anything', '/', 'Ctrl K'], ['Upload files', 'U'], ['New folder', 'N'], ['New text file', 'Shift N'], ['Move around the line', 'Arrow keys'], ['Open', 'Enter'], ['Peg (select)', 'Space'], ['Peg everything', 'Ctrl A'], ['Rename', 'F2'], ['Delete', 'Del'], ['Cut, copy, paste', 'Ctrl X', 'Ctrl C', 'Ctrl V'], ['Up one folder', 'Backspace'], ['Actions menu', 'Shift F10'], ['Day or night', 'D'], ['Files, sheet, note, chores', '1', '2', '3', '4'], ['Links, commands, roof', '5', '6', '7'], ['This list', '?']];
const HANDS = [['Press and hold a file', 'Open its actions'], ['Swipe a list row left', 'Delete it'], ['Swipe a list row right', 'Select it'], ['Pull the page down', 'Refresh'], ['Swipe a photo sideways', 'Next or previous'], ['Swipe a photo down', 'Close it'], ['Pinch or double tap a photo', 'Zoom'], ['Swipe a chore right or left', 'Done, or remove'], ['Pull a sheet down', 'Close it']];
const MOUSE = [['Right click a file', 'Open its actions'], ['Ctrl click, Shift click', 'Select several'], ['Drag a file onto a folder', 'Move it'], ['Drag a file to your desktop', 'Download it'], ['Drop files on the page', 'Upload them'], ['Scroll on a photo', 'Zoom']];
const table = rows => h('dl', { class: 'keys' }, rows.flatMap(([a, ...k]) => [h('dt', {}, a), h('dd', {}, k.map((x, i) => [i ? ' ' : '', h('kbd', {}, x)]))]));
const words = rows => h('dl', { class: 'keys' }, rows.flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]));
export function help(tab = touchy() ? 'hands' : 'keys') {
  const body = h('div', { class: 'part' }), draw = t => body.replaceChildren(t === 'keys' ? table(KEYS) : t === 'hands' ? words(HANDS) : words(MOUSE)); draw(tab);
  const s = sheet({ title: 'How to do things', tall: true, body: [segments('Kind', [['keys', 'Keyboard'], ['mouse', 'Mouse'], ['hands', 'Touch']], tab, draw), body], actions: [h('a', { class: 'btn', href: '/site/help/' }, 'Full guide'), btn('Show the tour', 'play', () => { s.close(); import('./tour.js').then(t => t.tour()); }, 'main')] });
}
