# From here to Google Play: step-by-step procedure and costs

*For StatsTech · Word Games India. Updated 29 November 2026. Prices are approximate and change, so check each provider before paying. ₹ amounts use about ₹85 = US$1.*

---

## Where things stand

**Done (in the code, tested):**

- the five games, the Script Course, My Progress, Word Book, streaks and share cards;
- Easy / Medium / Hard as separate level tracks;
- the opening card;
- first-open permission with optional name, age group, gender and country;
- the voice setting;
- privacy, terms and delete-account pages;
- Firestore rules;
- the reminder sender;
- Play Store texts and images;
- Netlify hosting settings (`netlify.toml`);
- the Android wrapper settings (`play-store/twa-manifest.json`, already set to `wordgames.statstech.in`).

**Still to do:** everything below. Most of it is account setup, which only you can do.

---

## The short version

| | Minimum to launch | Recommended launch |
|---|---|---|
| **One-time** | ~₹2,700 (Play account + statstech.in) | ~₹25,000–55,000 (adds word review, legal review, trademark) |
| **Every month** | ₹0 | ₹0–700 |
| **Every year** | ~₹700–1,000 (statstech.in renewal) | ~₹2,500–3,500 (plus optional work email) |
| **Time** | About 3–5 weeks, mostly Google's 14-day testing rule | About 5–8 weeks |

---

## Domains: one domain, free subdomains

Buy **one** domain, `statstech.in`. **Subdomains cost nothing extra.** You create as many as you like in the domain's DNS settings:

| Address | Used for |
|---|---|
| `statstech.in` | The StatsTech company website (later) |
| `wordgames.statstech.in` | This app (website, Play Store link, privacy policy) |
| `nextgame.statstech.in` | Each future app or game |

**What a subdomain does and does not cost:**

- **Free:** creating it at the registrar, and HTTPS (Netlify gives a free certificate).
- **Not covered:** the only yearly payment is the renewal of `statstech.in` itself.
- **Watch out for:** registrars sometimes offer paid "subdomain hosting" or "SSL certificate" add-ons. You don't need them; untick them at checkout.

**Optional extra:** `statstech.com` (~₹900–1,300 a year), only to stop someone else taking it. Nothing in the app needs it.

**Each Play app needs its own subdomain.** Google links an Android app to a website through a file at that website's root (`/.well-known/assetlinks.json`). That is why every game gets its own subdomain, rather than a folder like `statstech.in/wordgames`.

---

## Step-by-step procedure

Do the steps in order; each one needs the one before it.

### Step 1: Two email accounts, secured (20 minutes, free)

Use two separate email accounts:

| Account | Used for | Shown to the public? |
|---|---|---|
| **Private admin email** (your other account) | **Owning and logging in to** the domain registrar, Netlify, Firebase / Google Cloud, Google Play Console and GitHub | No |
| **statstech2023@gmail.com** | Feedback, the contact email on the Play Store listing, and the privacy and contact pages | Yes |

1. Turn on **2-step verification** on both accounts and on GitHub. The admin account is now the key to everything, so this matters most there.
2. Add a **recovery phone number and recovery email** to the admin account. Don't use statstech2023 as its recovery email: if the public account were ever taken over, the admin account could be too.
3. Keep the admin email out of the app, the website and the store listing.
4. **Optional:** in Firebase and Play Console, add statstech2023 as a second user with limited rights, for example to read feedback or reply to reviews. That way you don't need to share the admin login.

### Step 2: Buy statstech.in (30 minutes, ~₹500–900 first year)

1. Create the registrar account with your **private admin email**. The **registrant** (owner) must be your own name or StatsTech's, because whoever is named owns the domain.
2. At a registrar (GoDaddy, Hostinger, BigRock or Namecheap), buy **statstech.in** (₹588 including GST is a good price). Check the **renewal** price too.
3. At checkout, **untick** extra email, hosting, SSL and "privacy protection" offers. For .in domains, personal details are usually hidden anyway.
4. Turn on **auto-renew**. A lapsed domain breaks the app's link to Play.

### Step 3: Put the app online with Netlify (1 hour, free)

Why Netlify? The GitHub repository is private. GitHub Pages only serves private repositories on a paid plan (about US$4 a month), but Netlify's free plan does. `netlify.toml` in the repository already tells Netlify what to publish. Only the app files go online; docs, tools and tests stay private.

1. Go to **netlify.com** and sign up with GitHub. Use a GitHub login on the admin email, or sign up to Netlify with the admin email and then connect GitHub.
2. **Add new site → Import an existing project → GitHub.** Allow access to the repository and choose `Regional-Word-Game`.
3. **Branch to deploy:** `main`. First merge the work branch into `main` on GitHub (a pull request); ask me and I'll prepare it.
4. Leave the build settings as they are (they come from `netlify.toml`) and click **Deploy**. In a minute you get a test address like `something.netlify.app`. Open it on your phone to check.
5. **Site configuration → Domain management → Add a domain** → type `wordgames.statstech.in`. Netlify shows a **CNAME** record.
6. At your registrar, open **DNS settings for statstech.in** → **Add record**:
   - Type: `CNAME`
   - Name / Host: `wordgames`
   - Value / Points to: the `something.netlify.app` address
