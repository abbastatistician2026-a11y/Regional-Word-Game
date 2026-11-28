// Offline support: cache the whole app, serve from cache, refresh in the background.
// Bump VERSION whenever files change so players get the update.
const VERSION = 'rwg-v5';
const FILES = [
  './', './index.html', './about.html', './privacy.html', './contact.html',
  './css/style.css', './js/app.js', './js/engine.js',
  './js/ui.js', './js/puzzles.js', './js/streaks.js', './js/card.js',
  './js/sync.js', './js/learn.js', './js/feedback.js', './js/app-config.js', './js/lang/hi.js', './js/cloud-ui.js', './js/firebase-config.js', './js/firebase-adapter.js', './js/games/guess.js', './js/games/search.js', './js/games/connect.js',
  './js/lang/en.js', './js/lang/kn.js', './js/lang/ta.js', './js/lang/ur.js',
  './manifest.json', './icons/icon.svg', './icons/logo.svg', './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      const network = fetch(e.request)
        .then((res) => {
          if (res.ok) cache.put(e.request, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
