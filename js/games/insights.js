// "My Progress": the player's own learning data, shown with simple charts and plain English.
// Every number is an estimate shown with a likely range; nothing is promised.
import { $, store, esc, wordRow, quickHelp } from '../ui.js';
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
    <div class="in-stage"><span class="in-stage-name">${esc(stage.name)}</span><span class="muted">${esc(C.cfg.name)}</span></div>
    <p class="in-big">About <b>${Math.round(mem.expected)}</b> words remembered</p>
    <p class="muted">Likely ${mem.low}–${mem.high} · ${mem.met} words met</p>
    ${stage.next ? `<div class="in-bar"><span style="width:${Math.min(100, (mem.expected / stage.next.min) * 100)}%"></span></div><p class="muted small">${stage.toNext} more to “${esc(stage.next.name)}”</p>` : ''}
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
  $('in-time-note').textContent = week + prev < 1 ? 'Play a little to see this.'
    : `This week: ${Math.round(week)} min${prev > 0 ? ` · last week: ${Math.round(prev)} min` : ''}`;

  renderPace(a);

  // Memory
  const b = mem.buckets;
  $('in-memory').innerHTML = mem.met ? ring([
    { value: b.strong, label: 'Strong', color: 'var(--correct)' },
    { value: b.fading, label: 'Fading', color: 'var(--present)' },
    { value: b.weak, label: 'Needs practice', color: 'var(--absent)' },
  ], { centre: String(mem.met), sub: 'words met', label: 'How well you remember your words' }) : '<p class="muted">Find some words first.</p>';
  $('in-review').innerHTML = mem.toReview.length
    ? `<p class="muted small">Review soon:</p>${mem.toReview.slice(0, 5).map((w) => wordRow(C.learn.info(w))).join('')}` : '';

  renderSim();
}

function renderPace(a) {
  document.querySelectorAll('#in-pace-games [data-game]').forEach((b) => b.classList.toggle('active', b.dataset.game === paceGame));
  const t = a.levelTimes[paceGame] || [];
  if (t.length < 4) {
    $('in-pace').innerHTML = '';
    $('in-pace-note').textContent = `${4 - t.length} more level${4 - t.length === 1 ? '' : 's'} to see this.`;
    return;
  }
  const trend = linearTrend(t.map((_, i) => i), t);
  $('in-pace').innerHTML = dots(t, trend, { label: 'Seconds per level' });
  let note = `Typical level: about ${Math.round(median(t))} s`;
  if (trend && trend.high < 0) note += ' · getting quicker ⚡';
  else if (trend && trend.low > 0) note += ' · levels getting longer';
  else note += ' · steady';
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
  $('in-sim-note').innerHTML = `About <b>${end.mid}</b> words remembered after ${days} days <span class="muted">(likely ${end.low}–${end.high})</span>`;
}

function help() {
  quickHelp('My Progress', [['📊', 'Built from your own play'], ['〰️', 'Shaded area = likely range'], ['📄', 'Estimates only. Details in Terms']]);
}
