// App shell: home screen, language choice, settings and switching between games.
import { createScript, buildWordList, localDateKey } from './engine.js';
import {
  normalizeStreaks, reconcile, recordPlay, overallStreak, gameStreak, recentDays, STREAK_BADGES,
} from './streaks.js';
import { drawCard, canvasToBlob } from './card.js';
import { initCloud } from './cloud-ui.js';
import { romanize, speak, addToWordBook, wordBookKey } from './learn.js';
import { shouldAskFeedback, openFeedback } from './feedback.js';
import APP from './app-config.js';
import { setReminders, saveStateForWorker, markPlayedToday, supported as remindersSupported } from './notify.js';
import { $, store, toast, statCells, showStats, showHelp, bindResultDialog, wordRow } from './ui.js';
import en from './lang/en.js';
import kn from './lang/kn.js';
import ta from './lang/ta.js';
import ur from './lang/ur.js';
import hi from './lang/hi.js';
import guess from './games/guess.js';
import search from './games/search.js';
import connect from './games/connect.js';
import riddle from './games/riddle.js';
import course from './games/course.js';
import insights from './games/insights.js';
import { touch, setPlaying, levelDone, practiseWords, reloadAnalytics, getAnalytics } from './analytics.js';
import { memorySummary } from './stats-model.js';
import { courseDays } from './course-data.js';
import { setSounds } from './sfx.js';
import { submitResearchToCloud } from './cloud-ui.js';

const LANGS = { ta, en, hi, kn, ur }; // Tamil first
const GAMES = { riddle, guess, search, connect };
// Screens that are opened like games but are not level-based games.
const VIEWS = { ...GAMES, course, insights };

const settings = store.get('rwg:settings', {});
settings.seen = settings.seen || {};
let lang = null; // { cfg, script, entries }
let streaks = normalizeStreaks(store.get('rwg:streaks', null));
const saveStreaks = () => store.set('rwg:streaks', streaks);
let active = null; // current game module

const saveSettings = () => store.set('rwg:settings', settings);
const BRAND_HTML = document.getElementById('title').innerHTML;
let feedbackDue = false;
let remindDue = false;

// ---------- learning ----------
function learnHelpers() {
  const { cfg, script, byWord } = lang;
  const info = (word) => {
    const e = byWord.get(word);
    return { word, gloss: e ? e.gloss : '', roman: romanize(word, cfg, script), lang: cfg.id, font: cfg.font, dir: cfg.dir };
  };
  return {
    info,
    label: (word) => {
      const i = info(word);
      return [i.word, i.roman, i.gloss].filter(Boolean).join(' · ');
    },
    add: (words, ok = true) => {
      addToWordBook(store, cfg.id, words);
      practiseWords(store, cfg.id, words, ok);
    },
  };
}

function sayWord(text, langId) {
  const cfg = LANGS[langId];
  if (!cfg) return;
  if (!speak(text, cfg)) {
    toast(`To hear ${cfg.name} words, add a ${cfg.name} voice in your phone's text-to-speech settings (Settings → Accessibility → Text-to-speech).`, 4500);
  }
}

function openWordBook() {
  if (!lang) return;
  const { cfg } = lang;
  const words = store.get(wordBookKey(cfg.id), []);
  const help = learnHelpers();
  const rows = words.map((w) => help.info(w));
  $('words-sub').textContent = words.length
    ? `${words.length} ${cfg.name} word${words.length === 1 ? '' : 's'} you have met. Tap 🔊 to hear one.`
    : `Words you find in ${cfg.name} will appear here with their meaning and pronunciation.`;
  const filter = $('words-filter');
  filter.value = '';
  filter.hidden = !words.length;
  const render = () => {
    const q = filter.value.trim().toLowerCase();
    const shown = q ? rows.filter((r) => r.word.toLowerCase().includes(q) || r.gloss.toLowerCase().includes(q) || r.roman.includes(q)) : rows;
    $('words-list').innerHTML = shown.slice(0, 400).map(wordRow).join('') || (q ? '<p class="muted center">No match.</p>' : '');
  };
  filter.oninput = render;
  render();
  $('dlg-words').showModal();
}

