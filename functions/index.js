// Email sign-in with a 6-digit code (one-time password).
//
//   sendLoginCode({ email })        → emails a code from statstech2023@gmail.com (valid 10 minutes)
//   verifyLoginCode({ email, code }) → returns a sign-in token; a new email gets a new account
//
// Safety:
// - Only the real app can call these (App Check is enforced).
// - Codes are stored only as a salted hash, expire after 10 minutes and are deleted once used.
// - 5 wrong tries cancel a code. At most one email a minute and 5 an hour per address.
// Setup and deploy: docs/EMAIL-CODE-SIGNIN.md
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { createHash, randomInt, randomBytes, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';

initializeApp();
const db = getFirestore();

const GMAIL_USER = defineSecret('GMAIL_USER'); // statstech2023@gmail.com
const GMAIL_APP_PASSWORD = defineSecret('GMAIL_APP_PASSWORD'); // a Google "app password", not the normal password

const OPTIONS = { region: 'asia-south1', enforceAppCheck: true, maxInstances: 5, secrets: [GMAIL_USER, GMAIL_APP_PASSWORD] };
const CODE_MINUTES = 10;
const MAX_TRIES = 5;
const MIN_GAP_MS = 60 * 1000;
const MAX_PER_HOUR = 5;

const sha = (s) => createHash('sha256').update(s).digest('hex');
const cleanEmail = (raw) => {
  const email = String(raw || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    throw new HttpsError('invalid-argument', 'bad-email');
  }
  return email;
};
const codeDoc = (email) => db.collection('loginCodes').doc(sha(email));

export const sendLoginCode = onCall(OPTIONS, async (req) => {
  const email = cleanEmail(req.data && req.data.email);
  const ref = codeDoc(email);
  const now = Date.now();
  const code = String(randomInt(0, 1000000)).padStart(6, '0');
  const salt = randomBytes(16).toString('hex');

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const old = snap.exists ? snap.data() : null;
    if (old && now - old.sentAt < MIN_GAP_MS) throw new HttpsError('resource-exhausted', 'wait-a-minute');
    const hourStart = old && now - old.hourStart < 3600 * 1000 ? old.hourStart : now;
    const sentThisHour = old && hourStart === old.hourStart ? old.sentThisHour : 0;
    if (sentThisHour >= MAX_PER_HOUR) throw new HttpsError('resource-exhausted', 'too-many-codes');
    tx.set(ref, {
      hash: sha(`${salt}:${code}`), salt, expires: now + CODE_MINUTES * 60 * 1000, tries: 0,
      sentAt: now, hourStart, sentThisHour: sentThisHour + 1,
    });
  });

  const mail = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: GMAIL_USER.value(), pass: GMAIL_APP_PASSWORD.value() },
  });
  await mail.sendMail({
    from: `"Word Games India" <${GMAIL_USER.value()}>`,
    to: email,
    subject: `${code} is your Word Games India code`,
    text: `Your Word Games India sign-in code is ${code}\n\nIt works for ${CODE_MINUTES} minutes. If you did not ask for it, you can ignore this email.\n\nStatsTech`,
    html: `<div style="font-family:Arial,sans-serif;font-size:16px;color:#182231">
      <p>Your Word Games India sign-in code is</p>
      <p style="font-size:32px;font-weight:bold;letter-spacing:6px;color:#1e4f91">${code}</p>
      <p>It works for ${CODE_MINUTES} minutes. If you did not ask for it, you can ignore this email.</p>
      <p style="color:#566274">StatsTech</p></div>`,
  });
  return { ok: true };
});

export const verifyLoginCode = onCall(OPTIONS, async (req) => {
  const email = cleanEmail(req.data && req.data.email);
  const code = String((req.data && req.data.code) || '').replace(/\D/g, '');
  if (code.length !== 6) throw new HttpsError('invalid-argument', 'bad-code');
  const ref = codeDoc(email);

  const ok = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError('failed-precondition', 'no-code');
    const d = snap.data();
    if (Date.now() > d.expires) { tx.delete(ref); throw new HttpsError('failed-precondition', 'code-expired'); }
    if (d.tries >= MAX_TRIES) { tx.delete(ref); throw new HttpsError('failed-precondition', 'too-many-tries'); }
    const a = Buffer.from(sha(`${d.salt}:${code}`), 'hex');
    const b = Buffer.from(d.hash, 'hex');
    const match = a.length === b.length && timingSafeEqual(a, b);
    if (match) tx.delete(ref);
    else tx.update(ref, { tries: FieldValue.increment(1) });
    return match;
  });
  if (!ok) throw new HttpsError('failed-precondition', 'wrong-code');

  // The email is now proven: find the account, or create one.
  const auth = getAuth();
  let user;
  try {
    user = await auth.getUserByEmail(email);
    if (!user.emailVerified) user = await auth.updateUser(user.uid, { emailVerified: true });
  } catch (e) {
    if (e.code !== 'auth/user-not-found') throw e;
    user = await auth.createUser({ email, emailVerified: true });
  }
  return { token: await auth.createCustomToken(user.uid) };
});
