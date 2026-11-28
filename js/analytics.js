// Records how the player plays, on the phone only (and in their cloud save if signed in).
// Only *active* play time is counted: time while a game or lesson is on screen, the app is
// visible, and the player has touched or typed something in the last 30 seconds.
import { store } from './ui.js';
import { localDateKey } from './engine.js';
import { practise } from './stats-model.js';

const KEY = 'rwg:analytics';
const IDLE_MS = 30 * 1000; // a pause longer than this does not count as playing
const SESSION_GAP_MS = 10 * 60 * 1000; // a break longer than this starts a new session
const MAX_TIMES = 60; // level times kept per game

let data = null;
let lastTouch = 0;
let inPlay = false;
let levelActiveMs = 0;
let session = null;

function load() {
  if (!data) data = { v: 1, days: {}, sessions: [], levelTimes: {}, ...store.get(KEY, {}) };
  return data;
}
// Always load before saving, so an early save can never overwrite stored history with nothing.
const save = () => store.set(KEY, load());

function today() {
  const d = load();
  const k = localDateKey();
  if (!d.days[k]) d.days[k] = { ms: 0, sessions: 0, levels: {}, answers: 0, correct: 0, newWords: 0 };
  return d.days[k];
}

/** Call on every tap or key press anywhere in the app. */
export function touch() {
  const now = Date.now();
  if (inPlay && !document.hidden && lastTouch) {
    const gap = now - lastTouch;
    if (gap <= IDLE_MS) {
      today().ms += gap;
      levelActiveMs += gap;
      if (session) session.ms += gap;
    }
  }
  if (inPlay && (!session || now - session.end > SESSION_GAP_MS)) {
    if (session && session.ms > 0) finishSession();
    session = { start: now, end: now, ms: 0, levels: 0 };
    today().sessions++;
  }
  if (session) session.end = now;
  lastTouch = now;
}

function finishSession() {
  const d = load();
  d.sessions = [...d.sessions, { start: session.start, ms: session.ms, levels: session.levels }].slice(-200);
  save();
}

/** A game or lesson screen opened (true) or closed (false). */
export function setPlaying(on) {
  inPlay = on;
  if (on) levelActiveMs = 0;
  lastTouch = Date.now();
  save();
}

/** A level or puzzle was finished: store how much active time it took. */
export function levelDone(game, { ok = true } = {}) {
  const d = load();
  const t = today();
  t.levels[game] = (t.levels[game] || 0) + 1;
  t.answers++;
  if (ok) t.correct++;
  const sec = Math.round(levelActiveMs / 1000);
  if (sec >= 3 && game !== 'riddle') d.levelTimes[game] = [...(d.levelTimes[game] || []), sec].slice(-MAX_TIMES);
  levelActiveMs = 0;
  if (session) session.levels++;
  save();
}

/** A single answer in a lesson (for accuracy). */
export function answer(ok) {
  const t = today();
  t.answers++;
  if (ok) t.correct++;
}

/** Words practised in a language: update each word's memory strength. */
export function practiseWords(store_, langId, words, ok = true) {
  const key = `rwg:${langId}:memory`;
  const mem = store_.get(key, {});
  const dayNum = Date.now() / 86400000;
  let fresh = 0;
  for (const w of words) {
    if (!mem[w]) fresh++;
    mem[w] = practise(mem[w], dayNum, ok);
  }
  store_.set(key, mem);
  if (fresh) {
    today().newWords += fresh;
    save();
  }
}

export function getAnalytics() {
  const d = load();
  if (session && session.ms > 0) return { ...d, sessions: [...d.sessions, { start: session.start, ms: session.ms, levels: session.levels }] };
  return d;
}

/** After a sync from another device, read the stored copy again. */
export function reloadAnalytics() {
  data = null;
}

// Save the session when the app goes to the background.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session && session.ms > 0) {
      finishSession();
      session = null;
    }
  });
}