function init() {
  const urlLang = new URLSearchParams(location.search).get('lang');
  if (urlLang && LANGS[urlLang]) settings.lang = urlLang;
  applyTheme();
  checkStreaksOnOpen();
  buildLangChips();
  bind();
  bindResultDialog();
  if (settings.lang && LANGS[settings.lang]) {
    loadLanguage(settings.lang);
    route();
  } else {
    route();
    $('dlg-lang').showModal();
  }
  setSounds(settings.sounds !== false);
  initCloud({ onRemoteChange: refreshFromStorage });
  setTimeout(() => shareResearch().catch(() => {}), 6000);
  window.addEventListener('hashchange', route);
  window.addEventListener('resize', () => active && active.onResize && active.onResize());
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

/** Progress arrived from the cloud (sign-in on a new phone, or another device played). */
function refreshFromStorage() {
  const fresh = store.get('rwg:settings', {});
  for (const k of Object.keys(settings)) delete settings[k];
  Object.assign(settings, fresh);
  settings.seen = settings.seen || {};
  streaks = normalizeStreaks(store.get('rwg:streaks', null));
  reloadAnalytics();
  applyTheme();
  if (settings.lang && LANGS[settings.lang]) {
    loadLanguage(settings.lang);
    if ($('dlg-lang').open) $('dlg-lang').close();
  }
  // Reload the open game from storage, so old in-memory progress cannot overwrite the synced copy.
  if (active && lang) mountGame(active.id);
  else renderHome();
  toast('☁️ Progress synced');
}

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

/** 'light', 'dark' or 'system' (follow the phone). Older saves used a true/false "dark" flag. */
function themeChoice() {
  if (settings.theme) return settings.theme;
  if (settings.dark === true) return 'dark';
  if (settings.dark === false) return 'light';
  return 'system';
}

function applyTheme() {
  const choice = themeChoice();
  const dark = choice === 'dark' || (choice === 'system' && darkQuery.matches);
  document.querySelectorAll('#set-theme button').forEach((b) => {
    b.classList.toggle('active', b.dataset.theme === choice);
    b.setAttribute('aria-checked', String(b.dataset.theme === choice));
  });
  document.body.classList.toggle('dark', dark);
  document.body.classList.toggle('contrast', !!settings.contrast);
  document.querySelector('meta[name="theme-color"]').content = dark ? '#0e1521' : '#f3f6fa';
  $('set-contrast').checked = !!settings.contrast;
}

function buildLangChips() {
  const big = $('lang-buttons');
  big.innerHTML = '';
  for (const cfg of Object.values(LANGS)) {
    const b = document.createElement('button');
    b.dataset.lang = cfg.id;
    b.textContent = cfg.name;
    b.addEventListener('click', () => setLanguage(cfg.id));
    big.appendChild(b);
  }
  for (const id of ['home-lang', 'settings-lang']) {
    const box = $(id);
    box.innerHTML = '';
    for (const cfg of Object.values(LANGS)) {
      const b = document.createElement('button');
      b.className = 'chip-btn';
      b.dataset.lang = cfg.id;
      b.textContent = cfg.name;
      b.addEventListener('click', () => setLanguage(cfg.id));
      box.appendChild(b);
    }
  }
}

function setLanguage(id) {
  const first = !settings.lang;
  settings.lang = id;
  saveSettings();
  const url = new URL(location.href);
  url.searchParams.set('lang', id);
  history.replaceState(null, '', url);
  $('dlg-lang').close();
  $('dlg-settings').close();
  loadLanguage(id);
  if (active) mountGame(active.id);
  else renderHome();
  if (!first) toast(`Words are now in ${LANGS[id].name}`);
  askAboutScript(id);
}

function loadLanguage(id) {
  const cfg = LANGS[id];
  const script = createScript(cfg.script);
  const entries = buildWordList(cfg, script);
  lang = { cfg, script, entries, byWord: new Map(entries.map((e) => [e.word, e])) };
  document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === id));
}

function route() {
  const id = location.hash.slice(1);
  if (VIEWS[id] && lang) mountGame(id);
  else showHome();
}

function showView(name) {
  document.querySelectorAll('.view').forEach((v) => { v.hidden = v.id !== `view-${name}`; });
}

function showHome() {
  if (active) active.unmount();
  active = null;
  setPlaying(false);
  showView('home');
  $('title').innerHTML = BRAND_HTML;
  $('btn-back').hidden = true;
  $('btn-daily').hidden = true;
  renderHome();
}

