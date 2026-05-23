const CACHE_NAME = 'bhasha-setu-v1';

// Key local assets to cache immediately
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
];

// External CDNs that must be cached for the app to function offline
const EXTERNAL_CDNS = [
  'https://cdn.tailwindcss.com',
  'https://unpkg.com/lucide@latest',
  'https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@300;400;500;700;900&family=Outfit:wght@300;400;500;600;700;800&display=swap',
  'https://fonts.gstatic.com/'
];

// Install: Cache app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] Caching local app shell');
        return cache.addAll(ASSETS_TO_CACHE);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate: Clean up old versions
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[Service Worker] Removing old cache version:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Stale-While-Revalidate caching strategy
self.addEventListener('fetch', (event) => {
  // Only handle standard GET requests
  if (event.request.method !== 'GET') return;

  const url = event.request.url;

  // Determine if this request should be cached
  const isCacheable = ASSETS_TO_CACHE.some(asset => url.includes(asset)) || 
                      EXTERNAL_CDNS.some(cdn => url.startsWith(cdn)) ||
                      url.includes('fonts.gstatic.com') ||
                      url.includes('fonts.googleapis.com');

  if (isCacheable) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        const fetchPromise = fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return networkResponse;
        }).catch((err) => {
          console.warn('[Service Worker] Network failed, serving cached resource:', err);
        });

        // Return the cached response immediately if available, falling back to network
        return cachedResponse || fetchPromise;
      })
    );
  } else {
    // Standard fetch for non-cached dynamic requests
    event.respondWith(fetch(event.request));
  }
});
