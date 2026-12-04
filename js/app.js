// App shell: home screen, language choice, settings and switching between games.
import { createScript, buildWordList, localDateKey } from './engine.js';
import {
  normalizeStreaks, reconcile, recordPlay, overallStreak, recentDays, bestGameStreak,
} from './streaks.js';
import { drawCard, canvasToBlob } from './card.js';
import { initCloud } from './cloud-ui.js';
import { romanize, speak, addToWordBook, wordBookKey, setVoiceStyle, preloadClips } from './learn.js';
import { shouldAskFeedback, openFeedback } from './feedback.js';
import APP from './app-config.js';
import { setReminders, saveStateForWorker, markPlayedToday, supported as remindersSupported } from './notify.js';
import {
  $, store, toast, statCells, showStats, showHelp, bindResultDialog, wordRow, quickHelp, coach, esc, haptic, getDifficulty, DIFFS, setDifficulty, repaintDifficulty, hideNextBar,
} from './ui.js';
import { play as sfx } from './sfx.js';
import en from './lang/en.js';
import kn from './lang/kn.js';
import ta from './lang/ta.js';
import ur from './lang/ur.js';
import hi from './lang/hi.js';
import guess from './games/guess.js';
import search from './games/search.js';
import connect from './games/connect.js';
import riddle from './games/riddle.js';
import memory from './games/memory.js';
import lantern from './games/lantern.js';
import { pictureFor } from './emoji.js';
import { withNativeMeanings } from './meaning.js';
import course from './games/course.js';
import insights from './games/insights.js';
import { touch, setPlaying, levelDone, practiseWords, reloadAnalytics, getAnalytics } from './analytics.js';
import { memorySummary } from './stats-model.js';
import { courseDays } from './course-data.js';
import { ACHIEVEMENTS, evaluate as evaluateAchievements, titleFor, localName } from './achievements.js';
import { setSounds } from './sfx.js';
import { submitResearchToCloud } from './cloud-ui.js';

const LANGS = { ta, en, hi, kn, ur }; // Tamil first
const GAMES = { riddle, memory, guess, search, connect, lantern };
// Screens that are opened like games but are not level-based games.
const VIEWS = { ...GAMES, course, insights };

const settings = store.get('rwg:settings', {});
settings.seen = settings.seen || {};
let lang = null; // { cfg, script, entries }
let streaks = normalizeStreaks(store.get('rwg:streaks', null));
const saveStreaks = () => store.set('rwg:streaks', streaks);
let active = null; // current game module

// Difficulty is changed from inside games (straight in storage), so keep that value when saving.
const saveSettings = () => {
  // Some values are changed from inside games, straight in storage: keep the newest of those.
  const disk = store.get('rwg:settings', {});
  settings.difficulty = getDifficulty();
  if (disk.tips) settings.tips = { ...(settings.tips || {}), ...disk.tips };
  store.set('rwg:settings', settings);
};
const DIFF_NAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

// ---------- opening card (splash) ----------
const SPLASH_MS = 2000;
const splashDone = new Promise((resolve) => {
  const wait = Math.max(0, SPLASH_MS - performance.now());
  setTimeout(() => {
    const el = document.getElementById('splash');
    if (el) {
      el.classList.add('out');
      setTimeout(() => el.remove(), 450);
    }
    resolve();
  }, wait);
});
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

// Safety net: an unexpected error shows a calm message instead of a frozen screen.
let lastErrorToast = 0;
window.addEventListener('error', (e) => {
  if (!(e.error instanceof Error)) return; // a file or image that did not load: ignore
  console.error(e.error);
  if (Date.now() - lastErrorToast > 30000) {
    lastErrorToast = Date.now();
    toast('Something went wrong. Your progress is safe. If it happens again, go back and reopen the game.', 4000);
  }
});
window.addEventListener('unhandledrejection', (e) => console.warn('Unhandled:', e.reason));