function renderHome() {
  renderStreakBanner();
  if (lang) saveStateForWorker({ langName: lang.cfg.name, streak: overallStreak(streaks, localDateKey()) });
  setTimeout(runPendingPrompts, 400);
  for (const g of Object.values(GAMES)) {
    $(`card-level-${g.id}`).textContent = lang ? `${lang.cfg.name} · ${g.cardLabel ? 'Riddle ' : 'Level '}${g.levelOf(lang.cfg.id)}` : '';
  }
  renderLearningCards();
  const count = lang ? store.get(wordBookKey(lang.cfg.id), []).length : 0;
  $('wordbook-count').textContent = count
    ? `${count} ${lang.cfg.name} word${count === 1 ? '' : 's'} with meaning and pronunciation`
    : 'Words you meet, with meaning and pronunciation';
}

function mountGame(id) {
  if (active) active.unmount();
  active = VIEWS[id];
  showView(id);
  $('title').textContent = active.name;
  $('btn-back').hidden = false;
  setPlaying(!active.notPlay);
  active.mount({
    ...lang,
    settings,
    recordPlay: (game, meta) => playedToday(game, meta),
    learn: learnHelpers(),
    streak: () => overallStreak(streaks, localDateKey()),
  });
  if (!settings.seen[id]) {
    settings.seen[id] = true;
    saveSettings();
    active.help();
  }
}

function openGame(id) {
  if (!lang) {
    $('dlg-lang').showModal();
    return;
  }
  location.hash = id;
}

function bind() {
  document.querySelectorAll('.card').forEach((c) => c.addEventListener('click', () => openGame(c.dataset.game)));
  $('btn-back').addEventListener('click', () => {
    if (history.length > 1 && location.hash) history.back();
    else location.hash = '';
  });
  $('btn-help').addEventListener('click', () => (active ? active.help() : homeHelp()));
  $('btn-stats').addEventListener('click', () => (active ? active.stats() : homeStats()));
  $('btn-settings').addEventListener('click', () => {
    renderReminderSetting();
    $('set-sounds').checked = settings.sounds !== false;
    $('set-research').checked = !!settings.research;
    $('dlg-settings').showModal();
  });
  $('btn-daily').addEventListener('click', () => active && active.toggleDaily && active.toggleDaily());
  document.addEventListener('keydown', (e) => {
    if (!active || !active.onKeyDown || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    active.onKeyDown(e);
  });
  document.querySelectorAll('dialog').forEach((d) => {
    d.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]') || (e.target === d && d.id !== 'dlg-lang')) d.close();
    });
    if (d.id === 'dlg-lang') d.addEventListener('cancel', (e) => { if (!lang) e.preventDefault(); });
  });
  $('home-streak').addEventListener('click', openStreak);
  // Count active play time: every tap or key press in the app.
  document.addEventListener('pointerdown', touch, { passive: true });
  document.addEventListener('keydown', touch, { passive: true });
  $('script-learn').addEventListener('click', () => {
    $('dlg-script').close();
    location.hash = 'course';
  });
  $('script-know').addEventListener('click', () => {
    settings.scriptKnown = { ...(settings.scriptKnown || {}), [lang.cfg.id]: true };
    saveSettings();
    $('dlg-script').close();
    renderHome();
  });
  $('set-sounds').addEventListener('change', (e) => {
    settings.sounds = e.target.checked;
    setSounds(settings.sounds);
    saveSettings();
  });
  $('set-research').addEventListener('change', (e) => {
    settings.research = e.target.checked;
    saveSettings();
    if (settings.research) toast('Thank you! Only anonymous daily totals are shared.');
  });
  $('btn-wordbook').addEventListener('click', openWordBook);
  // Any element with data-say speaks its word (result screens, word lists, found words).
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-say]');
    if (b) sayWord(b.dataset.say, b.dataset.lang);
  });
  // Ask for feedback or reminders once a result screen is closed, never in the middle of a puzzle.
  $('dlg-result').addEventListener('close', () => setTimeout(runPendingPrompts, 350));
  $('set-reminders').addEventListener('click', (e) => {
    const b = e.target.closest('[data-freq]');
    if (b) chooseReminders(Number(b.dataset.freq));
  });
  $('remind-1').addEventListener('click', () => { $('dlg-remind').close(); chooseReminders(1); });
  $('remind-3').addEventListener('click', () => { $('dlg-remind').close(); chooseReminders(3); });
  $('remind-no').addEventListener('click', () => $('dlg-remind').close());
  $('btn-result-streak').addEventListener('click', openStreak);
  let nameTimer = null;
  $('st-name').addEventListener('input', (e) => {
    settings.name = e.target.value.slice(0, 24);
    saveSettings();
    clearTimeout(nameTimer);
    nameTimer = setTimeout(renderCard, 200);
  });
  $('st-share').addEventListener('click', shareCard);
  $('st-download').addEventListener('click', downloadCard);
  $('set-theme').addEventListener('click', (e) => {
    const b = e.target.closest('[data-theme]');
    if (!b) return;
    settings.theme = b.dataset.theme;
    delete settings.dark;
    saveSettings();
    applyTheme();
  });
  // "Same as device" follows the phone when it switches between light and dark.
  darkQuery.addEventListener('change', () => themeChoice() === 'system' && applyTheme());
  $('set-contrast').addEventListener('change', (e) => {
    settings.contrast = e.target.checked;
    saveSettings();
    applyTheme();
  });
  $('btn-reset').addEventListener('click', () => {
    if (!lang || !confirm(`Reset all ${lang.cfg.name} progress, stats and badges in every game?`)) return;
    for (const g of Object.keys(GAMES)) {
      for (const k of ['progress', 'level', 'daily']) store.remove(`rwg:${lang.cfg.id}:${g}:${k}`);
    }
    $('dlg-settings').close();
    if (active) mountGame(active.id);
    else renderHome();
    toast('Progress reset');
  });
}

