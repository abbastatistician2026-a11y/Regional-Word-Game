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
  feedbackEmail: '',
  // Ask for a rating after this many finished puzzles (all games together),
  // and if the player taps "Not now", ask once more this many puzzles later.
  feedbackAfter: 5,
  feedbackRemindAfter: 20,
};
