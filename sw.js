// Service worker: offline play, reminder notifications.
//
// Caching is network-first: when online, players always get the newest files (no version bump
// needed after an update); when offline, the saved copy is used. VERSION only needs changing
// if the list of files below changes.
const VERSION = 'wgi-v24';
const STATE_CACHE = 'rwg-state';
const STATE_URL = './__rwg_state';
const NETWORK_TIMEOUT = 3500;
const FILES = [
  './', './index.html', './about.html', './privacy.html', './contact.html', './delete-account.html',
  './css/style.css', './js/app.js', './js/engine.js', './js/ui.js', './js/puzzles.js', './js/streaks.js',
  './js/card.js', './js/sync.js', './js/learn.js', './js/feedback.js', './js/notify.js', './js/riddles.js', './js/riddle-clues.js', './js/achievements.js', './js/anchor-words.js',
  './js/app-config.js', './js/analytics.js', './js/stats-model.js', './js/charts.js', './js/sfx.js', './js/course-data.js', './js/course-engine.js', './terms.html', './js/cloud-ui.js', './js/firebase-config.js', './js/firebase-adapter.js', './js/page.js',
  './js/games/guess.js', './js/games/search.js', './js/games/connect.js', './js/games/riddle.js', './js/games/memory.js', './js/games/lantern.js', './js/emoji.js', './js/meaning.js', './js/games/course.js', './js/games/insights.js',
  './audio/ta/index.json', './audio/en/index.json', './audio/hi/index.json', './audio/kn/index.json', './audio/ur/index.json',
  './js/lang/en.js', './js/lang/hi.js', './js/lang/kn.js', './js/lang/ta.js', './js/lang/ur.js',
  './manifest.json', './icons/icon.svg', './icons/logo.svg', './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== STATE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(networkFirst(e.request));
});

async function networkFirst(request) {
  const cache = await caches.open(VERSION);
  try {
    const res = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), NETWORK_TIMEOUT)),
    ]);
    if (res.status === 200) cache.put(request, res.clone()).catch(() => {}); // not 206 (audio range requests)
    return res;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') return cache.match('./index.html');
    return Response.error();
  }
}

// ---------------- Reminders ----------------

async function readState() {
  try {
    const cache = await caches.open(STATE_CACHE);
    const res = await cache.match(STATE_URL);
    return res ? await res.json() : {};
  } catch {
    return {};
  }
}

async function writeState(patch) {
  const cache = await caches.open(STATE_CACHE);
  const state = { ...(await readState()), ...patch };
  await cache.put(STATE_URL, new Response(JSON.stringify(state), { headers: { 'Content-Type': 'application/json' } }));
}

function todayKey() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const pickOne = (list) => list[(new Date().getDate() + new Date().getMonth()) % list.length];

/** Choose a friendly, varied message for this time of day. */
function message(slot, s) {
  const lang = s.langName || 'your language';
  const streak = s.streak || 0;
  const played = s.lastPlayed === todayKey();
  if (slot === 'morning') {
    return pickOne([
      { title: '🧩 Today\'s riddle is ready', body: `A fresh ${lang} riddle is waiting. One try, can you get it?`, open: '#riddle' },
      { title: '☀️ Good morning!', body: `Start the day with a new ${lang} word. Today's riddle takes one minute.`, open: '#riddle' },
      { title: '📚 Word of the day time', body: 'Solve today\'s riddle and learn a new word with your morning chai.', open: '#riddle' },
      { title: '🌱 A calm start', body: 'One riddle, one new word. Your daily brain warm-up is ready.', open: '#riddle' },
    ]);
  }
  if (slot === 'afternoon') {
    return pickOne([
      { title: '☕ Quick break?', body: 'A Word Search takes about two minutes. Relax and find the hidden words.', open: '#search' },
      { title: '🎯 Ready for the next level?', body: 'Your next Guess the Word level is waiting.', open: '#guess' },
      { title: '⭕ Join the letters', body: 'A new Word Connect level is ready when you are.', open: '#connect' },
      { title: `🌼 Learn a ${lang} word`, body: 'Every word you find comes with its meaning and pronunciation.', open: '' },
    ]);
  }
  // evening
  if (streak > 0 && !played) {
    return pickOne([
      { title: `🔥 Keep your ${streak}-day streak`, body: 'Finish any puzzle before midnight to keep it going.', open: '#riddle' },
      { title: `🔥 ${streak} days in a row!`, body: 'Don\'t break the chain. One quick puzzle is all it takes.', open: '#riddle' },
    ]);
  }
  return pickOne([
    { title: '🌙 Wind down with words', body: 'A calm puzzle is a nice way to end the day.', open: '' },
    { title: '✨ Start a streak tonight', body: 'Finish one puzzle today and your 🔥 streak begins.', open: '#riddle' },
    { title: '🧠 Tiny puzzle, big smile', body: 'Two minutes of words before bed?', open: '#search' },
  ]);
}

async function show(slot) {
  const s = await readState();
  const m = message(slot, s);
  await writeState({ lastNotified: todayKey() + ':' + slot });
  return self.registration.showNotification(m.title, {
    body: m.body,
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: `rwg-${slot}`, // a newer reminder replaces an older one instead of piling up
    data: { open: m.open },
  });
}

// Sent by tools/send-reminders.mjs. Payload: {"slot": "morning" | "afternoon" | "evening"}.
self.addEventListener('push', (e) => {
  let slot = 'morning';
  try { slot = (e.data && e.data.json().slot) || slot; } catch { /* plain text push */ }
  e.waitUntil(show(slot));
});

// Backup without a server: the phone wakes the app about once a day (timing decided by Android).
self.addEventListener('periodicsync', (e) => {
  if (e.tag !== 'rwg-reminder') return;
  e.waitUntil((async () => {
    const s = await readState();
    const today = todayKey();
    if (!s.reminders || s.lastPlayed === today || (s.lastNotified || '').startsWith(today)) return;
    const hour = new Date().getHours();
    if (hour < 9 || hour >= 22) return; // never at night
    await show(hour < 13 ? 'morning' : hour < 17 ? 'afternoon' : 'evening');
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL(`./index.html${(e.notification.data && e.notification.data.open) || ''}`, self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.startsWith(self.registration.scope)) {
        await w.focus();
        return w.navigate(target);
      }
    }
    return self.clients.openWindow(target);
  })());
});