// ---------- streaks ----------
function checkStreaksOnOpen() {
  const events = reconcile(streaks, localDateKey());
  saveStreaks();
  for (const e of events) {
    if (e.type === 'frozen') setTimeout(() => toast(`🧊 A streak freeze saved your ${e.saved}-day streak`, 3500), 600);
    if (e.type === 'lost') setTimeout(() => toast(`Your ${e.length}-day streak ended. Play today to start a new one!`, 3500), 600);
  }
}

/** Called by a game when a puzzle is finished. Returns lines for the result screen. */
function playedToday(game, meta = {}) {
  levelDone(game, meta);
  settings.finished = (settings.finished || 0) + 1;
  saveSettings();
  if (shouldAskFeedback(settings)) feedbackDue = true;
  if (settings.finished >= APP.remindersAfter && !settings.remindAsked && remindersSupported()
      && Notification.permission === 'default') remindDue = true;
  const events = recordPlay(streaks, game, localDateKey());
  markPlayedToday(localDateKey(), settings.reminders || 0);
  saveStreaks();
  const notes = [];
  for (const e of events) {
    if (e.type === 'day') notes.push(e.current === 1 ? '🔥 Streak started: day 1' : `🔥 ${e.current}-day streak!`);
    if (e.type === 'freeze') notes.push('🧊 You earned a streak freeze');
    if (e.type === 'badge') notes.push(`🏆 ${e.days}-day streak badge!`);
    if (e.type === 'frozen') notes.push(`🧊 A freeze saved your streak`);
  }
  return notes;
}

function renderStreakBanner() {
  const today = localDateKey();
  const n = overallStreak(streaks, today);
  const playedToday = streaks.overall.last !== null && recentDays(streaks, today, 1)[0].state === 'played';
  $('home-streak-num').textContent = n;
  $('home-streak-sub').textContent = playedToday
    ? 'Done for today. Come back tomorrow!'
    : n ? 'Finish any puzzle today to keep it going' : 'Finish any puzzle today to start one';
  $('home-streak').classList.toggle('done', playedToday);
  $('home-freezes').textContent = `🧊 ${streaks.freezes}`;
}

