// Desa l'app al dispositiu perquè s'obri sense connexió
const V = 'estalvis-aae2adf114', FILES = ['./', 'local.js', 'importa.js', 'manifest.webmanifest', 'archivo.woff2', 'archivo-italic.woff2', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('estalvis-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (['pir/', 'proposits/'].some(d => new URL(e.request.url).pathname.startsWith(new URL(d, self.registration.scope).pathname))) return; // aquestes apps tenen el seu propi sw.js
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
