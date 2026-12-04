// Connects the sync engine (js/sync.js) to Firebase Authentication (Google sign-in)
// and Cloud Firestore. The Firebase SDK is loaded from Google's CDN only when cloud
// save is turned on in js/firebase-config.js, so players who never sign in download nothing extra.
const VERSION = '11.10.0';
const CDN = `https://www.gstatic.com/firebasejs/${VERSION}`;

export async function createFirebaseAdapter(config) {
  const [appMod, authMod, fsMod, fnMod] = await Promise.all([
    import(`${CDN}/firebase-app.js`),
    import(`${CDN}/firebase-auth.js`),
    import(`${CDN}/firebase-firestore.js`),
    import(`${CDN}/firebase-functions.js`),
  ]);
  const { initializeApp } = appMod;
  const {
    getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
    signOut, onAuthStateChanged, deleteUser,
    signInWithCustomToken, setPersistence, browserLocalPersistence,
  } = authMod;
  const { getFunctions, httpsCallable } = fnMod;
  const { getFirestore, doc, getDoc, setDoc, deleteDoc, onSnapshot, collection, addDoc, serverTimestamp } = fsMod;

  // Settings that are ours, not Firebase's, are taken out before Firebase sees the config.
  const { appCheckSiteKey, appCheckProvider, ...firebaseConfig } = config;
  const app = initializeApp(firebaseConfig);
  // App Check proves each request comes from this app, so Firestore can be set to "Enforce".
  // It must start before Firestore is used. Without a site key it stays off.
  if (appCheckSiteKey) {
    const ac = await import(`${CDN}/firebase-app-check.js`);
    // On a computer running the app locally, Firebase prints a debug token in the console;
    // add it in Firebase → App Check → Apps → ⋮ → Manage debug tokens to test with enforcement on.
    if (['localhost', '127.0.0.1'].includes(location.hostname)) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    const Provider = appCheckProvider === 'v3' ? ac.ReCaptchaV3Provider : ac.ReCaptchaEnterpriseProvider;
    const appCheck = ac.initializeAppCheck(app, { provider: new Provider(appCheckSiteKey), isTokenAutoRefreshEnabled: true });
    // Say plainly in the console whether App Check works, and why not (see docs/CLOUD-SETUP.md, Step 7).
    ac.getToken(appCheck).then((r) => {
      if (r && r.error) console.warn('App Check is NOT working:', r.error.message || r.error);
      else console.info('App Check: token OK');
    }).catch((e) => console.warn('App Check is NOT working:', e && e.message ? e.message : e));
  }
  const auth = getAuth(app);
  // Stay signed in on this phone (also after closing the app) until the player signs out.
  setPersistence(auth, browserLocalPersistence).catch(() => {});
  const fns = getFunctions(app, 'asia-south1');
  const db = getFirestore(app);
  getRedirectResult(auth).catch(() => {});
  const ref = (uid) => doc(db, 'players', uid);

  return {
    onUser(cb) {
      onAuthStateChanged(auth, (u) => cb(u ? {
        uid: u.uid, name: u.displayName || '', email: u.email || '', photo: u.photoURL || '',
      } : null));
    },
    async signIn() {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        await signInWithPopup(auth, provider);
      } catch (e) {
        const code = e && e.code;
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
        if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
          await signInWithRedirect(auth, provider);
          return;
        }
        throw e;
      }
    },
    /** Email sign-in with a 6-digit code: send the code, then check it (a new email makes an account). */
    async sendEmailCode(email) {
      await httpsCallable(fns, 'sendLoginCode')({ email });
    },
    async verifyEmailCode(email, code) {
      const res = await httpsCallable(fns, 'verifyLoginCode')({ email, code });
      await signInWithCustomToken(auth, res.data.token);
    },
    signOut: () => signOut(auth),
    async load(uid) {
      const snap = await getDoc(ref(uid));
      return snap.exists() ? snap.data() : null;
    },
    save(uid, data) {
      return setDoc(ref(uid), { data: data.data, times: data.times, updatedAt: Date.now() });
    },
    watch(uid, cb) {
      return onSnapshot(ref(uid), (snap) => {
        if (snap.exists() && !snap.metadata.hasPendingWrites) cb(snap.data());
      }, () => {});
    },
    /** Anonymous daily learning totals, only from players who opted in. Doc ID = install + day. */
    submitResearch(row) {
      return setDoc(doc(db, 'research', `${row.install}_${row.day}`), { ...row, createdAt: serverTimestamp() });
    },
    /** Push addresses for reminders. Only the sender (with admin rights) can read them. */
    savePushSub(id, data, merge) {
      return setDoc(doc(db, 'pushSubs', id), { ...data, updatedAt: serverTimestamp() }, { merge });
    },
    deletePushSub(id) {
      return deleteDoc(doc(db, 'pushSubs', id));
    },
    /** Ratings and comments go to the "feedback" collection (readable only in the Firebase console). */
    submitFeedback(entry) {
      return addDoc(collection(db, 'feedback'), {
        rating: entry.rating,
        tags: entry.tags,
        comment: entry.comment,
        language: entry.language,
        finished: entry.finished,
        app: entry.app,
        createdAt: serverTimestamp(),
      });
    },
    async remove(uid) {
      await deleteDoc(ref(uid));
      try {
        await deleteUser(auth.currentUser); // also removes the sign-in record
      } catch {
        await signOut(auth); // Firebase asks for a recent sign-in to delete the account; data is gone anyway
      }
    },
  };
}
