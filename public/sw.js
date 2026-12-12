const CACHE_NAME = 'annoying-ayush-pwa-v4';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const shell = await fetch('/index.html', { cache: 'reload' });
    if (!shell.ok) throw new Error('Game shell unavailable');
    const html = await shell.clone().text();
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(match => match[1]);
    const wardrobe = [
      'shirt_sage', 'shirt_rose', 'shirt_white', 'shirt_navy', 'shirt_maroon', 'shirt_check',
      'tshirt_forest', 'tshirt_brick', 'tshirt_black', 'tshirt_white', 'tshirt_stripe',
      'pants_original', 'pants_olive', 'pants_lightdenim', 'pants_denim', 'pants_black', 'pants_beige',
      'shoes_original', 'shoes_navy', 'shoes_wine', 'shoes_white', 'shoes_black', 'shoes_brown'
    ].map(item => `/wardrobe/${item}.jpg`);
    await cache.addAll([...new Set(assets), '/models/ayush.glb',
      ...wardrobe, '/studio/games.webp',
      '/studio/sunset-portrait.webp', '/studio/night-portrait.webp', '/studio/garden-portrait.webp',
      '/studio/fredoka.woff2', '/studio/outfit.woff2', '/studio/toys.webp',
      '/studio/studio.webp', '/studio/portrait.webp', '/studio/sunset.webp', '/studio/night.webp', '/studio/garden.webp', '/voice/phrase-capture.js',
      '/manifest.json', '/manifest.webmanifest', '/favicon.svg', '/apple-touch-icon.png',
      '/pwa-192x192.png', '/pwa-512x512.png', '/pwa-maskable-512x512.png']);
    await cache.put('/index.html', shell);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('annoying-ayush-pwa-') && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (request.mode === 'navigate') {
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put('/index.html', response.clone());
        if (response.status < 500) return response;
      } catch { /* Use the installed shell while offline. */ }
      return await cache.match('/index.html') || Response.error();
    }
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.status === 200) await cache.put(request, response.clone());
    return response;
  })());
});