function openStreak() {
  const today = localDateKey();
  const n = overallStreak(streaks, today);
  $('st-current').textContent = n;
  $('st-row').innerHTML = statCells([
    [streaks.overall.best, 'Best streak'],
    [`${'🧊'.repeat(streaks.freezes) || 0}`, 'Freezes'],
    [streaks.badges.length, 'Badges'],
  ]);
  const names = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  $('st-week').innerHTML = recentDays(streaks, today, 7).map((d) => {
    const wd = names[new Date(d.day * 86400000).getUTCDay()];
    const icon = d.state === 'played' ? '🔥' : d.state === 'frozen' ? '🧊' : '·';
    return `<div class="wday${d.today ? ' today' : ''}${d.state ? ` ${d.state}` : ''}"><span>${wd}</span><b>${icon}</b></div>`;
  }).join('');
  $('st-games').innerHTML = Object.values(GAMES).map((g) => {
    const cur = gameStreak(streaks, g.id, today);
    const best = (streaks.games[g.id] && streaks.games[g.id].best) || 0;
    return `<div class="game-streak"><span>${g.name}</span><b>🔥 ${cur}</b><small>best ${best}</small></div>`;
  }).join('') + `<div class="badges">${STREAK_BADGES.map((b) => `<span class="badge${streaks.badges.includes(b) ? ' got' : ''}">🏆 ${b}</span>`).join('')}</div>`;
  $('st-name').value = settings.name || '';
  renderCard();
  $('dlg-streak').showModal();
}

const cardCanvas = document.createElement('canvas');

function cardData() {
  const today = localDateKey();
  const site = (location.host + location.pathname).replace(/index\.html$/, '').replace(/\/$/, '');
  return {
    name: settings.name || '',
    current: overallStreak(streaks, today),
    best: streaks.overall.best,
    freezes: streaks.freezes,
    games: Object.values(GAMES).map((g) => ({
      name: g.name,
      streak: gameStreak(streaks, g.id, today),
      sub: g.cardLabel ? 'Daily' : `Level ${lang ? g.levelOf(lang.cfg.id) : 1}`,
    })),
    badges: streaks.badges,
    language: lang ? lang.cfg.name : '',
    date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    site,
  };
}

function renderCard() {
  drawCard(cardCanvas, cardData());
  $('st-card').src = cardCanvas.toDataURL('image/png');
}

function cardFileName() {
  return `word-games-india-streak-${overallStreak(streaks, localDateKey())}-days.png`;
}

async function downloadCard() {
  renderCard();
  const blob = await canvasToBlob(cardCanvas);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = cardFileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast('Image saved to your downloads');
}

async function shareCard() {
  renderCard();
  const blob = await canvasToBlob(cardCanvas);
  const file = new File([blob], cardFileName(), { type: 'image/png' });
  const n = overallStreak(streaks, localDateKey());
  const text = `🔥 I'm on a ${n}-day streak in ${APP.name}! Can you beat it? ${location.origin}${location.pathname}`;
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  await downloadCard();
  toast('Image saved. Attach it in WhatsApp or any chat.', 3000);
}

// ---------- prompts and reminders ----------
function runPendingPrompts() {
  if (document.querySelector('dialog[open]')) return;
  if (feedbackDue) {
    feedbackDue = false;
    openFeedback(settings, saveSettings, { language: lang ? lang.cfg.name : '' });
  } else if (remindDue) {
    remindDue = false;
    settings.remindAsked = true;
    saveSettings();
    $('dlg-remind').showModal();
  }
}

async function chooseReminders(freq) {
  const result = await setReminders(freq, { lang: lang ? lang.cfg.id : 'en', lastPlayed: streakLastPlayed() });
  if (result === 'denied') {
    settings.reminders = 0;
    toast('Notifications are blocked. To allow them, open your phone Settings → Apps → Word Games India → Notifications.', 5000);
  } else if (result === 'unsupported') {
    settings.reminders = 0;
    toast('This browser cannot show reminders. Install the app from Google Play to get them.', 4000);
  } else {
    settings.reminders = result === 'on' ? freq : 0;
    if (result === 'on') toast(freq === 1 ? '🔔 We\'ll remind you once a day' : '🔔 We\'ll remind you up to 3 times a day');
  }
  saveSettings();
  renderReminderSetting();
}

function streakLastPlayed() {
  return recentDays(streaks, localDateKey(), 1)[0].state === 'played' ? localDateKey() : '';
}

function renderReminderSetting() {
  const freq = settings.reminders || 0;
  const ok = remindersSupported();
  $('set-reminders').querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.freq) === freq);
    b.setAttribute('aria-checked', String(Number(b.dataset.freq) === freq));
    b.disabled = !ok;
  });
  $('reminder-note').textContent = !ok ? 'Reminders need the installed app.'
    : freq === 3 ? 'Morning riddle, an afternoon break and an evening streak reminder. Skipped once you have played.'
      : freq === 1 ? 'One reminder each morning when the new riddle is ready.' : '';
}