function init() {
  const urlLang = new URLSearchParams(location.search).get('lang');
  if (urlLang && LANGS[urlLang]) settings.lang = urlLang;
  applyTheme();
  checkStreaksOnOpen();
  buildLangChips();
  bind();
  bindResultDialog();
  if (settings.lang && LANGS[settings.lang]) loadLanguage(settings.lang);
  fillCountries();
  // Screens and questions appear once the opening card has gone.
  splashDone.then(async () => {
    route();
    if (!settings.consentAsked) await askConsent();
    else if (settings.termsAccepted !== TERMS_VERSION) await askTerms();
    if (!lang) $('dlg-lang').showModal();
  });
  setSounds(settings.sounds !== false);
  setVoiceStyle('natural'); // one well-tuned voice for everyone
  // Achievements already earned before this version are recorded quietly (no burst of messages).
  if (!settings.achieved) { settings.achieved = achievementState().list.filter((x) => x.earned).map((x) => x.id); saveSettings(); }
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

function buildNativeChips() {
  for (const id of ['native-buttons', 'native-chips']) {
    const box = $(id);
    box.innerHTML = '';
    for (const cfg of Object.values(LANGS)) {
      const b = document.createElement('button');
      b.className = 'chip-btn';
      b.dataset.native = cfg.id;
      b.textContent = cfg.nativeName ? `${cfg.nativeName}` : cfg.name;
      b.title = cfg.name;
      b.classList.toggle('active', (settings.native || 'en') === cfg.id);
      b.addEventListener('click', () => setNative(cfg.id));
      box.appendChild(b);
    }
  }
}

function setNative(id) {
  settings.native = id;
  saveSettings();
  document.querySelectorAll('[data-native]').forEach((b) => b.classList.toggle('active', b.dataset.native === id));
  if (!lang) return;
  loadLanguage(lang.cfg.id);
  if (active) mountGame(active.id);
  else renderHome();
  toast(`Meanings now in ${LANGS[id].name}`);
}

function buildLangChips() {
  buildNativeChips();
  const big = $('lang-buttons');
  big.innerHTML = '';
  for (const cfg of Object.values(LANGS)) {
    const b = document.createElement('button');
    b.dataset.lang = cfg.id;
    b.textContent = cfg.name;
    b.addEventListener('click', () => setLanguage(cfg.id));
    big.appendChild(b);
  }
  for (const id of ['home-lang']) {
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
  maybeTour();
}

function loadLanguage(id) {
  const cfg = LANGS[id];
  const script = createScript(cfg.script);
  // Meanings are shown in the player's first language ("I speak"), linked through English.
  const native = LANGS[settings.native] || en;
  const nativeList = native.id === cfg.id ? [] : buildWordList(native, createScript(native.script));
  const entries = withNativeMeanings(buildWordList(cfg, script), cfg, native, nativeList);
  lang = { cfg, script, entries, byWord: new Map(entries.map((e) => [e.word, e])) };
  preloadClips(cfg.id);
  document.querySelectorAll('[data-native]').forEach((b) => b.classList.toggle('active', b.dataset.native === native.id));
  document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === id));
}

function route() {
  const id = location.hash.slice(1);
  // English has no Script Course (its card is hidden); a direct link goes home instead.
  if (id === 'course' && lang && !courseDays(lang.cfg.id)) { showHome(); return; }
  if (VIEWS[id] && lang) mountGame(id);
  else showHome();
}

function showView(name) {
  document.querySelectorAll('.view').forEach((v) => { v.hidden = v.id !== `view-${name}`; });
}

function showHome() {
  try { if (active) active.unmount(); } catch (e) { console.error(e); }
  active = null;
  setPlaying(false);
  showView('home');
  $('title').innerHTML = BRAND_HTML;
  setHeader(true);
  renderHome();
  maybeTour();
}

function renderHome() {
  renderStreakBanner();
  if (lang) saveStateForWorker({ langName: lang.cfg.name, streak: overallStreak(streaks, localDateKey()) });
  setTimeout(runPendingPrompts, 400);
  for (const g of Object.values(GAMES)) {
    $(`card-level-${g.id}`).textContent = !lang ? '' : g.cardLabel ? `Riddle ${g.levelOf(lang.cfg.id)}` : `${DIFF_NAME[getDifficulty()]} · Level ${g.levelOf(lang.cfg.id)}`;
  }
  renderLearningCards();
  renderChrome();
  const count = lang ? store.get(wordBookKey(lang.cfg.id), []).length : 0;
  $('wordbook-count').textContent = count ? `${count} words` : '';
}

