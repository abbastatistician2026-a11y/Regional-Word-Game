// Google sign-in and cloud save use Firebase (free plan is enough).
// Leave this as null to turn cloud save off: the game then works exactly as before.
//
// To turn it on, follow "Google sign-in and cloud save" in README.md, then replace
// null with the config object Firebase gives you, for example:
//
// export default {
//   apiKey: 'AIza...',
//   authDomain: 'your-project.firebaseapp.com',
//   projectId: 'your-project',
//   appId: '1:1234567890:web:abcdef',
// };
//
// These values are not secret: they identify your project. Your data is protected
// by the rules in firestore.rules.
export default null;
