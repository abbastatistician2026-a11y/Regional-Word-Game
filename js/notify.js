// Reminder notifications.
//  1. Web Push (reliable): the phone subscribes, the subscription is stored in Firestore, and a
//     scheduled GitHub Action (tools/send-reminders.mjs) sends up to 3 reminders a day.
//  2. Periodic background sync (no server): Android may wake the app about once a day to show a
//     streak reminder. Used when push is not set up, and as a backup.
// The service worker (sw.js) writes the actual message, using the state saved here.
import APP from './app-config.js';
import { savePushSubscription, deletePushSubscription } from './cloud-ui.js';

export const STATE_CACHE = 'rwg-state';
export const STATE_URL = './__rwg_state';

export const supported = () => 'Notification' in window && 'serviceWorker' in navigator;

/** Save what the service worker needs to personalise messages (streak, language, played today). */
export async function saveStateForWorker(state) {
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open(STATE_CACHE);
    const old = await cache.match(STATE_URL);
    const prev = old ? await old.json() : {};
    await cache.put(STATE_URL, new Response(JSON.stringify({ ...prev, ...state }), { headers: { 'Content-Type': 'application/json' } }));
  } catch { /* private mode: reminders still work, just less personal */ }
}

async function endpointId(endpoint) {
  const bytes = new TextEncoder().encode(endpoint);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function base64ToBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/**
 * Turn reminders on (freq 1 or 3) or off (0). Returns 'on', 'off', 'denied' or 'unsupported'.
 * Must be called from a tap (browsers only show the permission prompt after a user action).
 */
export async function setReminders(freq, { lang, lastPlayed } = {}) {
  if (!supported()) return 'unsupported';
  const reg = await navigator.serviceWorker.ready;
  if (!freq) {
    await saveStateForWorker({ reminders: 0 });
    try {
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await deletePushSubscription(await endpointId(sub.endpoint)).catch(() => {});
        await sub.unsubscribe();
      }
      if (reg.periodicSync) await reg.periodicSync.unregister('rwg-reminder');
    } catch { /* already off */ }
    return 'off';
  }
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (perm !== 'granted') return 'denied';
  await saveStateForWorker({ reminders: freq });

  // Backup: periodic background sync (installed app on Android; the phone decides timing).
  try {
    if (reg.periodicSync) await reg.periodicSync.register('rwg-reminder', { minInterval: 12 * 60 * 60 * 1000 });
  } catch { /* not allowed in this browser */ }

  // Main: Web Push, if the sender is set up.
  if (APP.pushPublicKey && reg.pushManager) {
    try {
      const sub = (await reg.pushManager.getSubscription())
        || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64ToBytes(APP.pushPublicKey) });
      const json = sub.toJSON();
      await savePushSubscription(await endpointId(sub.endpoint), {
        endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth, freq, lang: lang || 'en', lastPlayed: lastPlayed || '',
      });
    } catch { /* push unavailable: periodic sync still reminds */ }
  }
  return 'on';
}

/** Tell the sender the player has played today, so it skips the later reminders. */
export async function markPlayedToday(dateKey, freq) {
  await saveStateForWorker({ lastPlayed: dateKey });
  if (!freq || !APP.pushPublicKey || !supported()) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) await savePushSubscription(await endpointId(sub.endpoint), { lastPlayed: dateKey }, true);
  } catch { /* not important */ }
}
