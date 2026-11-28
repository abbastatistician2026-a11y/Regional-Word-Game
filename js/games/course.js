// Script Course: learn to read a new script from zero, one short lesson a day.
import { COURSES, courseDays } from '../course-data.js';
import { buildLesson, lessonResult } from '../course-engine.js';
import { $, store, esc, showHelp, toast } from '../ui.js';
import { localDateKey, shuffle } from '../engine.js';
import { answer as trackAnswer } from '../analytics.js';
import { play } from '../sfx.js';

let C = null;
let P = null;
let run = null; // { index, steps, i, correct, total, combo, matchSel }
let bound = false;

const key = (langId) => `rwg:${langId}:course`;
const loadP = (langId) => ({ lesson: 0, stars: [], letters: {}, started: null, done: null, ...store.get(key(langId), {}) });
const saveP = () => store.set(key(C.cfg.id), P);

export default {
  id: 'course',
  name: 'Script Course',
  progressOf: (langId) => {
    const p = loadP(langId);
    return { done: !!p.done, lesson: p.lesson, days: courseDays(langId) };
  },
  mount(ctx) {
    C = ctx;
    P = loadP(C.cfg.id);
    if (!bound) bind();
    showMap();
  },
  unmount() {
    run = null;
    C = null;
  },
  help,
  stats: help,
};

function bind() {
  bound = true;
  $('co-map').addEventListener('click', (e) => {
    const b = e.target.closest('[data-lesson]');
    if (b && !b.disabled) startLesson(Number(b.dataset.lesson));
  });
  $('co-step').addEventListener('click', onStepClick);
  $('co-quit').addEventListener('click', showMap);
}

// ---------------- Lesson map ----------------
function showMap() {
  run = null;
  const course = COURSES[C.cfg.id];
  $('co-player').hidden = true;
  $('co-home').hidden = false;
  const days = courseDays(C.cfg.id);
  $('co-title').textContent = `Learn to read ${C.cfg.name}`;
  $('co-sub').textContent = P.done
    ? 'Course complete! Play any lesson again to keep the letters fresh.'
    : `${days} short lessons, about 5–10 minutes each. One lesson a day works well, but go at your own pace.`;
  $('co-progress').style.width = `${(P.lesson / days) * 100}%`;
  $('co-map').innerHTML = course.lessons.map((l, i) => {
    const locked = i > P.lesson;
    const stars = P.stars[i] || 0;
    const state = i < P.lesson ? 'done' : i === P.lesson && !P.done ? 'next' : locked ? 'locked' : 'done';
    return `<button class="co-lesson ${state}" data-lesson="${i}" ${locked ? 'disabled' : ''}>
      <span class="co-day">Day ${i + 1}</span>
      <span class="co-name">${esc(l.title)}</span>
      <span class="co-letters" style='font-family:${C.cfg.font}' dir="${C.cfg.dir}">${esc(l.items.slice(0, 6).map((it) => (l.kind === 'signs' ? course.base + it.char : it.char)).join(' ')) || '📖'}</span>
      <span class="co-stars">${locked ? '🔒' : stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : i === P.lesson ? 'Start ▶' : ''}</span>
    </button>`;
  }).join('');
}

// ---------------- Lesson player ----------------
function startLesson(index) {
  const { steps } = buildLesson(C.cfg.id, C.cfg, C.script, C.entries, index, P.letters, `${localDateKey()}:${Math.random()}`);
  run = { index, steps, i: 0, correct: 0, total: 0, combo: 0, matchSel: null, matched: new Set() };
  if (!P.started) {
    P.started = localDateKey();
    saveP();
  }
  $('co-home').hidden = true;
  $('co-player').hidden = false;
  renderStep();
}