function mountGame(id) {
  try { if (active) active.unmount(); } catch (e) { console.error(e); }
  active = VIEWS[id];
  showView(id);
  $('title').textContent = active.name;
  setHeader(false);
  closeDrawer();
  setPlaying(!active.notPlay);
  try {
    active.mount({
      ...lang,
      settings,
      recordPlay: (game, meta) => playedToday(game, meta),
      learn: learnHelpers(),
      streak: () => overallStreak(streaks, localDateKey()),
      level: pendingLevel,
    });
  } catch (e) {
    // Never leave a broken screen: go back home and say so calmly.
    console.error(e);
    pendingLevel = null;
    active = null;
    history.replaceState(null, '', location.pathname + location.search);
    showHome();
    toast('Sorry, that did not open. Please try again. Your progress is safe.', 3500);
    return;
  }
  pendingLevel = null;
  hideNextBar();
  repaintDifficulty();
  // Games with a guided tutorial show tips instead; the others show a tiny help card once.
  if (!settings.seen[id] && ['riddle', 'course'].includes(id)) {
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
  if (VIEWS[id] && VIEWS[id].levelName) openLevels(id);
  else location.hash = id;
}

// ---------- level window ----------
let pendingLevel = null;
let levelsFor = null;
let levelsFrom = 1;

let levelsDiff = null;
function openLevels(id) {
  levelsFor = id;
  levelsDiff = getDifficulty();
  levelsFrom = 0;
  renderLevels();
  $('dlg-levels').showModal();
  const cur = $('lv-list').querySelector('.lv-row.current');
  if (cur) cur.scrollIntoView({ block: 'center' });
}

function renderLevels() {
  const g = VIEWS[levelsFor];
  const diff = getDifficulty();
  const current = g.levelOf(lang.cfg.id, diff);
  $('lv-title').textContent = g.name;
  document.querySelectorAll('#lv-diff [data-diff]').forEach((b) => {
    b.classList.toggle('active', b.dataset.diff === diff);
    b.setAttribute('aria-checked', String(b.dataset.diff === diff));
  });
  $('lv-continue').textContent = `▶ Continue · Level ${current}`;
  $('lv-continue').dataset.n = current;
  // Show the last 40 finished levels (more on request), the current one and the next 5.
  if (!levelsFrom) levelsFrom = Math.max(1, current - 40);
  const rows = [];
  if (levelsFrom > 1) rows.push(`<button class="link-btn lv-earlier" id="lv-earlier">Show earlier levels</button>`);
  for (let n = levelsFrom; n <= current + 5; n++) {
    let name = '';
    try { name = g.levelName(lang.cfg, lang.entries, n, diff); } catch { name = ''; }
    const state = n < current ? 'done' : n === current ? 'current' : 'locked';
    const icon = state === 'done' ? '✓' : state === 'current' ? '▶' : '🔒';
    const off = state === 'locked' || (state === 'done' && g.noReplay);
    rows.push(`<button class="lv-row ${state}" data-n="${n}"${off ? ' disabled' : ''}>
      <span class="lv-num">${n}</span><span class="lv-name">${esc(name)}${state === 'done' && !g.noReplay ? '<small>Play again</small>' : ''}</span><span class="lv-ico">${icon}</span></button>`);
  }
  $('lv-list').innerHTML = rows.join('');
}

function chooseLevel(n) {
  pendingLevel = n;
  $('dlg-levels').close();
  if (location.hash.slice(1) === levelsFor && active && active.id === levelsFor) mountGame(levelsFor);
  else location.hash = levelsFor;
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
    closeDrawer();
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
      if (e.target.closest('[data-close]') || (e.target === d && !['dlg-lang', 'dlg-consent', 'dlg-terms'].includes(d.id))) d.close();
    });
    if (d.id === 'dlg-lang') d.addEventListener('cancel', (e) => { if (!lang) e.preventDefault(); });
  });
  $('home-streak').addEventListener('click', () => { closeDrawer(); openStreak(); });
  $('btn-streak-chip').addEventListener('click', openStreak);
  $('btn-menu').addEventListener('click', openDrawer);
  $('drawer-bg').addEventListener('click', closeDrawer);
  // Any menu item closes the menu (the item's own action then opens its screen or dialog).
  $('drawer').addEventListener('click', (e) => { if (e.target.closest('.drawer-item')) closeDrawer(); });
  $('home-lang-pill').addEventListener('click', openDrawer);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { closeDrawer(); location.hash = b.dataset.go; }));
  $('btn-tour').addEventListener('click', () => { closeDrawer(); location.hash = ''; setTimeout(() => runTour(), 350); });
  $('btn-help-home').addEventListener('click', () => { closeDrawer(); homeHelp(); });
  $('profile-btn').addEventListener('click', () => { closeDrawer(); openProfile(); });
  $('profile-save').addEventListener('click', () => {
    readAbout('profile-fields');
    saveSettings();
    $('dlg-profile').close();
    renderChrome();
  });
  $('set-goal').addEventListener('click', (e) => {
    const b = e.target.closest('[data-goal]');
    if (!b) return;
    settings.goal = Number(b.dataset.goal);
    saveSettings();
    renderChrome();
  });
  $('btn-review').addEventListener('click', startReview);
  $('rv-body').addEventListener('click', reviewClick);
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
  $('btn-wordbook').addEventListener('click', () => { closeDrawer(); openWordBook(); });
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
  $('lv-diff').addEventListener('click', (e) => {
    const b = e.target.closest('[data-diff]');
    if (!b) return;
    setDifficulty(b.dataset.diff);
    levelsFrom = 0;
    renderLevels();
    if (!active) renderHome();
  });
  // If the difficulty was changed in the window but no level chosen, the open game follows it.
  $('dlg-levels').addEventListener('close', () => {
    if (active && active.levelName && levelsDiff !== getDifficulty() && pendingLevel === null) mountGame(active.id);
  });
  $('lv-continue').addEventListener('click', () => chooseLevel(Number($('lv-continue').dataset.n)));
  $('lv-list').addEventListener('click', (e) => {
    if (e.target.closest('#lv-earlier')) {
      levelsFrom = Math.max(1, levelsFrom - 40);
      renderLevels();
      return;
    }
    const r = e.target.closest('.lv-row:not([disabled])');
    if (r) chooseLevel(Number(r.dataset.n));
  });
  // Tapping "Level n" inside a game opens the level window too.
  document.addEventListener('click', (e) => {
    const el = e.target.closest('.view.game .infobar .level');
    if (el && active && active.levelName) openLevels(active.id);
  });
  $('btn-achievements').addEventListener('click', () => { closeDrawer(); openAchievements(); });
  // Signing in with Google gives the player's name, if they have not typed one.
  // Wait until the cloud copy has been downloaded, so a name saved there is never overwritten.
  window.addEventListener('rwg:user', (e) => {
    const u = e.detail;
    if (!u || !u.name) return;
    setTimeout(() => {
      Object.assign(settings, store.get('rwg:settings', {}));
      if (settings.name) return;
      settings.name = u.name.split(' ')[0].slice(0, 24);
      saveSettings();
      renderChrome();
    }, 3000);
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
    if (e.type === 'frozen') setTimeout(() => toast(`🛡️ A streak shield saved your ${e.saved}-day streak`, 3500), 600);
    if (e.type === 'lost') setTimeout(() => toast(`Your ${e.length}-day streak ended. Play today to start a new one!`, 3500), 600);
  }
}

