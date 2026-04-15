// MindGuard AI Service Worker — Offline Support + Push Notifications
const CACHE_NAME = 'mindguard-v2';
const OFFLINE_URL = '/offline';

const STATIC_ASSETS = ['/', '/offline', '/manifest.json'];

// ─── INSTALL ──────────────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// ─── ACTIVATE ─────────────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// ─── FETCH ────────────────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET') return;
  if (url.pathname.startsWith('/api/')) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response.ok && request.mode === 'navigate') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => {
          if (request.mode === 'navigate') {
            return caches.match(OFFLINE_URL).then(offline => offline || caches.match('/'));
          }
          // Return a basic response for non-navigation requests that fail
          return new Response('', { status: 200, statusText: 'OK' });
        });
    })
  );
});

// ─── PUSH NOTIFICATIONS ───────────────────────────────────────────────────────
self.addEventListener('push', (event) => {
  let data = { title: 'MindGuard AI 🧠', body: 'You have a new notification', url: '/notifications' };

  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch { /* use defaults */ }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icon-192.svg',
      badge: '/icon-192.svg',
      tag: data.tag || 'mindguard-notification',
      data: { url: data.url || '/notifications' },
      actions: [
        { action: 'open', title: 'Open' },
        { action: 'dismiss', title: 'Dismiss' },
      ],
    })
  );
});

// ─── NOTIFICATION CLICK ───────────────────────────────────────────────────────
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'dismiss') return;

  const url = event.notification.data?.url || '/notifications';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Focus existing window if open
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      // Open new window
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});

// ─── SCHEDULED MOOD REMINDER (via periodic background sync) ──────────────────
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'mood-reminder') {
    event.waitUntil(showMoodReminder());
  }
});

async function showMoodReminder() {
  const clients_list = await clients.matchAll({ type: 'window' });
  // Don't show if app is open
  if (clients_list.length > 0) return;

  return self.registration.showNotification('MindGuard AI 🧠', {
    body: "Hey! How are you feeling today? Take a moment to check in. 💙",
    icon: '/icon-192.svg',
    tag: 'mood-reminder',
    data: { url: '/dashboard' },
  });
}

// ─── BACKGROUND SYNC (offline mood logs) ─────────────────────────────────────
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-mood-logs') {
    event.waitUntil(syncOfflineMoodLogs());
  }
});

async function syncOfflineMoodLogs() {
  try {
    const db = await openDB();
    const logs = await getAllFromDB(db, 'offline-moods');
    for (const log of logs) {
      try {
        // Skip logs with tokens older than 14 minutes (15-min JWT expiry)
        // The service worker cannot refresh tokens — stale tokens will 401
        const tokenAge = Date.now() - (log.tokenIssuedAt || 0);
        if (tokenAge > 14 * 60 * 1000) {
          // Delete stale log — user will need to re-log when online
          await deleteFromDB(db, 'offline-moods', log.id);
          continue;
        }
        const res = await fetch('/api/mood/log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${log.token}` },
          body: JSON.stringify(log.data),
        });
        // Only delete on success — keep for retry on network errors
        if (res.ok || res.status === 400) {
          await deleteFromDB(db, 'offline-moods', log.id);
        }
      } catch { /* retry next sync */ }
    }
  } catch { /* IndexedDB not available */ }
}

// ─── IndexedDB helpers ────────────────────────────────────────────────────────
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('mindguard-offline', 1);
    req.onupgradeneeded = (e) => e.target.result.createObjectStore('offline-moods', { keyPath: 'id', autoIncrement: true });
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = reject;
  });
}
function getAllFromDB(db, store) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = reject;
  });
}
function deleteFromDB(db, store, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const req = tx.objectStore(store).delete(id);
    req.onsuccess = resolve;
    req.onerror = reject;
  });
}
