/* Living Word cache refresh. Cache names follow the release build. */
const BUILD = '0.1.141-22d6d5e2';
const CACHE = 'lw-assets-' + BUILD;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.add(new Request('./index.html?v=' + BUILD, {cache:'reload'}));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (url.pathname.endsWith('/version.json') || url.pathname.endsWith('/sw.js')) return;
  const rel = url.pathname.slice(scope.pathname.length);
  const asset = /^(.*\.(js|css|html|webmanifest)|)$/.test(rel) && !rel.includes('/') || rel === 'art/study-bg-portrait.webp' || rel === 'art/study-bg-landscape.webp' || rel.startsWith('img/reading-kit/') && /\.(js|css)$/.test(rel);
  if (req.mode !== 'navigate' && !asset) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req, {cache:'no-cache'});
      if (res.ok && res.type === 'basic' && req.mode !== 'navigate') {
        event.waitUntil(cache.put(req, res.clone()));
      }
      return res;
    } catch (err) {
      const hit = await cache.match(req);
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const index = await cache.match('./index.html?v=' + BUILD);
        if (index) return index;
      }
      throw err;
    }
  })());
});