/** Called by a game when a puzzle is finished. Returns lines for the result screen. */
function playedToday(game, meta = {}) {
  levelDone(game, meta);
  checkGoal();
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
    if (e.type === 'freeze') notes.push('🛡️ You earned a streak shield');
    if (e.type === 'frozen') notes.push(`🛡️ A shield saved your streak`);
  }
  notes.push(...newAchievements());
  return notes;
}

function renderStreakBanner() {
  const today = localDateKey();
  const n = overallStreak(streaks, today);
  const playedToday = streaks.overall.last !== null && recentDays(streaks, today, 1)[0].state === 'played';
  $('home-streak-num').textContent = n;
  $('home-streak-sub').textContent = playedToday ? 'Done today ✓' : 'Play today to keep it';
  $('home-streak').classList.toggle('done', playedToday);
  $('home-freezes').textContent = `🛡️ ${streaks.freezes}`;
}

function openStreak() {
  const today = localDateKey();
  const n = overallStreak(streaks, today);
  $('st-current').textContent = n;
  $('st-row').innerHTML = statCells([
    [streaks.overall.best, 'Best streak'],
    [`${'🛡️'.repeat(streaks.freezes) || 0}`, 'Shields'],
    [`${achievementState().earned}/${ACHIEVEMENTS.length}`, 'Achievements'],
  ]);
  const names = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  $('st-week').innerHTML = recentDays(streaks, today, 7).map((d) => {
    const wd = names[new Date(d.day * 86400000).getUTCDay()];
    const icon = d.state === 'played' ? '🔥' : d.state === 'frozen' ? '🛡️' : '·';
    return `<div class="wday${d.today ? ' today' : ''}${d.state ? ` ${d.state}` : ''}"><span>${wd}</span><b>${icon}</b></div>`;
  }).join('');
  const top = bestGameStreak(streaks, today);
  $('st-games').innerHTML = top
    ? `<div class="top-game"><span>Best game streak</span><b>${esc(VIEWS[top.game] ? VIEWS[top.game].name : top.game)} · 🔥 ${top.current}</b><small>Longest ever in this game: ${top.best} days</small></div>`
    : '<p class="muted small center">Finish a puzzle today to start a game streak.</p>';
  const { title } = achievementState();
  $('st-who').textContent = settings.name ? `The card shows: ${settings.name} · ${title.en}` : 'Add your name in the menu (tap your profile) to show it on the card.';
  renderCard();
  $('dlg-streak').showModal();
}

