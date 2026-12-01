// Google sign-in and cloud save: the buttons in Settings, the home screen prompt,
// and the "which progress to keep?" question. Off unless js/firebase-config.js is filled in.
import { createSync } from './sync.js';
import { $, toast, onStoreChange } from './ui.js';

let sync = null;
let cloudAdapter = null;

/** Store this phone's push address so the reminder sender can reach it. */
export async function savePushSubscription(id, data, merge = false) {
  if (!cloudAdapter || !cloudAdapter.savePushSub) return false;
  await cloudAdapter.savePushSub(id, data, merge);
  return true;
}

export async function deletePushSubscription(id) {
  if (!cloudAdapter || !cloudAdapter.deletePushSub) return false;
  await cloudAdapter.deletePushSub(id);
  return true;
}

/** Anonymous daily totals for research (only if the player turned on "Help research"). */
export async function submitResearchToCloud(row) {
  if (!cloudAdapter || !cloudAdapter.submitResearch) return false;
  await cloudAdapter.submitResearch(row);
  return true;
}

/** Save a feedback entry in the cloud, if cloud is set up. Returns true if sent. */
export async function submitFeedbackToCloud(entry) {
  if (!cloudAdapter || !cloudAdapter.submitFeedback) return false;
  await cloudAdapter.submitFeedback(entry);
  return true;
}

export async function initCloud({ onRemoteChange }) {
  // Automated tests can supply a fake cloud, but only on a local test server.
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  const testAdapter = isLocal ? window.__rwgCloudAdapter : null;
  // Loaded on its own, so a typing mistake in the config only turns cloud save off;
  // the game itself always opens.
  let config = null;
  try {
    config = (await import('./firebase-config.js')).default;
  } catch (e) {
    console.error('Cloud save is off: js/firebase-config.js has a mistake (often a missing comma).', e);
  }
  if (!config && !testAdapter) {
    // Cloud save is not set up yet (no Firebase project): show the account area as a guest.
    $('btn-google').addEventListener('click', () => toast('Google sign-in turns on when the app is published. Your progress is safe on this phone.', 3500));
    return;
  }
  renderUser(null);

  let adapter;
  try {
    adapter = testAdapter || await (await import('./firebase-adapter.js')).createFirebaseAdapter(config);
  } catch {
    // Usually offline on first load. The game still works; sign-in comes back next time.
    $('btn-google').disabled = true;
    $('acct-out').querySelector('.acct-why').textContent = '☁️ Cloud save needs an internet connection. Your progress is safe on this phone.';
    $('home-cloud').hidden = true;
    return;
  }

  cloudAdapter = adapter;
  const wrapped = {
    ...adapter,
    onUser(cb) {
      adapter.onUser((u) => {
        renderUser(u);
        cb(u);
      });
    },
  };
  sync = createSync({ adapter: wrapped, onChange: onRemoteChange, onStatus, askConflict });
  onStoreChange((key) => sync.touched(key));
  sync.start();

  $('btn-google').addEventListener('click', async () => {
    try {
      await sync.signIn();
    } catch {
      toast('Sign-in did not work. Please try again.');
    }
  });
  $('home-cloud').addEventListener('click', () => $('dlg-settings').showModal());
  $('lang-signin').hidden = false;
  $('lang-signin').addEventListener('click', async () => {
    try {
      await sync.signIn();
    } catch {
      toast('Sign-in did not work. Please try again.');
    }
  });
  $('btn-signout').addEventListener('click', async () => {
    await sync.signOut();
    toast('Signed out. Your progress stays on this phone too.');
  });
  $('btn-delete-cloud').addEventListener('click', async () => {
    if (!confirm('Delete your saved progress from the cloud and sign out? Progress on this phone is kept.')) return;
    try {
      await sync.deleteCloud();
      toast('Your cloud data was deleted');
    } catch {
      toast('Could not delete right now. Please check your connection and try again.');
    }
  });
  // Save straight away when the app is closed or goes to the background, or comes back online.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && sync.user) sync.pushNow();
  });
  window.addEventListener('online', () => sync.user && sync.pushNow());
}

function renderUser(u) {
  // Let the app use the Google name as the player's name (and show it in the menu).
  window.dispatchEvent(new CustomEvent('rwg:user', { detail: u ? { name: u.name || '', email: u.email || '' } : null }));
  if (u) $('lang-signin').hidden = true;
  $('acct-out').hidden = !!u;
  $('acct-in').hidden = !u;
  const chip = $('home-cloud');
  chip.hidden = false;
  chip.classList.toggle('in', !!u);
  if (u) {
    $('acct-name').textContent = u.name || 'Signed in';
    $('acct-email').textContent = u.email || '';
    $('acct-photo').src = u.photo || '';
    const first = (u.name || '').split(' ')[0];
    chip.textContent = `☁️ Saved to Google${first ? ` · ${first}` : ''}`;
  } else {
    chip.textContent = '☁️ Sign in to save progress';
  }
}

function onStatus(state) {
  const el = $('acct-status');
  el.classList.toggle('error', state === 'error');
  el.textContent = {
    pending: '☁️ Saving soon…',
    saving: '☁️ Saving…',
    saved: `☁️ All progress saved · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    error: '⚠️ Could not reach the cloud. Your progress is safe on this phone and will be saved when you are back online.',
    'signed-out': '',
  }[state] ?? '';
}

function askConflict({ local, cloud }) {
  const text = (s) => `${s.levels} level${s.levels === 1 ? '' : 's'} completed · best streak ${s.bestStreak} day${s.bestStreak === 1 ? '' : 's'}`;
  $('pick-local-sum').textContent = text(local);
  $('pick-cloud-sum').textContent = text(cloud);
  const dlg = $('dlg-conflict');
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  return new Promise((resolve) => {
    const pick = (choice) => () => {
      $('pick-local').onclick = $('pick-cloud').onclick = null;
      dlg.close();
      resolve(choice);
    };
    $('pick-local').onclick = pick('local');
    $('pick-cloud').onclick = pick('cloud');
    dlg.addEventListener('cancel', (e) => e.preventDefault());
    dlg.showModal();
  });
}
