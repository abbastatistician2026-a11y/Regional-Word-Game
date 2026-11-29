// Game 4: Daily Riddle. One riddle a day per language, the same for everyone, one try.
import { makeRiddle } from '../riddles.js';
import { localDateKey } from '../engine.js';
import { $, store, statCells, showStats, gameUrl, esc, wordRow, timeToMidnight, toast, quickHelp, haptic } from '../ui.js';

let C = null;
let riddle = null;
let today = null;
let timer = null;
let bound = false;

const stateKey = (langId) => `rwg:${langId}:riddle:progress`;
const load = (langId) => ({ played: 0, correct: 0, streak: 0, best: 0, last: null, today: null, ...store.get(stateKey(langId), {}) });

export default {
  id: 'riddle',
  name: 'Daily Riddle',
  levelOf: (langId) => {
    const p = load(langId);
    const done = p.today && p.today.date === localDateKey();
    if (!done) return 'ready';
    return p.today.correct ? 'solved ✓' : 'missed';
  },
  // The home card shows "Riddle ready" instead of a level number.
  cardLabel: true,
  mount(ctx) {
    C = ctx;
    if (!bound) bind();
    render();
  },
  unmount() {
    clearInterval(timer);
    C = null;
  },
  help,
  stats,
};

function bind() {
  bound = true;
  $('r-options').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    if (b && C) answer(Number(b.dataset.i));
  });
  $('r-hint').addEventListener('click', useHint);
  $('r-share').addEventListener('click', share);
  $('r-whatsapp').addEventListener('click', () => {
    if (C) window.open(`https://wa.me/?text=${encodeURIComponent(shareText())}`, '_blank', 'noopener');
  });
}

function render() {
  today = localDateKey();
  riddle = makeRiddle(C.cfg, C.entries, today);
  const p = load(C.cfg.id);
  const done = p.today && p.today.date === today ? p.today : null;
  $('r-num').textContent = "Today's riddle";
  $('r-cat').textContent = C.cfg.name;
  $('r-streak').textContent = p.streak ? `🎯 ${p.streak}` : '';
  $('r-q').textContent = riddle.prompt;
  $('r-ask').textContent = riddle.ask || '';
  $('r-ask').hidden = !riddle.ask;
  // 50/50 hint: once a day, hides two wrong answers (chosen the same way for everyone).
  const hinted = !done && p.hint === today ? hintHides() : [];
  const hintBtn = $('r-hint');
  hintBtn.hidden = !!done;
  hintBtn.disabled = p.hint === today;
  hintBtn.textContent = p.hint === today ? '💡 Hint used' : '💡 50/50 hint';
  const show = $('r-show');
  show.hidden = !riddle.show;
  show.textContent = riddle.show || '';
  show.style.fontFamily = C.cfg.font;
  show.dir = C.cfg.dir;
  show.classList.toggle('word', !!riddle.showIsWord || riddle.kind === 'missing' || riddle.kind === 'unscramble');
  $('r-options').innerHTML = riddle.options.map((o, i) => {
    let cls = 'r-opt';
    if (hinted.includes(i)) cls += ' gone';
    if (done) {
      if (i === riddle.answer) cls += ' right';
      else if (i === done.choice) cls += ' wrong';
    }
    const font = o.isWord ? ` style='font-family:${C.cfg.font}' dir="${C.cfg.dir}"` : '';
    return `<button class="${cls}" data-i="${i}"${done || hinted.includes(i) ? ' disabled' : ''}${font}>${esc(o.text)}</button>`;
  }).join('');
  showAfter(done);
}

function hintHides() {
  const wrong = riddle.options.map((_, i) => i).filter((i) => i !== riddle.answer);
  const k = today.split('-').reduce((a, b) => a + Number(b), 0) % wrong.length;
  wrong.splice(k, 1); // keep one wrong answer
  return wrong;
}

function useHint() {
  if (!C) return;
  const p = load(C.cfg.id);
  if (p.hint === today || (p.today && p.today.date === today)) return;
  p.hint = today;
  store.set(stateKey(C.cfg.id), p);
  haptic('tap');
  render();
}

function answer(i) {
  const p = load(C.cfg.id);
  if (p.today && p.today.date === today) return;
  const correct = i === riddle.answer;
  p.played++;
  if (correct) {
    p.correct++;
    // A riddle streak counts days in a row with a correct answer.
    const yesterday = localDateKey(new Date(Date.now() - 86400000));
    p.streak = p.last === yesterday ? p.streak + 1 : 1;
    p.best = Math.max(p.best, p.streak);
    p.last = today;
  } else {
    p.streak = 0;
  }
  p.today = { date: today, choice: i, correct, hint: p.hint === today };
  store.set(stateKey(C.cfg.id), p);
  const notes = C.recordPlay('riddle', { ok: correct });
  haptic(correct ? 'right' : 'wrong');
  C.learn.add(riddle.explain);
  render();
  if (notes.length) toast(notes.join('  '), 2500);
}

function showAfter(done) {
  const after = $('r-after');
  clearInterval(timer);
  after.hidden = !done;
  if (!done) return;
  $('r-verdict').textContent = done.correct ? '🎉 Correct! Well done.' : `Not quite. The answer is: ${riddle.options[riddle.answer].text}`;
  $('r-verdict').className = `riddle-verdict ${done.correct ? 'ok' : 'no'}`;
  $('r-explain').innerHTML = riddle.explain.map((w) => wordRow(C.learn.info(w))).join('');
  $('r-explain').hidden = !riddle.explain.length;
  const tick = () => { $('r-next').textContent = `Next riddle in ${timeToMidnight()}`; };
  tick();
  timer = setInterval(tick, 1000);
}

function shareText() {
  const p = load(C.cfg.id);
  const ok = p.today && p.today.correct;
  return `Word Games India · Daily Riddle ${today} (${C.cfg.name}) ${ok ? (p.today.hint ? '✅ solved with a hint' : '✅ solved') : '❌ missed'}${p.streak > 1 ? ` · 🎯 ${p.streak} in a row` : ''}\nCan you solve it? ${gameUrl(C.cfg.id)}`;
}

async function share() {
  if (!C) return;
  const text = shareText();
  if (navigator.share) {
    try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied! Paste it in any chat.');
  } catch {
    toast('Could not copy. Try the WhatsApp button.');
  }
}

function stats() {
  const p = load(C.cfg.id);
  showStats(`<p class="muted center">Daily Riddle · ${C.cfg.name}</p>${statCells([
    [p.played, 'Played'], [p.played ? Math.round((p.correct / p.played) * 100) : 0, 'Correct %'], [p.streak, 'In a row'], [p.best, 'Best'],
  ])}`);
}

function help() {
  quickHelp('Daily Riddle', [['🧩', 'One new riddle a day: think it through'], ['☝️', 'Only one try · one 50/50 hint'], ['🎯', 'Get it right daily for a streak']]);
}