// ---------- learning: script course, progress cards, research ----------
function askAboutScript(id) {
  const days = courseDays(id);
  const known = (settings.scriptKnown || {})[id];
  const started = store.get(`rwg:${id}:course`, null);
  if (!days || known || started) return;
  const cfg = LANGS[id];
  $('script-art').textContent = { hi: 'अ', kn: 'ಅ', ta: 'அ', ur: 'ا' }[id] || 'A';
  $('script-art').style.fontFamily = cfg.font;
  $('script-q').textContent = `Can you read ${cfg.name} script?`;
  $('script-text').textContent = `If not, no problem! Our Script Course teaches you the letters in about ${days} short lessons, about 5–10 minutes a day, with fun games instead of drills.`;
  setTimeout(() => { if (!document.querySelector('dialog[open]')) $('dlg-script').showModal(); }, 300);
}

function renderLearningCards() {
  const card = $('card-course');
  if (!lang) {
    card.hidden = true;
    $('card-level-insights').textContent = '';
    return;
  }
  const id = lang.cfg.id;
  const days = courseDays(id);
  card.hidden = !days;
  if (days) {
    const p = course.progressOf(id);
    $('course-card-name').textContent = p.done ? `${lang.cfg.name} Script Course ✓` : `Learn to read ${lang.cfg.name}`;
    $('course-card-desc').textContent = p.done ? 'Course complete. Replay any lesson to keep the letters fresh.'
      : p.lesson ? 'Keep going: one short lesson a day.' : `Never read ${lang.cfg.name} before? Start here: ${days} short, fun lessons.`;
    $('card-level-course').textContent = p.done ? 'All lessons complete' : `Lesson ${p.lesson + 1} of ${days}`;
    $('course-meter').style.width = `${(p.lesson / days) * 100}%`;
    // Put the course first while it is in progress or new to the player.
    card.classList.toggle('featured', !p.done && !(settings.scriptKnown || {})[id]);
  }
  const mem = memorySummary(store.get(`rwg:${id}:memory`, {}), Date.now() / 86400000);
  $('card-level-insights').textContent = mem.met ? `About ${Math.round(mem.expected)} ${lang.cfg.name} words remembered` : 'Play a little to see your progress';
}

/** If the player opted in, share anonymous daily totals for finished days (never today). */
async function shareResearch() {
  if (!settings.research) return;
  const a = getAnalytics();
  const today = localDateKey();
  const sent = new Set(settings.researchSent || []);
  if (!settings.installId) {
    settings.installId = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  const todo = Object.entries(a.days).filter(([k, d]) => k < today && !sent.has(k) && d.ms > 0).slice(-7);
  for (const [day, d] of todo) {
    const ok = await submitResearchToCloud({
      install: settings.installId, day, lang: lang ? lang.cfg.id : '', minutes: Math.round(d.ms / 60000),
      levels: Object.values(d.levels || {}).reduce((s, n) => s + n, 0), answers: d.answers || 0,
      correct: d.correct || 0, newWords: d.newWords || 0,
    }).catch(() => false);
    if (!ok) break;
    sent.add(day);
  }
  settings.researchSent = [...sent].slice(-60);
  saveSettings();
}

function homeHelp() {
  showHelp('Word Games', `
    <p>Four word games, with the puzzle words in the language you choose: Hindi, Kannada, Tamil, Urdu or English.</p>
    <ul class="help-list">
      <li><b>Daily Riddle</b>: one new riddle every day, one try.</li>
      <li><b>Guess the Word</b>: find a hidden word in a few tries using colour clues.</li>
      <li><b>Word Search</b>: drag across a grid to find the listed words.</li>
      <li><b>Word Connect</b>: slide across a letter wheel to fill a crossword.</li>
    </ul>
    <p><b>Learning a language?</b> Every word you find shows its meaning and an easy pronunciation guide. Tap 🔊 to hear it, and open <b>My Word Book</b> on the home screen to practise all the words you have met.</p>
    <p>Every game has unlimited levels, and your progress is saved on this device.</p>
    <p class="muted">${APP.name} is made by ${APP.company}.</p>`);
}

function homeStats() {
  if (!lang) return;
  showStats(`<p class="muted center">${lang.cfg.name}</p>${statCells(
    Object.values(GAMES).filter((g) => !g.cardLabel).map((g) => [g.levelOf(lang.cfg.id), g.name]),
  )}<p class="muted center">Level reached in each game</p>`);
}

init();
