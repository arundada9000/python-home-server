import { h } from './dom.js';
import { sheet, toast } from './ui.js';
import { feel } from './feel.js';
let prompt_ = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt_ = e; });
addEventListener('appinstalled', () => { prompt_ = null; feel('landed'); toast('SajiloCloud is on your home screen'); });
const standing = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
export const canInstall = () => !standing();
export async function install() {
  if (prompt_) { prompt_.prompt(); await prompt_.userChoice; prompt_ = null; return; }
  const ios = /iPhone|iPad/.test(navigator.userAgent), phone = ios || /Android/.test(navigator.userAgent);
  const steps = ios ? ['Tap the Share button in Safari.', 'Choose “Add to Home Screen”.', 'Tap Add.'] : phone ? ['Open your browser\'s menu.', 'Choose “Add to Home screen” or “Install app”.'] : ['Look for the install icon at the right end of the address bar.', 'No icon? Open http://localhost on the server computer, or turn on HTTPS.'];
  sheet({ title: 'Put it on your home screen', body: [h('ol', { class: 'prose' }, steps.map(s => h('li', {}, s))), !isSecureContext && h('div', { class: 'hint', style: { 'margin-top': '1rem' } }, h('p', {}, 'Browsers only allow a full install, offline page and notifications over HTTPS or on localhost. The guide shows how to turn on HTTPS at home.'), h('p', {}, h('a', { href: '/site/blog/https-on-a-home-network/' }, 'Turn on HTTPS')))] });
}
