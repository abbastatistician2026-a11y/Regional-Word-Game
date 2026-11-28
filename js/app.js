// App shell: home screen, language choice, settings and switching between games.
import { createScript, buildWordList, localDateKey } from './engine.js';
import {
  normalizeStreaks, reconcile, recordPlay, overallStreak, gameStreak, recentDays, STREAK_BADGES,
} from './streaks.js';
import { drawCard, canvasToBlob } from './card.js';
import { initCloud } from './cloud-ui.js';
import { $, store, toast, statCells, showStats, showHelp, bindResultDialog } from './ui.js';
import en from './lang/en.js';
import kn from './lang/kn.js';
import ta from './lang/ta.js';
import ur from './lang/ur.js';
import guess from './games/guess.js';
import search from './games/search.js';
import connect from './games/connect.js';

const LANGS = { en, kn, ta, ur };
const GAMES = { guess, search, connect };

const settings = store.get('rwg:settings', {});
settings.seen = settings.seen || {};
let lang = null; // { cfg, script, entries }
let streaks = normalizeStreaks(store.get('rwg:streaks', null));
const saveStreaks = () => store.set('rwg:streaks', streaks);
let active = null; // current game module

const saveSettings = () => store.set('rwg:settings', settings);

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
  initCloud({ onRemoteChange: refreshFromStorage });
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

function applyTheme() {
  const dark = settings.dark ?? window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.body.classList.toggle('dark', dark);
  document.body.classList.toggle('contrast', !!settings.contrast);
  document.querySelector('meta[name="theme-color"]').content = dark ? '#121213' : '#ffffff';
  $('set-dark').checked = dark;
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
}

function loadLanguage(id) {
  const cfg = LANGS[id];
  const script = createScript(cfg.script);
  lang = { cfg, script, entries: buildWordList(cfg, script) };
  document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === id));
}

function route() {
  const id = location.hash.slice(1);
  if (GAMES[id] && lang) mountGame(id);
  else showHome();
}

function showView(name) {
  document.querySelectorAll('.view').forEach((v) => { v.hidden = v.id !== `view-${name}`; });
}

function showHome() {
  if (active) active.unmount();
  active = null;
  showView('home');
  $('title').textContent = 'Word Games';
  $('btn-back').hidden = true;
  $('btn-daily').hidden = true;
  renderHome();
}

function renderHome() {
  renderStreakBanner();
  for (const g of Object.values(GAMES)) {
    $(`card-level-${g.id}`).textContent = lang ? `${lang.cfg.name} · Level ${g.levelOf(lang.cfg.id)}` : '';
  }
}

function mountGame(id) {
  if (active) active.unmount();
  active = GAMES[id];
  showView(id);
  $('title').textContent = active.name;
  $('btn-back').hidden = false;
  active.mount({ ...lang, settings, recordPlay: (game) => playedToday(game) });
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
  $('btn-settings').addEventListener('click', () => $('dlg-settings').showModal());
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
  $('set-dark').addEventListener('change', (e) => {
    settings.dark = e.target.checked;
    saveSettings();
    applyTheme();
  });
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
function playedToday(game) {
  const events = recordPlay(streaks, game, localDateKey());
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
      level: lang ? g.levelOf(lang.cfg.id) : 1,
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
  return `word-games-streak-${overallStreak(streaks, localDateKey())}-days.png`;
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
  const text = `🔥 I'm on a ${n}-day streak in Word Games! Can you beat it? ${location.origin}${location.pathname}`;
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

function homeHelp() {
  showHelp('Word Games', `
    <p>Three word games, with the puzzle words in the language you choose: English, Kannada, Tamil or Urdu.</p>
    <ul class="help-list">
      <li><b>Guess the Word</b>: find a hidden word in a few tries using colour clues.</li>
      <li><b>Word Search</b>: drag across a grid to find the listed words.</li>
      <li><b>Word Connect</b>: slide across a letter wheel to fill a crossword.</li>
    </ul>
    <p>Every game has unlimited levels, and your progress is saved on this device.</p>`);
}

function homeStats() {
  if (!lang) return;
  showStats(`<p class="muted center">${lang.cfg.name}</p>${statCells(
    Object.values(GAMES).map((g) => [g.levelOf(lang.cfg.id), g.name]),
  )}<p class="muted center">Level reached in each game</p>`);
}

init();
