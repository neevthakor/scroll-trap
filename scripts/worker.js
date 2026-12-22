// The build supplies version and files. Serve only game assets from this cache.
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(files.map(path => new Request(path, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('scroll-trap-') && key !== version)
    .map(key => caches.delete(key)))));
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const path = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  if (!files.includes(path)) return;
  event.respondWith(caches.open(version).then(async cache =>
    (await cache.match(path)) || fetch(event.request)));
});
