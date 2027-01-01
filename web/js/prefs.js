// Preferences stay on this device.
const DEFAULTS = { sky: 'sun', view: 'grid', sort: 'name', cell: '138', sound: 'on', haptics: 'on', motion: 'on', peg: 'on' };
export const pref = k => localStorage.getItem(`sajilo.${k}`) ?? DEFAULTS[k];
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off';
export function setPref(k, v) {
  const was = isNight(); localStorage.setItem(`sajilo.${k}`, v);
  if (k !== 'sky' || was === isNight() || still() || !document.startViewTransition) return applyPrefs();
  const r = document.documentElement; r.classList.add('sky-turn');
  document.startViewTransition(applyPrefs).finished.catch(() => {}).finally(() => r.classList.remove('sky-turn'));
}
export const isNight = () => { const s = pref('sky'), hr = new Date().getHours(); return s === 'night' || (s === 'sun' && (hr >= 18 || hr < 6)); };
export function applyPrefs() {
  const r = document.documentElement;
  r.dataset.sky = isNight() ? 'night' : 'day'; r.dataset.motion = pref('motion'); r.dataset.peg = pref('peg');
  r.style.setProperty('--cell', `${pref('cell')}px`);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', isNight() ? '#0d1434' : '#a9d3f5');
}
