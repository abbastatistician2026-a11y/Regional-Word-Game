// "My Progress": the player's own learning data, shown with simple charts and plain English.
// Every number is an estimate shown with a likely range; nothing is promised.
import { $, store, esc, wordRow, showHelp } from '../ui.js';
import { localDateKey } from '../engine.js';
import { getAnalytics } from '../analytics.js';
import {
  lastDays, movingAverage, linearTrend, median, memorySummary, dailyRates, project, stageFor, insights,
} from '../stats-model.js';
import { bars, dots, fan, ring } from '../charts.js';
import { courseDays } from '../course-data.js';

let C = null;
let paceGame = 'guess';
let bound = false;

export default {
  id: 'insights',
  name: 'My Progress',
  notPlay: true, // looking at charts does not count as playing time
  mount(ctx) {
    C = ctx;
    if (!bound) bind();
    render();
  },
  unmount() { C = null; },
  help,
  stats: help,
};

function bind() {
  bound = true;
  $('in-pace-games').addEventListener('click', (e) => {
    const b = e.target.closest('[data-game]');
    if (!b) return;
    paceGame = b.dataset.game;
    renderPace(getAnalytics());
  });
  for (const id of ['sim-min', 'sim-days']) $(id).addEventListener('input', () => renderSim());
}

function memoryNow() {
  const mem = store.get(`rwg:${C.cfg.id}:memory`, {});
  return memorySummary(mem, Date.now() / 86400000);
}

function render() {
  const a = getAnalytics();
  const today = localDateKey();
  const mem = memoryNow();
  const stage = stageFor(mem.expected);
  const days = Object.values(a.days);
  const totalMin = days.reduce((s, d) => s + d.ms, 0) / 60000;
  const playedDays = days.filter((d) => d.ms >= 30000).length;

  // Summary
  const course = store.get(`rwg:${C.cfg.id}:course`, {});
  const nDays = courseDays(C.cfg.id);
  const courseLine = !nDays ? '' : course.done ? '✅ Script course complete'
    : `📖 Script course: ${course.lesson || 0} of ${nDays} lessons done`;
  $('in-summary').innerHTML = `
    <div class="in-stage"><span class="in-stage-name">${esc(stage.name)}</span><span class="muted">${esc(C.cfg.name)} · our own learning stages</span></div>
    <p class="in-big">About <b>${Math.round(mem.expected)}</b> words remembered</p>
    <p class="muted">Likely between ${mem.low} and ${mem.high}, out of ${mem.met} words you have met.</p>
    ${stage.next ? `<div class="in-bar"><span style="width:${Math.min(100, (mem.expected / stage.next.min) * 100)}%"></span></div><p class="muted small">About ${stage.toNext} more remembered words to reach “${esc(stage.next.name)}”.</p>` : ''}
    <div class="in-mini">
      <div><b>${Math.round(totalMin)}</b><span>minutes played</span></div>
      <div><b>${playedDays}</b><span>days played</span></div>
      <div><b>${C.streak()}</b><span>day streak</span></div>
    </div>
    ${courseLine ? `<p class="in-course">${courseLine}</p>` : ''}`;

  // Insight cards
  const cards = insights({ days: a.days, todayKey: today, levelTimes: a.levelTimes, sessions: a.sessions, memory: mem.met ? mem : null });
  $('in-cards').innerHTML = cards.map((c) => `<div class="in-card"><span class="in-ico">${c.icon}</span><div><b>${esc(c.title)}</b><p>${esc(c.text)}</p></div></div>`).join('');

  // Practice time, last 14 days
  const d14 = lastDays(a.days, today, 14);
  const mins = d14.map((d) => d.minutes);
  $('in-time').innerHTML = bars(d14.map((d) => ({ label: d.label.split(' ')[0], value: d.minutes })), { avg: movingAverage(mins, 7), unit: 'm', label: 'Minutes played each day' });
  const week = mins.slice(-7).reduce((s, m) => s + m, 0);
  const prev = mins.slice(0, 7).reduce((s, m) => s + m, 0);
  $('in-time-note').textContent = week + prev < 1 ? 'Play a little and your daily practice time will show here.'
    : `This week: about ${Math.round(week)} minutes${prev > 0 ? `, compared with about ${Math.round(prev)} the week before` : ''}. The line shows your 7-day average.`;

  renderPace(a);

  // Memory
  const b = mem.buckets;
  $('in-memory').innerHTML = mem.met ? ring([
    { value: b.strong, label: 'Strong', color: 'var(--correct)' },
    { value: b.fading, label: 'Fading', color: 'var(--present)' },
    { value: b.weak, label: 'Needs practice', color: 'var(--absent)' },
  ], { centre: String(mem.met), sub: 'words met', label: 'How well you remember your words' }) : '<p class="muted">Find words in any game and they will appear here.</p>';
  $('in-review').innerHTML = mem.toReview.length
    ? `<p class="muted small">Words to review soon:</p>${mem.toReview.slice(0, 5).map((w) => wordRow(C.learn.info(w))).join('')}` : '';

  renderSim();
}

