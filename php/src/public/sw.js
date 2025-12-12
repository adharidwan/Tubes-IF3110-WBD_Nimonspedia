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

// Helpers for Push API
function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function fetchPublicKey() {
  try {
    const res = await fetch("/api/push/config", { credentials: "include" });
    const json = await res.json();
    return json?.data?.publicKey || null;
  } catch (err) {
    console.error("[SW] Failed to fetch push config", err);
    return null;
  }
}

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (err) {
    console.error("[SW] Failed to parse push payload", err);
  }

  const title = payload.title || "Nimonspedia";
  const options = {
    body: payload.body || "",
    tag: payload.tag || undefined,
    icon: payload.icon || "/image/logo.png",
    badge: payload.badge || "/image/logo.png",
    data: {
      url: payload.url || "/",
      ...(payload.data || {}),
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  const targetUrl = event.notification?.data?.url || "/";
  event.notification.close();

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (client.url.includes(targetUrl)) {
            return client.focus();
          }
        }
        return clients.openWindow(targetUrl);
      })
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const publicKey = await fetchPublicKey();
        const registration = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: publicKey ? urlBase64ToUint8Array(publicKey) : undefined,
        });

        await fetch("/api/push/subscriptions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(registration),
        });
      } catch (err) {
        console.error("[SW] Failed to resubscribe push", err);
      }
    })()
  );
});