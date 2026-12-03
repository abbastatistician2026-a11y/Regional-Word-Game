// Downloads the app's anonymous research rows and the feedback from Firestore into CSV files
// (open them in Excel, Google Sheets, R or Python).
//
// One-time setup on your computer (see docs/DATA.md):
//   1. Firebase console → Project settings → Service accounts → Generate new private key.
//      Save the JSON file OUTSIDE this project folder and never share or upload it.
//   2. In this project folder: npm install --no-save firebase-admin@13
//
// Every time:
//   GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json node tools/export-data.mjs
//   GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json node tools/export-data.mjs --since 2026-12-01
//
// Output: exports/research-<date>.csv and exports/feedback-<date>.csv (the exports folder is
// never committed). Players' own cloud saves (the "players" collection) are personal data and are
// deliberately not exported.
import fs from 'node:fs';
import path from 'node:path';
import admin from 'firebase-admin';

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.log('Set GOOGLE_APPLICATION_CREDENTIALS to the path of your service account key. See docs/DATA.md.');
  process.exit(1);
}
const sinceArg = process.argv.indexOf('--since');
const since = sinceArg > 0 ? process.argv[sinceArg + 1] : null;
if (since && !/^\d{4}-\d{2}-\d{2}$/.test(since)) {
  console.log('Use --since YYYY-MM-DD');
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.applicationDefault() });
const db = admin.firestore();

const cell = (v) => {
  if (v === undefined || v === null) return '';
  if (v && typeof v.toDate === 'function') v = v.toDate().toISOString();
  if (Array.isArray(v)) v = v.join('; ');
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (rows, cols) => [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n');

const outDir = path.resolve('exports');
fs.mkdirSync(outDir, { recursive: true });
const stamp = new Date().toISOString().slice(0, 10);

// Anonymous daily totals (only from players who tapped "Allow").
let q = db.collection('research');
if (since) q = q.where('day', '>=', since);
const research = (await q.get()).docs.map((d) => d.data());
research.sort((a, b) => String(a.day).localeCompare(String(b.day)));
const rCols = ['day', 'lang', 'native', 'minutes', 'levels', 'answers', 'correct', 'newWords', 'age', 'gender', 'country', 'install'];
fs.writeFileSync(path.join(outDir, `research-${stamp}.csv`), toCsv(research, rCols));

// Ratings and comments.
const feedback = (await db.collection('feedback').get()).docs.map((d) => ({ ...d.data(), date: d.data().createdAt }))
  .filter((f) => !since || (f.date && f.date.toDate().toISOString().slice(0, 10) >= since));
const fCols = ['date', 'rating', 'tags', 'comment', 'language', 'finished', 'app'];
fs.writeFileSync(path.join(outDir, `feedback-${stamp}.csv`), toCsv(feedback, fCols));

console.log(`Saved ${research.length} research rows and ${feedback.length} feedback entries to ${outDir}`);
