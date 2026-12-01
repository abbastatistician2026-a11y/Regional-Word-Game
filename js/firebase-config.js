// Google sign-in and cloud save use Firebase (free plan is enough).
// Set this to null to turn cloud save off: the game then works on the phone only.
// Setup steps: docs/CLOUD-SETUP.md.
//
// These values are not secret: they identify your project. Your data is protected by the
// rules in firestore.rules and by App Check.
export default {
  // From Firebase → Project settings → General → Your apps → Web app → "SDK setup and configuration" → Config.
  // Replace all six values with the ones from your NEW project.
  apiKey: "AIzaSyCEO4GlmEayLY5UqGPF5PCDkTjvStuNFPw",
  authDomain: "wordgamesindia.firebaseapp.com",
  projectId: "wordgamesindia",
  storageBucket: "wordgamesindia.firebasestorage.app",
  messagingSenderId: "827716365623",
  appId: "1:827716365623:web:36cc8057f109c1a420beb2",
  measurementId: "G-03D6424KWT",

  // App Check: the reCAPTCHA Enterprise SITE key (starts with "6L"), from
  // Google Cloud → Security → reCAPTCHA. Leave '' until you have it; App Check is then off.
  appCheckSiteKey: '6Lej1TsuAAAAAAUd1c0MEsvdHdQZlxOfextkQbZE',
  // 'enterprise' (recommended by Firebase) or 'v3' (a classic reCAPTCHA v3 key).
  appCheckProvider: 'enterprise',
};