7. Wait 10 minutes to a few hours. Back in Netlify, click **Verify DNS**, then **Provision certificate** for free HTTPS.
8. Check that `https://wordgames.statstech.in` opens the game.

From now on, every push to `main` updates the website, and the Play app, automatically.

### Step 4: Turn on the cloud features (1–2 hours, free)

1. Signed in with the **admin email**, create a project in the **Firebase** console, then turn on:
   - **Authentication → Google** sign-in;
   - **Firestore Database** (region: `asia-south1`, Mumbai).
2. Firestore → **Rules** → paste the whole `firestore.rules` file → **Publish**. It now also accepts the optional age group, gender and country in research rows.
3. Authentication → Settings → **Authorized domains** → add `wordgames.statstech.in`.
4. Project settings → **Your apps → Web** → copy the config into `js/firebase-config.js`.
5. **App Check:** register the web app with reCAPTCHA Enterprise, then turn on enforcement for Firestore.
6. **Reminders (optional):** follow PUBLISHING.md §2.4 (VAPID keys and three GitHub secrets).
7. Push to `main`. Netlify updates the site.

### Step 5: Child-like voice clips (optional, 1 hour, about free)

Phones' own voices vary, and many have no Urdu voice. Recorded clips fix that for everyone.

1. In Google Cloud (the same project as Firebase):
   - enable **Cloud Text-to-Speech API**;
   - create an **API key** restricted to that API.
2. On your computer, in the project folder:

```bash
GOOGLE_TTS_KEY=your-key node tools/make-audio.mjs all
```

3. Listen to a few clips. Adjust with `PITCH=6` (younger) or `PITCH=2` (closer to an adult), then run again.
4. Change `VERSION` in `sw.js`, then commit and push.

About 2,100 clips, 12–18 MB. At the time of writing this fits inside Google's free monthly allowance. Full details are in `docs/VOICE-AND-AUDIO.md`.

### Step 6: Content and legal review (1–2 weeks, recommended)

| Step | Cost |
|---|---|
| **Native-speaker review** of each language's words, meanings, riddle answers and Script Course (Hindi, Kannada, Tamil, Urdu) | ₹2,000–6,000 per language, or free from fluent friends |
| **Legal review** of `privacy.html` and `terms.html` under India's DPDP Act. Now especially useful, because the app asks for age group, gender and country. | ₹5,000–20,000 |
| **Trademark** (optional). Government fee **₹4,500** per class for individuals, startups and small businesses (classes 9 and 41 are usual). "StatsTech" is easier to register than "Word Games India". | ₹4,500–18,000, plus an optional attorney ₹2,000–8,000 |

### Step 7: Google Play developer account (1 hour plus 1–3 days, US$25 once, ~₹2,100–2,200)

1. Decide: **organisation** or **personal**.
   - **Organisation (StatsTech):** needs a free **D-U-N-S number** from dnb.com (1–4 weeks). The developer name shows as StatsTech, and there's **no 12-tester rule**. Recommended if StatsTech is registered.
   - **Personal:** faster to open, but you must run a **closed test with 12+ testers for 14 days** before going public.
2. Go to **play.google.com/console**, sign up with the **admin email**, pay US$25 and complete identity verification.
3. In the account details, set the **public developer email** to **statstech2023@gmail.com**. Play shows this on your store page. Your login email stays private.
   - **Personal accounts:** Google may also show your name and country publicly on the store page.
   - **Organisation accounts:** the store page shows StatsTech.

### Step 8: Build the Android app (2–3 hours, free)

On a computer with **Node.js** and **Java 17**:

```bash
npm install -g @bubblewrap/cli
```

```bash
bubblewrap init --manifest https://wordgames.statstech.in/manifest.json
```

```bash
bubblewrap build
```

1. When asked, accept the settings from `play-store/twa-manifest.json` (package `com.statstech.wordgamesindia`).
2. Bubblewrap creates a **signing key**. **Back up the keystore file and both passwords in two safe places.** Losing them means you can never update the app.
3. The result is `app-release-bundle.aab`.

### Step 9: First upload and website link (1 hour, free)

1. In Play Console, **create app**:
   - Name: Word Games India
   - Default language: English (India)
   - Type: Game
   - Price: Free
2. **Testing → Internal testing → Create release** → upload the `.aab` file.
3. **Setup → App signing** → copy the **SHA-256 fingerprint**.
4. Paste it into `.well-known/assetlinks.json` in place of the placeholder fingerprint, then commit and push. Netlify publishes it.
5. Install the internal test on your phone. It must open **with no browser bar**. If a bar shows, the fingerprint or domain does not match.

### Step 10: Store listing and policy forms (2–3 hours, free)