const cardCanvas = document.createElement('canvas');

function cardData() {
  const today = localDateKey();
  const site = (location.host + location.pathname).replace(/index\.html$/, '').replace(/\/$/, '');
  return {
    name: settings.name || '',
    title: settings.name ? titleText(achievementState().title) : '',
    current: overallStreak(streaks, today),
    best: streaks.overall.best,
    freezes: streaks.freezes,
    topGame: (() => {
      const top = bestGameStreak(streaks, today);
      return top ? { name: VIEWS[top.game] ? VIEWS[top.game].name : top.game, current: top.current } : null;
    })(),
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
  // Only on the home screen, with nothing else open: never in the middle of a game.
  if (active || document.querySelector('dialog[open]')) return;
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
    $('course-card-name').textContent = p.done ? `${lang.cfg.name} Script ✓` : `Learn to read ${lang.cfg.name}`;
    $('card-level-course').textContent = p.done ? 'Complete' : `Lesson ${p.lesson + 1} of ${days}`;
    $('course-meter').style.width = `${(p.lesson / days) * 100}%`;
    // Put the course first while it is in progress or new to the player.
    card.classList.toggle('featured', !p.done && !(settings.scriptKnown || {})[id]);
  }
  const mem = memorySummary(store.get(`rwg:${id}:memory`, {}), Date.now() / 86400000);
  $('card-level-insights').textContent = mem.met ? `~${Math.round(mem.expected)} words remembered` : '';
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
      install: settings.installId, day, lang: lang ? lang.cfg.id : '', native: settings.native || 'en', minutes: Math.round(d.ms / 60000),
      levels: Object.values(d.levels || {}).reduce((s, n) => s + n, 0), answers: d.answers || 0,
      correct: d.correct || 0, newWords: d.newWords || 0, ...aboutForResearch(),
    }).catch(() => false);
    if (!ok) break;
    sent.add(day);
  }
  settings.researchSent = [...sent].slice(-60);
  saveSettings();
}

function homeHelp() {
  quickHelp('Word Games India', [['📖', 'New script? Start the course'], ['🎮', 'Play any game, any level'], ['☰', 'Menu: language, progress, words']]);
}

// ---------- header, side menu, profile, daily goal ----------
function setHeader(home) {
  $('btn-menu').hidden = !home;
  $('btn-streak-chip').hidden = !home;
  $('btn-back').hidden = home;
  $('btn-help').hidden = home;
  // The chart button only shows where a screen has its own statistics (not a copy of its help).
  $('btn-stats').hidden = home || !active || !active.stats || active.stats === active.help;
  if (home) $('btn-daily').hidden = true;
}

function openDrawer() {
  renderChrome();
  const d = $('drawer');
  d.classList.add('open');
  d.removeAttribute('inert');
  d.setAttribute('aria-hidden', 'false');
  $('drawer-bg').hidden = false;
  $('btn-menu').setAttribute('aria-expanded', 'true');
}

function closeDrawer() {
  const d = $('drawer');
  if (!d.classList.contains('open')) return;
  d.classList.remove('open');
  d.setAttribute('inert', '');
  d.setAttribute('aria-hidden', 'true');
  $('drawer-bg').hidden = true;
  $('btn-menu').setAttribute('aria-expanded', 'false');
}

const goalMinutes = () => settings.goal || 10;
function todayMinutes() {
  const d = getAnalytics().days[localDateKey()];
  return d ? d.ms / 60000 : 0;
}

/** Profile, daily goal ring, streak chip and language pill. */
function renderChrome() {
  const name = settings.name || '';
  const initials = name ? name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() : '🙂';
  $('profile-avatar').textContent = initials;
  const { title, earned } = achievementState();
  $('profile-name').textContent = name || 'Player';
  const h = new Date().getHours();
  const hello = h < 5 ? 'Peaceful night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  $('greet').textContent = `${hello}${name ? `, ${name.split(' ')[0]}` : ''} · ${titleText(title)}`;
  $('profile-sub').textContent = titleText(title);
  $('ach-sub').textContent = `${earned} of ${ACHIEVEMENTS.length} earned`;
  const mins = todayMinutes();
  const goal = goalMinutes();
  const frac = Math.min(1, mins / goal);
  $('goal-text').textContent = `${Math.floor(mins)} / ${goal} min`;
  $('goal-bar').style.width = `${Math.round(frac * 100)}%`;
  document.querySelectorAll('#set-goal [data-goal]').forEach((b) => b.classList.toggle('active', Number(b.dataset.goal) === goal));
  const c = 2 * Math.PI * 15.5;
  $('goal-ring').style.strokeDasharray = `${c * frac} ${c}`;
  $('btn-streak-chip').classList.toggle('goal-done', frac >= 1);
  $('chip-streak').textContent = overallStreak(streaks, localDateKey());
  if (lang) {
    const n = lang.cfg.nativeName;
    $('home-lang-pill').innerHTML = `🌐 ${n ? `${esc(n)} · ` : ''}${esc(lang.cfg.name)} <span aria-hidden="true">▾</span>`;
    const nat = LANGS[settings.native || 'en'];
    $('lang-summary').textContent = `Learning ${lang.cfg.name} · meanings in ${nat ? nat.name : 'English'}`;
  }
}

