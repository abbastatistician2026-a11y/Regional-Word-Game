// App identity and feedback settings, in one place.
export default {
  name: 'Word Games India',
  shortName: 'Word Games',
  company: 'StatsTech',
  year: 2026,
  // Where player feedback goes. If Firebase is set up (js/firebase-config.js), ratings and
  // comments are saved to the "feedback" collection in Firestore, which you can read in the
  // Firebase console. If not, and an email is given here, the player's email app opens with
  // the feedback filled in. With neither, feedback is only kept on the player's phone.
  feedbackEmail: 'statstech2023@gmail.com',
  // Ask for a rating after this many finished puzzles (all games together),
  // and if the player taps "Not now", ask once more this many puzzles later.
  feedbackAfter: 5,
  // Web Push public key (VAPID) for reminder notifications. Create a key pair with
  // "npx web-push generate-vapid-keys" and paste the PUBLIC key here; the PRIVATE key goes
  // only into the GitHub secret VAPID_PRIVATE_KEY (see PUBLISHING.md). Empty = push off.
  // Note: this is NOT the reCAPTCHA key. That goes in js/firebase-config.js → appCheckSiteKey.
  pushPublicKey: '',
  // Ask about reminders after this many finished puzzles.
  remindersAfter: 2,
  feedbackRemindAfter: 20,
};
