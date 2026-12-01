// Google sign-in and cloud save use Firebase (free plan is enough).
// Set this to null to turn cloud save off: the game then works on the phone only.
// Setup steps: docs/CLOUD-SETUP.md.
//
// These values are not secret: they identify your project. Your data is protected by the
// rules in firestore.rules and by App Check.
export default {
  // From Firebase → Project settings → General → Your apps → Web app → "SDK setup and configuration" → Config.
  // Replace all six values with the ones from your NEW project.
  apiKey: "AIzaSyBY9i9OJ_fpC14XA7o6xWtMDWkklBdalCk",
  authDomain: "wordgameindia.firebaseapp.com",
  projectId: "wordgameindia",
  storageBucket: "wordgameindia.firebasestorage.app",
  messagingSenderId: "688739027457",
  appId: "1:688739027457:web:9e7d7d839c02f0643d8e00",

  // App Check: the reCAPTCHA Enterprise SITE key (starts with "6L"), from
  // Google Cloud → Security → reCAPTCHA. Leave '' until you have it; App Check is then off.
  appCheckSiteKey: '',
  // 'enterprise' (recommended by Firebase) or 'v3' (a classic reCAPTCHA v3 key).
  appCheckProvider: 'enterprise',
};