function checkGoal() {
  const today = localDateKey();
  if (settings.goalDoneDay === today || todayMinutes() < goalMinutes()) return;
  settings.goalDoneDay = today;
  settings.goalDays = (settings.goalDays || 0) + 1;
  saveSettings();
  sfx('done');
  haptic('right');
  setTimeout(() => toast(`🎯 Daily goal reached: ${goalMinutes()} minutes!`, 2500), 900);
}

function openProfile() {
  fillAbout('profile-fields');
  $('profile-avatar-big').textContent = $('profile-avatar').textContent;
  const a = getAnalytics();
  const mins = Object.values(a.days).reduce((t, d) => t + d.ms, 0) / 60000;
  const words = lang ? store.get(wordBookKey(lang.cfg.id), []).length : 0;
  $('profile-stats').outerHTML = statCells([[overallStreak(streaks, localDateKey()), 'Streak'], [Math.round(mins), 'Minutes'], [words, 'Words']]).replace('class="stat-row"', 'class="stat-row" id="profile-stats"');
  $('dlg-profile').showModal();
}

// ---------- achievements and title ----------
/** Numbers the achievements are based on, across all languages. */
function playerStats() {
  const a = getAnalytics();
  const levels = Object.values(a.days).reduce((t, d) => t + Object.values(d.levels || {}).reduce((x, n) => x + n, 0), 0);
  let words = 0;
  let langs = 0;
  let riddles = 0;
  let lessons = 0;
  let hard = 0;
  for (const id of Object.keys(LANGS)) {
    const wb = store.get(wordBookKey(id), []).length;
    words += wb;
    if (wb >= 10) langs++;
    riddles += store.get(`rwg:${id}:riddle:progress`, {}).correct || 0;
    lessons += store.get(`rwg:${id}:course`, {}).lesson || 0;
    for (const g of ['guess', 'search', 'connect', 'memory', 'lantern']) hard += Math.max(0, (store.get(`rwg:${id}:${g}:hard:progress`, {}).level || 1) - 1);
  }
  return { levels, streak: streaks.overall.best || 0, words, langs, riddles, lessons, hard, goals: settings.goalDays || 0 };
}

function achievementState() {
  const list = evaluateAchievements(playerStats());
  const earned = list.filter((x) => x.earned).length;
  return { list, earned, title: titleFor(earned) };
}

/** "Explorer · ஆய்வாளர்": the title in English and in the language being learned. */
function titleText(t) {
  const local = lang ? localName(t, lang.cfg.id) : t.en;
  return local !== t.en ? `${t.en} · ${local}` : t.en;
}

/** Notes for achievements earned since last time (also remembers them). */
function newAchievements() {
  const { list } = achievementState();
  const seen = new Set(settings.achieved || []);
  const fresh = list.filter((x) => x.earned && !seen.has(x.id));
  if (!fresh.length) return [];
  settings.achieved = list.filter((x) => x.earned).map((x) => x.id);
  saveSettings();
  return fresh.map((x) => `${x.icon} ${x.en}${lang && x[lang.cfg.id] ? ` · ${x[lang.cfg.id]}` : ''}`);
}

