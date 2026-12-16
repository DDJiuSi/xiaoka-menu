const scope = self.registration.scope;
const cacheName = `xiaoka-v1:${scope}`;
const home = new URL('./', scope).href;
const assets = ['manifest.webmanifest', 'icon.svg']
  .map(file => new URL(file, scope).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([home, ...assets]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key !== cacheName && /^xiaoka-v\d+:/.test(key) && key.endsWith(`:${scope}`))
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (event.request.mode === 'navigate' && (url.href === home || url.href === new URL('index.html', scope).href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(event.request);
        if (response.ok) {
          await cache.put(home, response.clone());
          return response;
        }
      } catch {
        // An offline launch can use the copy saved on the last visit.
      }
      return await cache.match(home) ?? Response.error();
    })());
  } else if (assets.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return await cache.match(event.request) ?? fetch(event.request);
    })());
  }
});
