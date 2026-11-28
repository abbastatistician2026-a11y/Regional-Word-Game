// Sends reminder notifications. Run by .github/workflows/reminders.yml three times a day.
//   node tools/send-reminders.mjs morning|afternoon|evening
// Needs these environment variables (GitHub secrets):
//   FIREBASE_SERVICE_ACCOUNT  JSON key of a Firebase service account (Project settings → Service accounts)
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY  from "npx web-push generate-vapid-keys"
//   CONTACT_EMAIL             shown to push services if there is a problem
// Rules: morning goes to everyone with reminders on; afternoon and evening only to players who
// chose "up to 3 a day" and have not played yet today (India time).
import webpush from 'web-push';
import admin from 'firebase-admin';

const slot = process.argv[2];
if (!['morning', 'afternoon', 'evening'].includes(slot)) {
  console.error('Usage: node tools/send-reminders.mjs morning|afternoon|evening');
  process.exit(1);
}
const { FIREBASE_SERVICE_ACCOUNT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CONTACT_EMAIL } = process.env;
if (!FIREBASE_SERVICE_ACCOUNT || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
  console.log('Reminders are not set up yet (missing secrets). Nothing sent.');
  process.exit(0);
}

admin.initializeApp({ credential: admin.credential.cert(JSON.parse(FIREBASE_SERVICE_ACCOUNT)) });
webpush.setVapidDetails(`mailto:${CONTACT_EMAIL || 'statstech2023@gmail.com'}`, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
const db = admin.firestore();

// Today's date in India (UTC+5:30), matching the players' "played today" date.
const ist = new Date(Date.now() + 5.5 * 3600 * 1000);
const today = ist.toISOString().slice(0, 10);

const snap = await db.collection('pushSubs').get();
let sent = 0;
let skipped = 0;
let removed = 0;
const docs = snap.docs;
for (let i = 0; i < docs.length; i += 50) {
  await Promise.all(docs.slice(i, i + 50).map(async (doc) => {
    const d = doc.data();
    if (slot !== 'morning' && (d.freq !== 3 || d.lastPlayed === today)) {
      skipped++;
      return;
    }
    try {
      await webpush.sendNotification(
        { endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
        JSON.stringify({ slot }),
        { TTL: 4 * 3600, urgency: 'normal' },
      );
      sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {
        await doc.ref.delete(); // the player uninstalled or turned notifications off
        removed++;
      } else {
        console.warn('Send failed:', e.statusCode || e.message);
      }
    }
  }));
}
console.log(`${slot}: sent ${sent}, skipped ${skipped}, removed ${removed} expired.`);