function openAchievements() {
  const { list, earned, title } = achievementState();
  const id = lang ? lang.cfg.id : 'en';
  const cfg = lang ? lang.cfg : null;
  $('achv-title').innerHTML = `${esc(settings.name || 'Player')} · <b>${esc(titleText(title))}</b>`;
  $('achv-next').textContent = title.next
    ? `${earned} of ${list.length} achievements · ${title.next.min - earned} more to become ${title.next.en}`
    : `${earned} of ${list.length} achievements · the highest title`;
  $('achv-bar').style.width = `${Math.round((earned / list.length) * 100)}%`;
  const font = cfg ? ` style="font-family:${cfg.font}" dir="${cfg.dir}"` : '';
  $('achv-list').innerHTML = list.map((x) => {
    const local = localName(x, id);
    const progress = x.earned ? 'Earned' : `${Math.min(x.value, x.goal)} / ${x.goal}`;
    return `<div class="achv${x.earned ? ' got' : ''}"><span class="achv-ico">${x.icon}</span>
      <span class="achv-main">${local !== x.en ? `<b${font}>${esc(local)}</b><small>${esc(x.en)} · ${esc(x.desc)}</small>` : `<b>${esc(x.en)}</b><small>${esc(x.desc)}</small>`}</span>
      <span class="achv-prog">${progress}</span></div>`;
  }).join('');
  $('dlg-achv').showModal();
}

// ---------- about you (optional) and consent ----------
// Two-letter country codes; names come from the phone in English.
const COUNTRIES = 'IN PK BD LK NP AE SA QA KW OM BH MY SG GB US CA AU NZ IE DE FR NL SE NO CH IT ES ZA KE NG MU FJ ID TH PH JP KR CN HK MV AF IR IQ EG TR MM BT'.split(' ');
const ABOUT = ['name', 'age', 'gender', 'country'];
const ABOUT_OK = { age: ['u13', '13-17', '18-24', '25-34', '35-44', '45-54', '55+'], gender: ['f', 'm', 'o'], country: COUNTRIES };

function fillCountries() {
  let names;
  try { names = new Intl.DisplayNames(['en'], { type: 'region' }); } catch { names = null; }
  const opts = COUNTRIES.map((c) => [c, names ? names.of(c) : c])
    .sort((x, y) => (x[0] === 'IN' ? -1 : y[0] === 'IN' ? 1 : x[1].localeCompare(y[1])));
  const html = opts.map(([c, n]) => `<option value="${c}">${esc(n)}</option>`).join('');
  document.querySelectorAll('select[data-about="country"]').forEach((sel) => sel.insertAdjacentHTML('beforeend', html));
}

function fillAbout(id) {
  const box = $(id);
  for (const k of ABOUT) box.querySelector(`[data-about="${k}"]`).value = settings[k] || '';
}

function readAbout(id) {
  const box = $(id);
  for (const k of ABOUT) {
    const v = box.querySelector(`[data-about="${k}"]`).value.trim();
    if (k === 'name') settings.name = v.slice(0, 24);
    else if (ABOUT_OK[k].includes(v)) settings[k] = v;
    else delete settings[k];
  }
}

/** Only the age group, gender and country, never the name, and only with consent. */
function aboutForResearch() {
  const out = {};
  for (const k of ['age', 'gender', 'country']) if (settings[k]) out[k] = settings[k];
  return out;
}

/** First open: ask once for permission to use anonymous statistics, with optional details. */
function askConsent() {
  return new Promise((resolve) => {
    const d = $('dlg-consent');
    fillAbout('consent-fields');
    const age = d.querySelector('[data-about="age"]');
    const minorNote = () => { $('consent-minor').hidden = !['u13', '13-17'].includes(age.value); };
    age.onchange = minorNote;
    minorNote();
    const ok = $('terms-ok');
    ok.checked = false;
    const sync = () => { $('consent-yes').disabled = !ok.checked; $('consent-no').disabled = !ok.checked; };
    ok.onchange = sync;
    sync();
    const finish = (yes) => {
      if (!ok.checked) return;
      acceptTerms();
      readAbout('consent-fields');
      settings.research = yes;
      settings.consentAsked = localDateKey();
      saveSettings();
      renderChrome();
      d.close();
      resolve();
    };
    $('consent-yes').onclick = () => finish(true);
    $('consent-no').onclick = () => finish(false);
    d.oncancel = (e) => e.preventDefault();
    d.showModal();
  });
}

// ---------- terms of use ----------
// Raise this when the terms change in an important way: everyone is asked to accept again.
const TERMS_VERSION = 2;
function acceptTerms() {
  settings.termsAccepted = TERMS_VERSION;
  settings.termsAcceptedOn = new Date().toISOString();
  saveSettings();
}
/** Players who accepted an older version (or none) accept the current one, once. */
function askTerms() {
  return new Promise((resolve) => {
    const d = $('dlg-terms');
    const ok = $('terms-ok2');
    ok.checked = false;
    $('terms-yes').disabled = true;
    ok.onchange = () => { $('terms-yes').disabled = !ok.checked; };
    $('terms-yes').onclick = () => {
      if (!ok.checked) return;
      acceptTerms();
      d.close();
      resolve();
    };
    d.oncancel = (e) => e.preventDefault();
    d.showModal();
  });
}

