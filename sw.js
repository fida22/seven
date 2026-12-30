/* Offline support: use the network when it answers quickly, otherwise the saved copy.
   Change VERSION with every update, so phones notice it. If you add a file to the app, add it to FILES too. */
const VERSION = 'seven-11';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/styles.css', 'js/data.js', 'js/engine.js', 'js/figures.js', 'js/store.js', 'js/sheet.js', 'sheet.html', 'js/app.js', 'fonts/gabarito.woff2', 'fonts/figtree.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png', 'guide.pdf', 'vendor/pdf.js', 'vendor/pdf.worker.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('seven-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION), saved = await cache.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await cache.match('index.html') : undefined);
    const net = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!saved) return net;
    net.catch(() => {});
    return Promise.race([net.catch(() => saved), new Promise(r => setTimeout(() => r(saved), 1500))]);
  })());
});
