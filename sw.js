const CACHE_NAME = 'okayama-disaster-pwa-v1';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  // GAS API はネットワーク優先（失敗時のみキャッシュへフォールバック）
  if (event.request.url.includes('script.google.com')) {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request))
  );
});

function buildNotificationOptions(payload) {
  const category = payload.category || 'warning';
  const score = Number(payload.maxSeismicScore) || 0;
  const titleStr = String(payload.title || '');

  // 特別警報・土砂災害警戒情報・震度4以上を高緊急度扱い
  const isHighUrgency =
    titleStr.includes('特別警報') ||
    category === 'landslide' ||
    (category === 'earthquake' && score >= 4);

  if (isHighUrgency) {
    return {
      body: payload.body || '',
      tag: payload.tag || undefined,
      renotify: true,
      requireInteraction: true,
      vibrate: [400, 120, 400, 120, 600],
      data: {
        url: payload.url || './'
      }
    };
  }

  return {
    body: payload.body || '',
    tag: payload.tag || undefined,
    renotify: Boolean(payload.tag),
    requireInteraction: false,
    vibrate: [200, 100, 200],
    data: {
      url: payload.url || './'
    }
  };
}

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SHOW_ALERT') {
    const payload = event.data.payload || {};
    const title = payload.title || '岡山県 気象・災害情報';
    const options = buildNotificationOptions(payload);
    event.waitUntil(
      self.registration.showNotification(title, options)
    );
  }
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
      return null;
    })
  );
});
