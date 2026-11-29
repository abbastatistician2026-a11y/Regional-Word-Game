# Publishing Word Games India on Google Play

Word Games India is a web app (PWA). It goes on Google Play as a **Trusted Web Activity (TWA)**: a small Android app, made with Google's **Bubblewrap** tool, that opens the website full screen in Chrome with no browser bar. Updates to the website reach Play users instantly, with no new app upload needed (except for changes to the Android wrapper itself).

Work through the steps in order. ☐ = to do.

---

## 1. Website on its own domain ☐

Play verifies that you own the website through a file at `https://YOUR-DOMAIN/.well-known/assetlinks.json`. That file must be at the **root** of a domain, so the usual project address (`username.github.io/Regional-Word-Game/`) will not work.

Choose one:
- **Recommended:** buy a domain (for example `wordgamesindia.in`, about ₹500–900 a year). You will need it for AdSense anyway. In the repository, open **Settings → Pages → Custom domain**, enter it, add the DNS records GitHub shows, and tick **Enforce HTTPS**.
- **Free:** create a repository named exactly `YOUR-GITHUB-USERNAME.github.io` and put the game there. It is then served at the domain root.

The file `.nojekyll` (already included) makes GitHub Pages publish the `.well-known` folder.

## 2. Turn on the online services ☐

1. **Firebase** (Google sign-in, cloud save, feedback and reminders): follow "Google sign-in and cloud save" in README.md. Add your new domain to Authentication → Settings → **Authorized domains**.
2. Publish the latest **`firestore.rules`** (it now also covers feedback and reminders).
3. **Firebase App Check (strongly recommended):** Firebase console → App Check → register the web app with **reCAPTCHA Enterprise** and turn on enforcement for Firestore. This blocks scripts that are not your real app from writing to your database (spam feedback, fake reminder entries).
4. **Reminders (optional):**
   - Run `npx web-push generate-vapid-keys`.
   - Put the **public** key in `js/app-config.js` → `pushPublicKey`.
   - In GitHub → Settings → Secrets and variables → Actions, add:
     - `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (the private key goes **only** here, never in the code);
     - `FIREBASE_SERVICE_ACCOUNT`: Firebase → Project settings → Service accounts → Generate new private key; paste the whole JSON file.
   - Merge to the default branch. The **Reminders** workflow then runs at 9:00, 13:30 and 19:30 India time. Test it with Actions → Reminders → **Run workflow**.

## 3. Build the Android app with Bubblewrap ☐

On a computer with Node.js and Java 17:

```bash
npm install -g @bubblewrap/cli
```

```bash
mkdir word-games-android && cd word-games-android
```

```bash
bubblewrap init --manifest https://YOUR-DOMAIN/manifest.json
```

Answer the questions using `play-store/twa-manifest.json` as a guide:
- **Package ID:** `com.statstech.wordgamesindia`. This can never change after the first upload.
- Enable **notifications** (Yes), so reminders work through Android's notification permission.
- Let Bubblewrap create a **signing key** (`android.keystore`). Back it up in two safe places and note the passwords. Never commit it to GitHub.

```bash
bubblewrap build
```

This makes `app-release-bundle.aab`, the file you upload to Play.

Use the **latest Bubblewrap**: it targets the Android API level that Google Play currently requires for new apps (this rises every year, so check the Play Console's "Target API level" notice before uploading).

## 4. Google Play Console ☐

1. Create a developer account at https://play.google.com/console (one-time US$25).
   - **As a company:** register StatsTech as an **organization**. This needs a D-U-N-S number (free from Dun & Bradstreet, takes 1–4 weeks) and avoids the testing rule below.
   - **As an individual (personal account created after 13 Nov 2023):** Google requires a **closed test with at least 12 testers who stay opted in for 14 days in a row** before you can apply for production. Gather 15–20 friends early.
2. **Create app:** name "Word Games India", default language English (India), Game, Free.
3. **Play App Signing:** accept it. Then open **Test and release → App integrity → App signing key certificate**, copy the **SHA-256 fingerprint**, and paste it into `.well-known/assetlinks.json` (replace the placeholder). Push, and check that `https://YOUR-DOMAIN/.well-known/assetlinks.json` opens. Without this, the app shows a browser bar.
4. Upload the `.aab` to **Internal testing** first, install it from the test link, and check the points in section 6.

## 5. Store listing and policy forms ☐

Everything to paste is in `play-store/listing.md`; images are in `play-store/images/`.

**App content** (Policy → App content), with suggested answers:

| Form | Answer |
|---|---|
| Privacy policy | `https://YOUR-DOMAIN/privacy.html` (Terms of Use: `/terms.html`) |
| App access | All functionality is available without special access (sign-in is optional) |
| Ads | **No** (change to Yes the day you add ads) |
| Content rating (IARC) | Category: Game, puzzle. No violence, sexuality, language, drugs or gambling. Users cannot chat with each other. Share buttons only open the phone's share menu. Expect **Everyone / 3+** |
| Target audience | **13 and over** recommended. If you include under-13s, Google's Families policy applies, and AdSense is not allowed in apps for children |
| News app | No |
| Data safety | See the table below |
| Government app / Financial features / Health | No |
| Account deletion | Yes, accounts can be created (Google sign-in). Deletion URL: `https://YOUR-DOMAIN/delete-account.html`. In-app: Settings → Delete my cloud data |

**Data safety form:**

| Data type | Collected? | Shared? | Why | Optional? |
|---|---|---|---|---|
| Personal info → Name, Email address | Yes, only if the player signs in | No | Account management | Yes |
| Personal info → User IDs | Yes, only if signed in | No | Account management, app functionality | Yes |
| App activity → Other actions (game progress, levels, streaks, learning statistics, Word Book) | Yes, only if signed in | No | App functionality | Yes |
| App activity → App interactions (anonymous daily totals: minutes, levels, answers) | Yes, only if the player taps "Allow" on the first screen or turns on "Help research" | No | Analytics | Yes |
| Personal info → Other info (age group, gender, country; never the name) | Yes, only if the player fills them in **and** allows research sharing | No | Analytics | Yes |
| App info and performance | No | – | – | – |
| Device or other IDs → push token | Yes, only if reminders are on | No | App functionality (reminders) | Yes |
| Messages / other user content → feedback comments | Yes, only if sent | No | Analytics (improving the app) | Yes |

Also declare: data is **encrypted in transit** (HTTPS), and users **can request deletion**. Firebase is Google's service processing data for you, which counts as a "service provider", not "sharing".

## 6. Pre-launch checks ☐

Already tested in this repository (see "Quality checks" in README.md). For the cost and timeline of every step, see **docs/NEXT-STEPS-AND-COSTS.md**. Before each release, check on a real Android phone:

- ☐ The app opens with **no browser bar** (asset links working).
- ☐ All four games play in all five languages; Hindi, Kannada and Tamil text shows correctly (no boxes).
- ☐ The back button returns from a game to the home screen, and from home closes the app.
- ☐ Turning the phone off the internet: the app still opens and plays.
- ☐ Reminders: choose "Once a day", allow notifications, then run the Reminders workflow by hand. A notification arrives, and tapping it opens the riddle.
- ☐ Google sign-in works inside the app, and Delete my cloud data works.
- ☐ Light, Dark and Same as device all look right, including the keyboard and dialogs.
- ☐ Play Console **Pre-launch report** (runs automatically on test uploads): fix any crashes or accessibility warnings it lists.

Then promote the release: **Internal testing → Closed testing (12+ testers, 14 days if required) → Production**.

---

## Ads and the paid ad-free version (later)

You planned no ads at launch. That is a good choice for getting early ratings. When you are ready:

1. **Ads:** a Play app that is a TWA shows your website, so web ads (AdSense) appear in it. **Check Google's current AdSense and Play policies for TWA apps before enabling**, then declare "Contains ads" in Play Console. Keep ads only between levels or in a bottom banner, never over a puzzle, and block gambling, dating, alcohol and adult categories (AdSense → Blocking controls).
2. **Ad-free version:** do not publish a second paid app. Users would lose progress switching between apps, and it doubles the maintenance. Instead, offer one **in-app purchase "Remove ads"** (a one-time payment, which suits your halal plan better than a subscription). In a TWA this uses **Google Play Billing through the Digital Goods API**. Bubblewrap supports it (`bubblewrap init` → enable Play Billing). The app then hides ads when the purchase is found. Plan about 1–2 weeks of work for this when AdSense is approved.
3. Update `privacy.html`, the Data safety form and the Ads declaration **before** ads go live.

## Growing into more games

The code is built for this. Each game is one file in `js/games/` with the same small interface (`mount`, `unmount`, `help`, `stats`), registered in `js/app.js`. All games share the word lists, streaks, word book, cloud save and reminders. Good next games: **Word Ladder** (change one letter at a time), **Spelling Bee** (make words around a centre letter), **Picture match** for children, and **Two-player duel** (the same puzzle, compare scores).