function renderStep() {
  const s = run.steps[run.i];
  $('co-bar').style.width = `${(run.i / run.steps.length) * 100}%`;
  $('co-combo').textContent = run.combo >= 3 ? `🔥 ${run.combo} in a row` : '';
  if (!s) return finishLesson();
  const font = `style='font-family:${C.cfg.font}' dir="${C.cfg.dir}"`;
  const say = (text) => `<button class="say-btn" data-say="${esc(text)}" data-lang="${C.cfg.id}" aria-label="Hear it"><svg><use href="#i-speaker"/></svg></button>`;
  let html = '';
  if (s.type === 'meet') {
    const ex = s.example;
    html = `<p class="co-kicker">New ${s.display.length > 1 && C.cfg.id !== 'ur' ? 'sound' : 'letter'}</p>
      <div class="co-big" ${font}>${esc(s.display)}</div>
      <p class="co-sound">“${esc(s.sound)}” ${say(s.display)}</p>
      ${s.hint ? `<p class="co-hint">${esc(s.hint)}</p>` : ''}
      ${ex ? `<div class="co-example"><span class="muted small">In a word</span><div><b ${font}>${esc(ex.word)}</b> ${say(ex.word)}</div><span>${esc(C.learn.info(ex.word).roman)}${C.learn.info(ex.word).roman ? ' · ' : ''}${esc(ex.gloss)}</span></div>` : ''}
      <button class="primary big" data-next>Got it ▶</button>`;
  } else if (s.type === 'pick') {
    html = `<p class="co-kicker">Pop the right letter</p>
      <p class="co-prompt">Which one says <b>“${esc(s.prompt)}”</b>?</p>
      <div class="co-bubbles">${s.options.map((o) => `<button class="co-bubble" data-opt="${esc(o)}" ${font}>${esc(o)}</button>`).join('')}</div>`;
  } else if (s.type === 'build') {
    html = `<p class="co-kicker">Build the sound</p>
      <p class="co-prompt co-sum" ${font}>${esc(s.a)} <span>+</span> ◌${esc(s.b)} <span>=</span> ?</p>
      <div class="co-bubbles">${s.options.map((o) => `<button class="co-bubble" data-opt="${esc(o)}" ${font}>${esc(o)}</button>`).join('')}</div>`;
  } else if (s.type === 'read') {
    html = `<p class="co-kicker">Read a real word</p>
      <div class="co-big word" ${font}>${esc(s.word)}</div>
      <p class="co-prompt">${s.byMeaning ? 'What does it mean? Sound it out letter by letter.' : 'How do you read it?'} ${say(s.word)}</p>
      <div class="co-options">${s.options.map((o) => `<button class="r-opt" data-opt="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
  } else if (s.type === 'match') {
    run.matched = new Set();
    const left = shuffle(s.pairs.map((p) => p[0]));
    const right = shuffle(s.pairs.map((p) => p[1]));
    html = `<p class="co-kicker">Match the pairs</p><p class="co-prompt">Tap a letter, then its sound.</p>
      <div class="co-match"><div>${left.map((l) => `<button class="co-tile" data-l="${esc(l)}" ${font}>${esc(l)}</button>`).join('')}</div>
      <div>${right.map((r) => `<button class="co-tile snd" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div></div>`;
  }
  const box = $('co-step');
  box.innerHTML = html;
  box.classList.remove('enter');
  void box.offsetWidth;
  box.classList.add('enter');
}

function onStepClick(e) {
  if (!run) return;
  const s = run.steps[run.i];
  if (e.target.closest('[data-next]')) return next();
  const opt = e.target.closest('[data-opt]');
  if (opt && !opt.disabled && s.answer !== undefined) return choose(opt, s);
  if (s.type === 'match') return matchClick(e, s);
}

function record(ok, char) {
  run.total++;
  trackAnswer(ok);
  if (ok) {
    run.correct++;
    run.combo++;
    play(run.combo >= 3 && run.combo % 3 === 0 ? 'combo' : 'right');
  } else {
    run.combo = 0;
    play('wrong');
  }
  if (char) {
    const m = P.letters[char] || { ok: 0, n: 0 };
    P.letters[char] = { ok: m.ok + (ok ? 1 : 0), n: m.n + 1 };
  }
}

function choose(btn, s) {
  const ok = btn.dataset.opt === s.answer;
  record(ok, s.char);
  document.querySelectorAll('#co-step [data-opt]').forEach((b) => {
    b.disabled = true;
    if (b.dataset.opt === s.answer) b.classList.add('right');
  });
  if (!ok) btn.classList.add('wrong');
  else btn.classList.add('pop');
  if (s.type === 'read' && ok) C.learn.add([s.word]);
  setTimeout(next, ok ? 650 : 1300);
}

function matchClick(e, s) {
  const l = e.target.closest('[data-l]');
  const r = e.target.closest('[data-r]');
  if (l && !l.classList.contains('gone')) {
    document.querySelectorAll('#co-step [data-l]').forEach((b) => b.classList.remove('sel'));
    l.classList.add('sel');
    run.matchSel = l.dataset.l;
    return;
  }
  if (r && run.matchSel && !r.classList.contains('gone')) {
    const pair = s.pairs.find((p) => p[0] === run.matchSel);
    const ok = pair && pair[1] === r.dataset.r;
    const lBtn = [...document.querySelectorAll('#co-step [data-l]')].find((b) => b.dataset.l === run.matchSel);
    record(ok, null);
    if (ok) {
      lBtn.classList.add('gone');
      r.classList.add('gone');
      run.matched.add(run.matchSel);
      run.matchSel = null;
      if (run.matched.size === s.pairs.length) setTimeout(next, 500);
    } else {
      r.classList.add('shake');
      setTimeout(() => r.classList.remove('shake'), 400);
    }
  }
}

function next() {
  run.i++;
  renderStep();
}

function finishLesson() {
  const res = lessonResult(run.correct, run.total);
  const i = run.index;
  const days = courseDays(C.cfg.id);
  P.stars[i] = Math.max(P.stars[i] || 0, res.stars);
  let unlocked = false;
  if (res.passed && i === P.lesson) {
    P.lesson = i + 1;
    unlocked = true;
    if (P.lesson >= days) P.done = localDateKey();
  }
  saveP();
  const notes = res.passed ? C.recordPlay('course', { ok: true }) : [];
  play(res.passed ? 'done' : 'wrong');
  const finished = res.passed && P.done && unlocked;
  $('co-bar').style.width = '100%';
  $('co-combo').textContent = '';
  $('co-step').innerHTML = `
    <div class="co-finish ${finished ? 'confetti' : ''}">
      <div class="co-stars-big">${'★'.repeat(res.stars)}${'☆'.repeat(3 - res.stars)}</div>
      <h2>${finished ? `You can read ${esc(C.cfg.name)} letters! 🎉` : res.passed ? 'Lesson complete!' : 'Good practice!'}</h2>
      <p>You got <b>${run.correct}</b> of <b>${run.total}</b> right${res.passed ? '.' : '. Get 7 out of 10 right to unlock the next lesson. Try again whenever you like.'}</p>
      ${notes.length ? `<p class="badge-earned">${notes.map(esc).join('<br>')}</p>` : ''}
      ${finished ? '<p>You have finished the Script Course. Now try the games: every word you find shows its meaning and how to say it.</p>' : unlocked ? '<p class="muted">Tip: come back tomorrow for the next lesson. Spreading practice over days helps letters stick.</p>' : ''}
      <div class="co-finish-btns">
        ${finished ? '<a class="primary big" href="#guess">Play Guess the Word ▶</a>' : res.passed && P.lesson < days ? `<button class="primary big" data-lesson-next="${P.lesson}">Next lesson ▶</button>` : `<button class="primary big" data-retry="${i}">Try again</button>`}
        <button class="secondary big-sec" data-back>Back to lessons</button>
      </div>
    </div>`;
  $('co-step').querySelector('[data-back]').onclick = showMap;
  const nx = $('co-step').querySelector('[data-lesson-next]');
  if (nx) nx.onclick = () => startLesson(Number(nx.dataset.lessonNext));
  const rt = $('co-step').querySelector('[data-retry]');
  if (rt) rt.onclick = () => startLesson(Number(rt.dataset.retry));
  if (finished) toast('🎓 Script Course complete!', 3000);
}

function help() {
  showHelp('Script Course', `
    <p>Learn to read ${esc(C.cfg.name)} from zero, in about <b>${courseDays(C.cfg.id)} short lessons</b>.</p>
    <ul class="help-list">
      <li><b>Meet</b> each letter with its sound and a real word. Tap 🔊 to hear it.</li>
      <li><b>Pop</b> the right letter for a sound. Get 3 in a row for a combo!</li>
      <li><b>Match</b> letters with their sounds, and <b>build</b> syllables from letters and vowel signs.</li>
      <li><b>Read</b> real words at the end of the course.</li>
      <li>Letters you find hard come back in later lessons. Get 7 out of 10 right to unlock the next lesson.</li>
    </ul>
    <p class="muted">One lesson a day is a good pace, because short daily practice helps memory. But you can go faster if you like.</p>`);
}
