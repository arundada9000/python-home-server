// Keeps the app itself ready for when the server is away. Your files are never stored here.
const CACHE = 'sajilo-2.1.0';
const SHELL = ['/', '/offline.html', '/css/line.css', '/css/app.css', '/css/motion.css', '/fonts/anek-latin.woff2', '/fonts/anek-dev-mini.woff2', '/icons/icon.svg', '/icons/icon-192.png', '/js/boot.js', '/js/lost.js', ...['app', 'api', 'art', 'dom', 'dusk', 'feel', 'icons', 'install', 'kit', 'live', 'motion', 'prefs', 'pulley', 'rope', 'textops', 'ui'].map(f => `/js/${f}.js`), ...['board', 'chores', 'commands', 'editor', 'files', 'help', 'links', 'note', 'palette', 'roof', 'settings', 'throw', 'tour', 'uploads', 'viewer'].map(f => `/js/views/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !/^\/($|css\/|js\/|fonts\/|icons\/|data\/commands\/|site\/|manifest|offline)/.test(u.pathname)) {
    if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html')));
    return;
  }
  e.respondWith(fetch(e.request).then(r => { if (r.ok && !u.pathname.startsWith('/site/')) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(u.pathname, copy))); } return r; })
    .catch(async () => (await caches.match(u.pathname)) || (e.request.mode === 'navigate' ? caches.match('/offline.html') : Response.error())));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(w => (w[0] ? w[0].focus() : self.clients.openWindow('/#/chores')))); });
