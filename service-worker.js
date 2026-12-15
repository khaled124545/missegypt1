const CACHE_NAME = 'miss-egypt-v3';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './config.js'
];

self.addEventListener('install', event => {
  event.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache).catch(()=>{}))
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const isHTML = event.request.mode === 'navigate' || (event.request.headers.get('accept')||'').includes('text/html');
  if (isHTML) {
    // Network first for the page itself so a new deploy is picked up immediately
    event.respondWith(
      fetch(event.request).then(res => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put('./index.html', clone));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Cache first for static assets (icons, manifest, config)
  event.respondWith(
    caches.match(event.request).then(cached =>
      cached || fetch(event.request).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return res;
      })
    )
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => Promise.all(
      cacheNames.filter(n => n !== CACHE_NAME).map(n => caches.delete(n))
    )).then(() => self.clients.claim())
  );
});
