// The build supplies version and files. Network-first for HTML so deploys show up immediately;
// cache-first for content-hashed assets and desk artwork.
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(version)
      .then(cache => cache.addAll(files.map(path => new Request(path, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('scroll-trap-') && key !== version)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const path = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  if (event.request.mode === 'navigate' || path === 'index.html') {
    event.respondWith(
      fetch(event.request)
        .then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(version).then(cache => cache.put('index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => (await caches.open(version).then(cache => cache.match('index.html'))) || Response.error())
    );
    return;
  }
  if (!files.includes(path)) return;
  event.respondWith(caches.open(version).then(async cache =>
    (await cache.match(path)) || fetch(event.request)));
});
