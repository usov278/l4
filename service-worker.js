'use strict';

const CACHE_PREFIX = 'quiet-light-precache-';
const CACHE = CACHE_PREFIX + 'v1';
const PRECACHE = [
  'index.html', 'catalog.html', 'product.html', 'cart.html', 'checkout.html', 'soon.html', 'contacts.html', 'team.html',
  'manifest.webmanifest',
  'assets/css/mobilekit.css', 'assets/css/quiet.css',
  'assets/css/inc/bootstrap/bootstrap.min.css', 'assets/css/inc/splide/splide.min.css',
  'assets/js/bootstrap.min.js', 'assets/js/splide.min.js', 'assets/js/app.js',
  'assets/img/catalog-board.png', 'assets/img/icon-192.png', 'assets/img/icon-512.png'
];
const scope = new URL(self.registration.scope);
const files = new Set(PRECACHE.map(file => new URL(file, scope).href));
const home = new URL('index.html', scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(PRECACHE.map(file => new Request(new URL(file, scope), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const canonical = url.pathname === scope.pathname ? home : new URL(url.pathname, scope).href;
  if (!files.has(canonical) && event.request.mode !== 'navigate') return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (files.has(canonical)) {
      const cached = await cache.match(canonical);
      if (cached) return cached;
    }
    try { return await fetch(event.request); }
    catch (error) {
      if (event.request.mode === 'navigate') {
        const fallback = await cache.match(home);
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});