// ---------- first-time tour ----------
/** Show the tour once, as soon as the player is on the home screen with no question open. */
let tourTimer = null;
function maybeTour(tries = 0) {
  clearTimeout(tourTimer);
  if (settings.toured || tries > 60) return;
  tourTimer = setTimeout(() => {
    if (!lang || location.hash || document.querySelector('dialog[open]') || $('splash')) return maybeTour(tries + 1);
    runTour();
  }, 700);
}

function runTour() {
  settings.toured = true;
  saveSettings();
  const firstCard = document.querySelector('.tiles .card:not([hidden])');
  coach([
    { el: firstCard, text: 'Tap a game to play. Start here if the script is new to you.' },
    { el: '#btn-streak-chip', text: 'Your streak. The ring fills as you reach today’s goal.' },
    { el: '#btn-menu', text: 'Menu: language, progress, word book and settings.' },
  ]);
}

// ---------- review fading words ----------
let review = null;

function startReview() {
  if (!lang) return;
  const { cfg } = lang;
  const help = learnHelpers();
  const mem = memorySummary(store.get(`rwg:${cfg.id}:memory`, {}), Date.now() / 86400000);
  const book = store.get(wordBookKey(cfg.id), []);
  const pick = [...new Set([...mem.toReview, ...book])].slice(0, 8);
  if (pick.length < 4) {
    toast('Find a few more words first');
    return;
  }
  const byPic = !lang.entries.some((e) => e.gloss); // English: match pictures
  const answerOf = (w) => {
    const e = lang.byWord.get(w);
    return byPic ? pictureFor(e) : (e && e.gloss);
  };
  const pool = lang.entries.filter((e) => answerOf(e.word));
  const qs = pick.filter((w) => answerOf(w)).map((w) => {
    const right = answerOf(w);
    const wrong = [...new Set(pool.map((e) => answerOf(e.word)).filter((x) => x !== right))].sort(() => Math.random() - 0.5).slice(0, 3);
    return { word: w, right, options: [right, ...wrong].sort(() => Math.random() - 0.5) };
  });
  if (qs.length < 3) {
    toast('Find a few more words first');
    return;
  }
  review = { qs, i: 0, ok: 0, help };
  $('dlg-words').close();
  renderReview();
  $('dlg-review').showModal();
}

function renderReview() {
  const { qs, i } = review;
  $('rv-bar').style.width = `${(i / qs.length) * 100}%`;
  if (i >= qs.length) {
    $('rv-body').innerHTML = `<div class="rv-done"><div class="co-stars-big">${review.ok}/${qs.length}</div><p>Nice review!</p><button class="primary big" data-close>Done</button></div>`;
    sfx('done');
    return;
  }
  const q = qs[i];
  const { cfg } = lang;
  const info = review.help.info(q.word);
  $('rv-body').innerHTML = `
    <div class="rv-word"><b style='font-family:${cfg.font}' dir="${cfg.dir}">${esc(q.word)}</b>
      <button class="say-btn small" data-say="${esc(q.word)}" data-lang="${cfg.id}" aria-label="Hear it"><svg><use href="#i-speaker"/></svg></button></div>
    ${info.roman ? `<p class="roman">${esc(info.roman)}</p>` : ''}
    <div class="co-options">${q.options.map((o) => `<button class="r-opt" data-rv="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
}

function reviewClick(e) {
  const b = e.target.closest('[data-rv]');
  if (!b || !review || b.disabled) return;
  const q = review.qs[review.i];
  const ok = b.dataset.rv === q.right;
  if (ok) review.ok++;
  review.help.add([q.word], ok);
  sfx(ok ? 'right' : 'wrong');
  haptic(ok ? 'right' : 'wrong');
  document.querySelectorAll('#rv-body [data-rv]').forEach((x) => {
    x.disabled = true;
    if (x.dataset.rv === q.right) x.classList.add('right');
  });
  if (!ok) b.classList.add('wrong');
  setTimeout(() => { review.i++; renderReview(); }, ok ? 600 : 1200);
}

function homeStats() {
  if (!lang) return;
  const games = Object.values(GAMES).filter((g) => !g.cardLabel);
  const rows = DIFFS.map((d) => `<p class="muted center small">${DIFF_NAME[d]}</p>${statCells(games.map((g) => [g.levelOf(lang.cfg.id, d), g.name]))}`).join('');
  showStats(`<p class="muted center">${lang.cfg.name} · level reached</p>${rows}`);
}

init();
