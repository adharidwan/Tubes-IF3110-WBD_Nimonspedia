const CACHE_NAME = 'nimonspedia-v1';
const OFFLINE_URL = '/offline.html';

const urlsToCache = [
  '/',
  '/css/base.css',
  '/css/home.css',
  '/css/buyer.css',
  '/css/main.css',
  '/image/logo.png',
  '/offline.html'
];

// Install Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
      .catch((error) => {
        console.error('Cache installation failed:', error);
      })
  );
  self.skipWaiting();
});

// Activate Service Worker
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch Strategy: Network First, fallback to Cache
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Skip API and non-GET requests to avoid caching auth/data calls
  const isApi = request.url.includes('/api/');
  const isNonGet = request.method !== 'GET';
  if (isApi || isNonGet) {
    event.respondWith(fetch(request));
    return;
  }

  // SPA navigations
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_URL))
    );
    return;
  }

  // Network first, then cache
  event.respondWith(
    fetch(request)
      .then((response) => {
        const responseToCache = response.clone();

        if (response.status === 200) {
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
        }

        return response;
      })
      .catch(() => caches.match(request))
  );
});
