// Shared UI helpers used by the app shell and every game.
export const $ = (id) => document.getElementById(id);

const storeListeners = [];
/** Get told whenever a saved key changes (used by cloud sync). */
export const onStoreChange = (fn) => storeListeners.push(fn);
const changed = (key) => storeListeners.forEach((fn) => fn(key));

export const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      changed(key);
    } catch { /* storage full or blocked: the game still works for this visit */ }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
      changed(key);
    } catch { /* ignore */ }
  },
};

let toastTimer = null;
export function toast(msg, ms = 1800) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** One word with its pronunciation guide, meaning and a speak button. */
export function wordRow(e) {
  const roman = e.roman ? `<span class="r">${esc(e.roman)}</span>` : '';
  const gloss = e.gloss ? `<div class="g">${esc(e.gloss)}</div>` : '';
  const say = `<button class="say-btn small" data-say="${esc(e.word)}" data-lang="${e.lang}" aria-label="Hear ${esc(e.word)}"><svg><use href="#i-speaker"/></svg></button>`;
  return `<div class="learn-row"><div><span class="w" style='font-family:${e.font}' dir="${e.dir}">${esc(e.word)}</span>${roman}</div>${gloss}${say}</div>`;
}

export function statCells(items) {
  return `<div class="stat-row">${items.map(([v, l]) => `<div><b>${v}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
}

export function showHelp(title, html) {
  $('help-title').textContent = title;
  $('help-body').innerHTML = html;
  $('dlg-help').showModal();
}

export function showStats(html) {
  $('stats-body').innerHTML = html;
  $('dlg-stats').showModal();
}

export function showList(title, html) {
  $('list-title').textContent = title;
  $('list-body').innerHTML = html;
  $('dlg-list').showModal();
}

let countdownTimer = null;
let current = null;

/**
 * opts: { title, answer, answerDir, answerFont, gloss, notes[], stats[[v,l]], shareText(), nextLabel, onNext, countdown }
 */
export function showResult(opts) {
  current = opts;
  $('result-title').textContent = opts.title;
  const ans = $('result-answer');
  ans.hidden = !opts.answer;
  ans.textContent = opts.answer || '';
  ans.dir = opts.answerDir || 'ltr';
  ans.style.fontFamily = opts.answerFont || '';
  $('result-gloss').textContent = opts.gloss ? `“${opts.gloss}”` : '';
  $('result-roman').textContent = opts.roman || '';
  const say = $('result-say');
  say.hidden = !opts.say;
  if (opts.say) {
    say.dataset.say = opts.answer;
    say.dataset.lang = opts.say;
  }
  const list = $('result-words');
  list.hidden = !(opts.words && opts.words.length);
  list.innerHTML = opts.words ? opts.words.map(wordRow).join('') : '';
  const badge = $('result-badge');
  badge.hidden = !(opts.notes && opts.notes.length);
  badge.textContent = (opts.notes || []).join('\n');
  $('result-stats').outerHTML = statCells(opts.stats || []).replace('class="stat-row"', 'class="stat-row" id="result-stats"');
  $('btn-next').textContent = opts.nextLabel || 'Next level ▶';
  const cd = $('result-countdown');
  clearInterval(countdownTimer);
  cd.hidden = !opts.countdown;
  if (opts.countdown) {
    const tick = () => { cd.textContent = `Next daily word in ${timeToMidnight()}`; };
    tick();
    countdownTimer = setInterval(tick, 1000);
  }
  $('dlg-result').showModal();
}

export function bindResultDialog() {
  $('dlg-result').addEventListener('close', () => clearInterval(countdownTimer));
  $('btn-share').addEventListener('click', () => current && share(current.shareText()));
  $('btn-whatsapp').addEventListener('click', () => {
    if (current) window.open(`https://wa.me/?text=${encodeURIComponent(current.shareText())}`, '_blank', 'noopener');
  });
  $('btn-next').addEventListener('click', () => {
    $('dlg-result').close();
    if (current && current.onNext) current.onNext();
  });
}

async function share(text) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied! Paste it in any chat.');
  } catch {
    toast('Could not copy. Try the WhatsApp button.');
  }
}

export function timeToMidnight() {
  const now = new Date();
  const mid = new Date(now);
  mid.setHours(24, 0, 0, 0);
  const s = Math.floor((mid - now) / 1000);
  const p = (x) => String(x).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

export function gameUrl(langId) {
  const url = new URL(location.href);
  url.search = `?lang=${langId}`;
  url.hash = '';
  return url.toString();
}

/** Simple per-game progress for level-based games (search, connect). */
export function levelProgress(langId, game) {
  const key = `rwg:${langId}:${game}:progress`;
  const p = { level: 1, hints: 3, completed: 0, found: [], revealed: [], bonus: [], ...store.get(key, {}) };
  p.save = () => {
    const { save, ...data } = p;
    store.set(key, data);
  };
  return p;
}
