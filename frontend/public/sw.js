// MindGuard AI Service Worker — Offline Support + Push Notifications
// v5 — aggressive dev-mode self-destruct + stricter _next/ bypass
const CACHE_NAME = 'mindguard-v5';
const OFFLINE_URL = '/offline';

const STATIC_ASSETS = ['/', '/offline', '/manifest.json'];

// ─── INSTALL ──────────────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  // In development, skip caching entirely and activate immediately
  if (self.location.hostname === 'localhost' || self.location.hostname === '127.0.0.1') {
    self.skipWaiting();
    return;
  }
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// ─── ACTIVATE ─────────────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      // Delete ALL caches — ensures no stale assets survive
      caches.keys().then((keys) =>
        Promise.all(keys.map((k) => caches.delete(k)))
      ),
      self.clients.claim(),
    ])
  );
});

// ─── FETCH ────────────────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // In development (localhost), pass ALL requests through — never intercept
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return;

  // Never intercept non-GET requests
  if (request.method !== 'GET') return;
  // Never intercept API calls
  if (url.pathname.startsWith('/api/')) return;
  // CRITICAL: Never intercept Next.js internal assets — causes MIME type errors
  if (url.pathname.startsWith('/_next/')) return;
  if (url.pathname.startsWith('/__nextjs')) return;
  // Never intercept webpack HMR
  if (url.pathname.includes('.hot-update.')) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          // Only cache successful navigation responses (HTML pages)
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
          return fetch(request);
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
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(url);
          return client.focus();
        }
      }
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
        const tokenAge = Date.now() - (log.tokenIssuedAt || 0);
        if (tokenAge > 14 * 60 * 1000) {
          await deleteFromDB(db, 'offline-moods', log.id);
          continue;
        }
        const res = await fetch('/api/mood/log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${log.token}` },
          body: JSON.stringify(log.data),
        });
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
