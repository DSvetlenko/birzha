// При любом изменении файлов поменяй номер версии, иначе на телефоне останется старая копия.
const V = 'birzha-2';
const FILES = ['./', 'index.html', 'style.css', 'content.js', 'widgets.js', 'app.js', 'manifest.json',
  'fonts/yeseva-one-cyrillic-400-normal.woff2', 'fonts/yeseva-one-latin-400-normal.woff2',
  'fonts/golos-text-cyrillic-wght-normal.woff2', 'fonts/golos-text-latin-wght-normal.woff2',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('birzha-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('index.html')) || fetch(e.request)));
});
