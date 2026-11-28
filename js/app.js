// App shell: home screen, language choice, settings and switching between games.
import { createScript, buildWordList } from './engine.js';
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
let active = null; // current game module

const saveSettings = () => store.set('rwg:settings', settings);

function init() {
  const urlLang = new URLSearchParams(location.search).get('lang');
  if (urlLang && LANGS[urlLang]) settings.lang = urlLang;
  applyTheme();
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
  window.addEventListener('hashchange', route);
  window.addEventListener('resize', () => active && active.onResize && active.onResize());
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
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
  active.mount({ ...lang, settings });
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
