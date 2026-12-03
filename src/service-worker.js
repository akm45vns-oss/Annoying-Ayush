/* global self, caches */

// Vite replaces these markers with the build's cache version and asset list.
const CACHE_PREFIX = 'annoying-ayush-pwa-';
const CACHE_NAME = CACHE_PREFIX + '__BUILD_VERSION__';
const PRECACHE_URLS = '__PRECACHE_URLS__';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match('/')) || Response.error();
    }));
    return;
  }

  event.respondWith(caches.open(CACHE_NAME).then(async (cache) => (
    // The shell uses crossorigin module scripts, whose Origin header is absent at precache time.
    (await cache.match(request, { ignoreVary: true })) || fetch(request)
  )));
});
