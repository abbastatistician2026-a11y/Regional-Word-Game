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
    $('btn-google').addEventListener('click', () => toast('Sign-in turns on when the app is published. Your progress is safe on this phone.', 3500));
    $('btn-email').addEventListener('click', () => toast('Sign-in turns on when the app is published. Your progress is safe on this phone.', 3500));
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
  bindEmail();
  $('btn-manage').addEventListener('click', () => {
    $('del-confirm').value = '';
    $('btn-delete-cloud').disabled = true;
    $('dlg-manage').showModal();
  });
  $('del-confirm').addEventListener('input', (e) => { $('btn-delete-cloud').disabled = e.target.value.trim().toUpperCase() !== 'DELETE'; });
  $('btn-delete-cloud').addEventListener('click', async () => {
    if ($('del-confirm').value.trim().toUpperCase() !== 'DELETE') return;
    $('dlg-manage').close();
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

// ---------- Email sign-in ----------
const EMAIL_ERRORS = {
  'auth/invalid-credential': 'That email or password is not right.',
  'auth/wrong-password': 'That email or password is not right.',
  'auth/user-not-found': 'No account with this email yet. Tap "Create an account".',
  'auth/email-already-in-use': 'This email already has an account. Sign in instead.',
  'auth/weak-password': 'Please use at least 6 characters.',
  'auth/invalid-email': 'Please check the email address.',
  'auth/too-many-requests': 'Too many tries. Please wait a few minutes.',
  'auth/network-request-failed': 'No internet connection. Please try again.',
  'auth/operation-not-allowed': 'Email sign-in is not switched on yet.',
};

function bindEmail() {
  let create = false;
  const paint = () => {
    $('em-title').textContent = create ? 'Create an account' : 'Sign in with email';
    $('em-go').textContent = create ? 'Create account' : 'Sign in';
    $('em-switch').textContent = create ? 'Already have an account? Sign in' : 'New here? Create an account';
    $('em-pass').autocomplete = create ? 'new-password' : 'current-password';
    $('em-forgot').hidden = create;
    $('em-msg').textContent = '';
  };
  $('btn-email').addEventListener('click', () => { create = false; paint(); $('dlg-email').showModal(); });
  $('em-switch').addEventListener('click', () => { create = !create; paint(); });
  $('em-forgot').addEventListener('click', async () => {
    const email = $('em-email').value.trim();
    if (!email) { $('em-msg').textContent = 'Type your email first, then tap "Forgot password?".'; return; }
    try {
      await sync.resetPassword(email);
      $('em-msg').textContent = 'If this email has an account, a reset link is on its way. Check your inbox.';
    } catch (e) {
      $('em-msg').textContent = EMAIL_ERRORS[e && e.code] || 'Could not send the email. Please try again.';
    }
  });
  $('em-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('em-email').value.trim();
    const password = $('em-pass').value;
    if (!/^\S+@\S+\.\S+$/.test(email)) { $('em-msg').textContent = EMAIL_ERRORS['auth/invalid-email']; return; }
    if (password.length < 6) { $('em-msg').textContent = EMAIL_ERRORS['auth/weak-password']; return; }
    $('em-go').disabled = true;
    try {
      const name = (JSON.parse(localStorage.getItem('rwg:settings') || '{}').name || '').trim();
      await sync.signInEmail({ email, password, create, name });
      $('dlg-email').close();
      $('em-pass').value = '';
      toast(create ? 'Account created. We sent you an email to confirm it.' : 'Signed in', 3000);
    } catch (err) {
      $('em-msg').textContent = EMAIL_ERRORS[err && err.code] || 'Sign-in did not work. Please try again.';
    } finally {
      $('em-go').disabled = false;
    }
  });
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
