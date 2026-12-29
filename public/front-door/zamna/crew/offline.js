// Bump the version with the portal assets. Only the fixed guest kit is available offline.
const version = 'zamna-crew-v4';
const assets = [
  'start.html',
  'crew.js',
  'crew.css',
  'night.webp',
  'mist.svg',
  '../../Satoshi-Medium.woff2',
];
const urls = assets.map((file) => new URL(file, self.location.href).href);
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      await cache.addAll(urls.map((url) => new Request(url, { cache: 'reload' })));
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('zamna-crew-') && key !== version) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  if (!urls.includes(url.href)) return;
  event.respondWith(
    caches.open(version).then(async (cache) => (await cache.match(url.href)) || fetch(event.request)),
  );
});
