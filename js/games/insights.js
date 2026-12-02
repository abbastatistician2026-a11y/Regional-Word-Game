// "My Progress": the player's own learning data, shown with simple charts and plain English.
// Every number is an estimate shown with a likely range; nothing is promised.
import { $, store, esc, wordRow, quickHelp } from '../ui.js';
import { localDateKey } from '../engine.js';
import { getAnalytics } from '../analytics.js';
import {
  lastDays, linearTrend, median, memorySummary, dailyRates, project, stageFor, insights,
} from '../stats-model.js';
import { bars } from '../charts.js';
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
    <div class="in-stage"><span class="muted">${esc(C.cfg.name)}</span></div>
    ${mem.met ? `<p class="in-big">You remember about <b>${Math.round(mem.expected)}</b> words</p>
    <p class="muted">Somewhere between ${mem.low} and ${mem.high} · you have seen ${mem.met} words so far</p>`
    : '<p class="in-big">Find words in any game to start counting</p>'}
    ${stage.next ? `<div class="in-bar"><span style="width:${Math.min(100, (mem.expected / stage.next.min) * 100)}%"></span></div><p class="muted small">Next goal: remember ${stage.next.min} words (${stage.toNext} to go)</p>` : ''}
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
  $('in-time').innerHTML = bars(d14.map((d) => ({ label: d.label.split(' ')[0], value: d.minutes })), { unit: ' min', label: 'Minutes played each day' });
  const week = mins.slice(-7).reduce((s, m) => s + m, 0);
  const prev = mins.slice(0, 7).reduce((s, m) => s + m, 0);
  $('in-time-note').textContent = week + prev < 1 ? 'Play a little to see this.'
    : `This week you played ${Math.round(week)} minutes${prev > 0 ? `, last week ${Math.round(prev)} minutes` : ''}.`;

  renderPace(a);

  // Memory
  const b = mem.buckets;
  $('in-memory').innerHTML = mem.met ? simpleBars([
    { label: 'You know these well', value: b.strong, cls: 'good' },
    { label: 'Starting to forget', value: b.fading, cls: 'mid' },
    { label: 'Practise these again', value: b.weak, cls: 'low' },
  ], 'words') : '<p class="muted">Find some words first.</p>';
  $('in-review').innerHTML = mem.toReview.length
    ? `<p class="muted small">Review soon:</p>${mem.toReview.slice(0, 5).map((w) => wordRow(C.learn.info(w))).join('')}` : '';

  renderSim();
}

function renderPace(a) {
  document.querySelectorAll('#in-pace-games [data-game]').forEach((b) => b.classList.toggle('active', b.dataset.game === paceGame));
  const t = a.levelTimes[paceGame] || [];
  if (t.length < 4) {
    $('in-pace').innerHTML = '';
    $('in-pace-note').textContent = `Play ${4 - t.length} more level${4 - t.length === 1 ? '' : 's'} to see this.`;
    return;
  }
  // Compare the typical time of the first half of the levels with the second half.
  const half = Math.floor(t.length / 2);
  const before = Math.round(median(t.slice(0, half)));
  const now = Math.round(median(t.slice(half)));
  $('in-pace').innerHTML = simpleBars([
    { label: 'Your earlier levels', value: before, cls: 'mid' },
    { label: 'Your recent levels', value: now, cls: 'good' },
  ], 'seconds each');
  // Only say "quicker" or "slower" when the change is clear, not just one lucky level.
  const trend = linearTrend(t.map((_, i) => i), t);
  $('in-pace-note').textContent = trend && trend.high < 0 ? 'You are getting quicker. Well done! ⚡'
    : trend && trend.low > 0 ? 'Your levels are taking a bit longer. They are getting harder too.'
      : 'Your speed is steady.';
}

/** Plain horizontal bars with the number written on each one. */
function simpleBars(rows, unit) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return `<div class="sbars">${rows.map((r) => `<div class="sbar ${r.cls || ''}"><span class="sbar-label">${esc(r.label)}</span>
    <b class="sbar-val">${r.value} <small>${esc(unit)}</small></b>
    <span class="sbar-track"><span class="sbar-fill" style="width:${Math.max(3, Math.round((r.value / max) * 100))}%"></span></span></div>`).join('')}</div>`;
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
  const now = Math.round(mem.expected);
  $('in-sim').innerHTML = simpleBars([
    { label: 'Today', value: now, cls: 'mid' },
    { label: `After ${days} days`, value: end.mid, cls: 'good' },
  ], 'words');
  $('in-sim-note').innerHTML = `If you play <b>${minutes} minutes a day</b> for <b>${days} days</b>, you could remember about <b>${end.mid}</b> words <span class="muted">(probably between ${end.low} and ${end.high})</span>.`;
}

function help() {
  quickHelp('My Progress', [['📊', 'Made from your own play'], ['🌱', 'Numbers are good guesses, not exact'], ['📄', 'How we work them out: Terms']]);
}
