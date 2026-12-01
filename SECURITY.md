# Security

No app is unbreakable, and anyone who promises that is overselling. Word Games India follows standard, strong practice so that the things that matter (players' accounts and data, your keys and your app) are well protected, and an attack on one part cannot spread.

## What protects what

| Risk | Protection |
|---|---|
| Someone reads or changes another player's progress | Firestore rules (`firestore.rules`): a player can only read and write their own document, and only when signed in as that player. Everything else is closed by default. |
| Spam or junk written to the database | Rules accept feedback and reminder entries only in an exact shape and size, and allow nobody to read them back. **Turn on Firebase App Check** (docs/CLOUD-SETUP.md Steps 6–7) so only your real app can write. |
| Malicious code injected into the page (XSS) | A strict **Content Security Policy** on every page: scripts may only come from this site and Google's sign-in service, with no inline scripts, plugins or foreign frames. All text shown from data is escaped before display. |
| Tampered or stolen libraries (supply chain) | The app uses **no third-party libraries at all**. Firebase loads from Google's own servers only when cloud save is on. The reminder sender's two libraries are pinned to major versions and run only in GitHub Actions. |
| Leaked secret keys | No secrets in the code. The Firebase web config is public by design (security comes from the rules). The push private key and service-account key live only in **GitHub encrypted secrets**. |
| Traffic interception | HTTPS everywhere (GitHub Pages "Enforce HTTPS"); push messages are encrypted end-to-end by the Web Push standard. |
| A fake app pretending to be yours | The Play app is signed with your key and linked to your domain through `assetlinks.json`; Play App Signing protects the signing key. |
| Account takeover of StatsTech's own accounts | See the checklist below. In practice this is the most important item. |

## What cannot be prevented (and why it is fine)

- **Players editing their own saved progress** on their own phone (for example, giving themselves level 500). It only affects their own game. If leaderboards are added later, scores must be checked on a server.
- **Copying the game's look or word lists.** Anything shown in a browser can be copied. Your protection is your brand, your Play listing and your trademark, not secrecy.

## Your checklist ☐

- ☐ Turn on **2-step verification** for the Google account (statstech2023@gmail.com), GitHub and the Play Console. Use an authenticator app or passkey, not SMS, if possible.
- ☐ Give the Play Console, Firebase and GitHub **access only to people who need it**.
- ☐ Back up the **Android signing keystore** and its passwords in two safe places (for example, an encrypted USB drive and a password manager). Never commit it to Git.
- ☐ Turn on **Firebase App Check** with enforcement for Firestore.
- ☐ In GitHub → Settings → Branches, **protect the main branch** (require pull requests), so the live site cannot be changed by a single mistaken push.
- ☐ Set a **budget alert** in Google Cloud (Billing → Budgets) if you ever move Firebase to the paid plan, so abuse cannot run up a bill.
- ☐ Review `firestore.rules` whenever you add a new kind of saved data.

## Reporting a problem

Email statstech2023@gmail.com with "Security" in the subject.