function renderPace(a) {
  document.querySelectorAll('#in-pace-games [data-game]').forEach((b) => b.classList.toggle('active', b.dataset.game === paceGame));
  const t = a.levelTimes[paceGame] || [];
  if (t.length < 4) {
    $('in-pace').innerHTML = '';
    $('in-pace-note').textContent = `Finish ${4 - t.length} more level${4 - t.length === 1 ? '' : 's'} of this game to see your speed.`;
    return;
  }
  const trend = linearTrend(t.map((_, i) => i), t);
  $('in-pace').innerHTML = dots(t, trend, { label: 'Seconds per level' });
  let note = `A typical level takes you about ${Math.round(median(t))} seconds.`;
  if (trend && trend.high < 0) note += ' The line slopes down: you are getting quicker.';
  else if (trend && trend.low > 0) note += ' The line slopes up: levels are getting longer as you go, which is normal.';
  else note += ' Your speed has stayed fairly steady so far.';
  $('in-pace-note').textContent = note;
}

function renderSim() {
  if (!C) return;
  const minutes = Number($('sim-min').value);
  const days = Number($('sim-days').value);
  $('sim-min-v').textContent = `${minutes} min a day`;
  $('sim-days-v').textContent = `${days} days`;
  const a = getAnalytics();
  const mem = memoryNow();
  const pool = C.entries.length;
  const rates = dailyRates(a.days);
  const pts = project({ rates, minutesPerDay: minutes, days, metNow: mem.met, rememberedNow: mem.expected, poolSize: pool });
  const end = pts[pts.length - 1];
  $('in-sim').innerHTML = fan(pts, { start: Math.round(mem.expected), label: 'Possible words remembered' });
  const basis = rates.length >= 3 ? 'based on how quickly you have learned so far' : 'based on a cautious starting guess, until we have a few days of your own data';
  $('in-sim-note').innerHTML = `If you play about <b>${minutes} minutes a day</b> for <b>${days} days</b>, you might remember around <b>${end.mid}</b> words, likely somewhere between <b>${end.low}</b> and <b>${end.high}</b>. This is ${basis}. The app currently has ${pool} ${esc(C.cfg.name)} words, so the line levels off as you meet most of them. It is an estimate, not a promise: real results depend on many things.`;
}

function help() {
  showHelp('How we estimate your progress', `
    <p>These numbers come from your own play, on this phone. They are <b>estimates</b>, so we always show a likely range, never an exact promise.</p>
    <ul class="help-list">
      <li><b>Time played</b> only counts time when you are actually playing: a game or lesson is open and you have tapped something in the last 30 seconds.</li>
      <li><b>Words remembered</b>: memory of a new word fades over time unless you practise it. This idea, the “forgetting curve”, comes from memory research that started with Hermann Ebbinghaus in 1885. Each time you meet a word again, our model makes that memory a little stronger.</li>
      <li><b>Practice on many days</b>: hundreds of studies suggest that spreading practice over several days helps people remember more than one long session (for example, a large review by Cepeda and colleagues in 2006). That is why regular short play counts for a lot here.</li>
      <li><b>“What if” chart</b>: we replay your own learning speed many times with small random changes, and show the middle of the results with a shaded likely range.</li>
      <li><b>Stages</b> such as “Explorer” or “Foundation” are this app's own simple labels, not official language levels or certificates.</li>
    </ul>
    <p class="muted">For context: becoming fully fluent in a new language usually takes a long time. For example, the US Foreign Service Institute estimates that languages such as Hindi and Urdu take English speakers around 44 weeks of full-time study. This app helps you build a foundation: reading the script and everyday words.</p>`);
}
