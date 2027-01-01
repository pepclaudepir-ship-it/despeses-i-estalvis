// Desa l'app al dispositiu perquè s'obri sense connexió
const V = 'pir-01abf30337', FILES = ["./", "app.js", "archivo.woff2", "copia.js", "icon-180.png", "icon-192.png", "icon-512.png", "local.js", "manifest.webmanifest", "pdf.min.js", "pdf.worker.min.js", "support.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('pir-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
