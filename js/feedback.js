// Asks for a star rating and optional comments after the player has finished a few puzzles.
// Where it is sent is set in js/app-config.js.
import APP from './app-config.js';
import { $, store, toast } from './ui.js';
import { submitFeedbackToCloud } from './cloud-ui.js';

const TAGS_LOW = ['Too hard', 'Too easy', 'Wrong or odd words', 'Confusing', 'Bugs or slow', 'Need more languages'];
const TAGS_HIGH = ['Fun to play', 'Helps me learn', 'Good design', 'More levels please', 'More games please', 'More languages'];
const PROMPTS = {
  1: 'Sorry to hear that. What went wrong?',
  2: 'What should we fix first?',
  3: 'What would make it better?',
  4: 'Great! What do you like, and what could be better?',
  5: 'Wonderful! What do you like most?',
};

let rating = 0;
let tags = new Set();
let context = {};

/** Should we ask now? `finished` = total puzzles finished in all games. */
export function shouldAskFeedback(settings) {
  const fb = settings.feedback || {};
  const finished = settings.finished || 0;
  if (fb.sent || finished < APP.feedbackAfter) return false;
  if (fb.later) return finished >= fb.later + APP.feedbackRemindAfter && !fb.remindedOnce;
  return true;
}

export function openFeedback(settings, saveSettings, ctx) {
  context = ctx;
  rating = 0;
  tags = new Set();
  $('fb-count').textContent = settings.finished || APP.feedbackAfter;
  $('fb-ask').hidden = false;
  $('fb-thanks').hidden = true;
  $('fb-more').hidden = true;
  $('fb-text').value = '';
  $('fb-stars').innerHTML = [1, 2, 3, 4, 5].map((n) => `<button role="radio" aria-checked="false" aria-label="${n} star${n > 1 ? 's' : ''}" data-n="${n}"><svg><use href="#i-star"/></svg></button>`).join('');
  const fb = settings.feedback || {};
  if (fb.later) fb.remindedOnce = true;
  settings.feedback = fb;
  saveSettings();

  $('fb-stars').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    rating = Number(b.dataset.n);
    $('fb-stars').querySelectorAll('button').forEach((x) => {
      const on = Number(x.dataset.n) <= rating;
      x.classList.toggle('on', on);
      x.setAttribute('aria-checked', String(Number(x.dataset.n) === rating));
    });
    $('fb-q').textContent = PROMPTS[rating];
    tags = new Set();
    $('fb-tags').innerHTML = (rating >= 4 ? TAGS_HIGH : TAGS_LOW).map((t) => `<button class="chip-btn" data-tag="${t}">${t}</button>`).join('');
    $('fb-more').hidden = false;
  };
  $('fb-tags').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const t = b.dataset.tag;
    if (tags.has(t)) tags.delete(t);
    else tags.add(t);
    b.classList.toggle('active', tags.has(t));
  };
  $('fb-later').onclick = () => {
    if (!fb.later) fb.later = settings.finished || 0;
    settings.feedback = fb;
    saveSettings();
    $('dlg-feedback').close();
  };
  $('fb-send').onclick = async () => {
    const entry = {
      rating,
      tags: [...tags],
      comment: $('fb-text').value.trim().slice(0, 1000),
      language: context.language || '',
      finished: settings.finished || 0,
      app: `${APP.name} web`,
      date: new Date().toISOString().slice(0, 10),
    };
    $('fb-send').disabled = true;
    const where = await send(entry);
    $('fb-send').disabled = false;
    settings.feedback = { ...fb, sent: true, rating };
    saveSettings();
    $('fb-ask').hidden = true;
    $('fb-thanks').hidden = false;
    $('fb-thanks-text').textContent = where === 'email'
      ? 'Your email app has opened with your feedback. Please press send there.'
      : 'Your feedback helps us make the game better.';
    $('fb-share').hidden = rating < 4;
  };
  $('fb-share').onclick = async () => {
    const text = `I'm enjoying ${APP.name}: free word games in Hindi, Kannada, Tamil, Urdu and English. Try it: ${location.origin}${location.pathname}`;
    if (navigator.share) {
      try { await navigator.share({ text }); } catch { /* cancelled */ }
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    }
  };
  $('dlg-feedback').showModal();
}

/** Returns 'cloud', 'email' or 'local'. Always keeps a copy on the phone. */
async function send(entry) {
  const saved = store.get('rwg:feedback', []);
  store.set('rwg:feedback', [...saved, entry].slice(-10));
  try {
    if (await submitFeedbackToCloud(entry)) return 'cloud';
  } catch {
    toast('Could not send just now. Your feedback is saved on this phone.');
  }
  if (APP.feedbackEmail) {
    const body = `Rating: ${'★'.repeat(entry.rating)}${'☆'.repeat(5 - entry.rating)} (${entry.rating}/5)\nLanguage: ${entry.language}\nPuzzles finished: ${entry.finished}\nTags: ${entry.tags.join(', ') || '-'}\n\n${entry.comment}`;
    location.href = `mailto:${APP.feedbackEmail}?subject=${encodeURIComponent(`${APP.name} feedback (${entry.rating}/5)`)}&body=${encodeURIComponent(body)}`;
    return 'email';
  }
  return 'local';
}