1. **Store listing:** texts from `play-store/listing.md`, images from `play-store/images/`. **Contact email:** statstech2023@gmail.com.
2. **Privacy policy URL:** `https://wordgames.statstech.in/privacy.html`.
3. **Account deletion URL:** `https://wordgames.statstech.in/delete-account.html`.
4. **App content:** content rating, target audience **13+**, ads "No" (for now), government / financial / health "No".
5. **Data safety:** copy the table in PUBLISHING.md §5. It now includes:
   - anonymous app activity, collected after the player taps "Allow";
   - age group, gender and country: optional, never the name, only with consent;
   - name and email: only if the player signs in.

   Declare **encrypted in transit** and **users can request deletion**.

### Step 11: Test on real phones (2 hours, free)

Work through the checklist in PUBLISHING.md §6 on 2–3 Android phones. Also check:

- the opening card shows, then the permission screen, on first open only;
- each game on Easy, Medium and Hard keeps its own level;
- Word Connect grids read correctly across and down in every language;
- 🔊 works in each language. If not, install the voice: Settings → Accessibility → Text-to-speech → Google → Install voice data.

### Step 12: Closed testing, then launch (2–3 weeks, free)

1. **Testing → Closed testing:** add 15–20 testers by email (friends, family, students).
   - Personal account: 12+ must stay opted in for **14 days in a row**.
2. Fix anything in the **Pre-launch report** and testers' feedback. Website fixes go live straight away through Netlify, with no new upload.
3. **Production → Create release** → submit. Review usually takes 1–7 days.
4. 🎉 **Launch:** share in WhatsApp and Telegram groups, language-learning communities and college groups.

### After launch (months 1–3)

| Step | Cost |
|---|---|
| Check Play Console statistics and Firebase feedback weekly; reply to every review | Free |
| Add words in batches of 100–200 reviewed words | Reviewer time |
| Use the research rows (now with optional age group, gender and country) to check the learning estimates; see the last section | Free |
| With steady daily players (for example 300–500 a day), apply for **AdSense**, then add the one-time **"Remove ads"** purchase. Update the privacy policy and Data safety form first. | Free to apply; Google keeps a share of purchases (usually 15%) |
| **Next game:** new repository, new Netlify site, new subdomain (for example `puzzles.statstech.in`), new package name (for example `com.statstech.puzzles`). Same Play account, same domain, no extra domain cost. | Free (no new Play fee) |

---

## Running costs

| Service | Free allowance | When you might pay | Likely cost |
|---|---|---|---|
| statstech.in domain | – | Yearly renewal | ₹700–1,000 a year |
| Subdomains (wordgames., others) | Unlimited | Never | ₹0 |
| Netlify hosting + HTTPS | Free plan covers a small app (check current limits) | Only at very large traffic | ₹0 |
| GitHub (private repository) | Free | Never for this app | ₹0 |
| GitHub Actions (reminders) | 2,000 min/month for private repositories | Reminders use about 90 min/month | ₹0 |
| Firebase Auth + Firestore | 50,000 reads and 20,000 writes a day | Beyond several hundred daily signed-in players | ₹0 → a few hundred ₹ a month (Blaze plan) |
| Google Cloud Text-to-Speech (one-off clip generation) | Monthly free allowance | Only if you regenerate very often | ₹0 |
| Work email `hello@statstech.in` (optional) | Gmail is free | If you want a branded address | ~₹140–170 per user per month (Google Workspace) |

**Tip:** if you move Firebase to the **Blaze** plan, set a **budget alert** (for example ₹500 a month) in Google Cloud Billing.

---

## Money, tax and business (please confirm with a CA)

- AdSense and in-app purchase income is business income for StatsTech; keep records from day one.
- **GST registration** is generally needed only above the turnover threshold (₹20 lakh for services in most states). Income from Google (a foreign company) has special rules, so ask a **Chartered Accountant** before you start earning.
- Set up the payment profile (bank account in your name or StatsTech's) in Play Console and AdSense.

---

## Turning the data into insights (the StatsTech advantage)

1. **Collect:** players who tap "Allow" send one anonymous row a day:
   - minutes, levels, answers, correct answers, new words;
   - the language learned and the language spoken;
   - the age group, gender and country, if the player gave them.

   Read the rows in Firebase → Firestore → `research`.
2. **Export** to BigQuery or Google Sheets (free at small scale).
3. **Analyse:** accuracy against days of practice, spaced versus crammed practice, and differences by age group or first language. Mixed-effects and survival models suit this data.
4. **Calibrate** `js/stats-model.js` with your players' real values. Keep showing ranges, never certainties.
5. **Publish** aggregate-only findings (for example, "What 10,000 learners taught us") as StatsTech marketing. Never publish groups so small that a person could be recognised; a good rule is at least 20 people per group.

---

## Who to contact for help

| Need | Where |
|---|---|
| Domain and DNS | Your registrar's support chat |
| Netlify hosting | docs.netlify.com, "Custom domains" |
| Play Console | support.google.com/googleplay/android-developer |
| Firebase | firebase.google.com/support |
| Bubblewrap | github.com/GoogleChromeLabs/bubblewrap (Issues) |
| Trademark | ipindia.gov.in |
| D-U-N-S number | dnb.com (search "D-U-N-S request") |
