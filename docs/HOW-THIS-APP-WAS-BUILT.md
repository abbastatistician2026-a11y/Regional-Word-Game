# How Word Games India was built: a guide for non-programmers

*For StatsTech. No coding knowledge needed. About 20 minutes to read.*

---

## 1. The big picture in one minute

Word Games India is a **website that behaves like an app**. It is made of a few hundred small text files: words, rules, colours and instructions. A phone's web browser (Chrome) reads these files and turns them into the game you see.

To get onto Google Play, we wrap the website in a tiny Android "shell" app. When someone opens the Play Store app, the shell simply shows the website full screen, with no browser bar. That is why an update to the website reaches every player instantly.

```mermaid
flowchart LR
  A[Code files on GitHub] -->|published by| B[GitHub Pages<br/>free web hosting]
  B -->|opened in| C[Chrome on the phone]
  D[Play Store app<br/>a thin shell] -->|shows full screen| C
  C <-->|only if signed in or opted in| E[Firebase<br/>Google's cloud database]
```

**An analogy:** the code files are a recipe book, GitHub Pages is the restaurant that serves the food, the phone's browser is the cook who follows the recipe, the Play Store app is the restaurant's sign on the main road, and Firebase is a locker where regular customers can store their belongings.

---

## 2. The three languages every website is written in

| Language | What it does | Analogy | Example file |
|---|---|---|---|
| **HTML** | The *structure*: which buttons, headings and boxes exist | The walls and rooms of a house | `index.html` |
| **CSS** | The *look*: colours, sizes, rounded corners, animations | Paint and furniture | `css/style.css` |
| **JavaScript (JS)** | The *behaviour*: what happens when you tap, how scores are counted | The electricity and plumbing | `js/*.js` |

The StatsTech blue and silver theme, for example, is a short list of colours at the top of `css/style.css`. Change one value there and the whole app updates.

---

## 3. How the project is organised

```
Regional-Word-Game/
├── index.html            ← the app's single page (all screens live here)
├── css/style.css         ← all colours and layout
├── js/
│   ├── app.js            ← the "manager": home screen, settings, switching screens
│   ├── engine.js         ← core word logic (splitting words into letters, scoring)
│   ├── games/            ← one file per game: guess, search, connect, lantern, riddle, memory, course, insights
│   ├── meaning.js        ← shows meanings in the player's own language
│   ├── emoji.js          ← pictures for Memory Match
│   ├── lang/             ← one file per language: words, keyboard, sounds
│   ├── course-data.js    ← the Script Course letters and lessons
│   ├── analytics.js      ← records active play time and results (on the phone)
│   ├── stats-model.js    ← the statistics: trends, memory model, projections
│   ├── charts.js         ← draws the charts
│   └── …                 ← sync, notifications, streaks, feedback, security helpers
├── tests/                ← automatic checks (see section 8)
├── tools/                ← helper programs (word checker, reminder sender, screenshots)
├── privacy.html, terms.html, delete-account.html   ← legal pages
└── PUBLISHING.md, SECURITY.md, docs/              ← guides
```

---

## 4. How a game works inside (example: Guess the Word)

```mermaid
sequenceDiagram
  participant P as Player
  participant G as Game (guess.js)
  participant E as Engine (engine.js)
  participant S as Phone storage
  P->>G: taps letters and presses Enter
  G->>E: "Compare this guess with the answer"
  E-->>G: green / blue / yellow / grey for each box
  G->>P: tiles flip and change colour
  G->>S: saves level, streak, statistics
```

**Indian scripts needed special care.** In English one box holds one letter. In Hindi, Kannada and Tamil, a "letter" as people read it (an *akshara*, like कि or ಪು) is often 2–4 computer characters joined together. The engine has rules for each script, so that every box holds one real akshara and the keyboard only allows valid combinations.

**Levels are generated, not stored.** Instead of saving thousands of puzzles, the app *builds* each level from the word lists using a fixed "seed" number. Level 37 is therefore always the same puzzle, and the download stays tiny (about 165 KB for everything).

---

## 5. Where data lives

| Place | What is stored | Who can see it |
|---|---|---|
| **The phone** (browser "local storage") | Progress, streaks, Word Book, learning statistics | Only that phone |
| **Firebase cloud**, *only if signed in* | A copy of the above, to sync between devices | Only that player (protected by database rules) |
| **Firebase cloud**, *only if turned on* | Reminder addresses, anonymous feedback, anonymous research totals | Only StatsTech, in the Firebase console |

Nothing leaves the phone unless the player chooses a feature that needs it.

---

## 6. How the learning statistics work (the StatsTech part)

1. **Measuring.** `analytics.js` adds up *active* play time: it counts time only while a game or lesson is open and the player has tapped in the last 30 seconds. It also records time per level, levels per session (a session ends after a 10-minute break), and right and wrong answers.
2. **Modelling memory.** `stats-model.js` gives each word a "memory strength". The chance of remembering a word fades over time (the *forgetting curve*, Ebbinghaus 1885). Practising after a gap strengthens memory more than repeating it immediately (*spaced practice*, Cepeda et al. 2006).
3. **Finding trends.** A straight-line fit through the player's level times shows whether they are getting faster. A card is only shown when the whole likely range of that fit points the same way.
4. **"What if" projections.** The player's own daily learning speeds are replayed 300 times with small random changes (a *bootstrap simulation*). The chart shows the middle result and a band covering 80% of outcomes.
5. **Plain English.** Players never see statistical terms. "Confidence interval" becomes "likely between 14 and 21", and "negative slope" becomes "you are getting quicker". A test fails if words such as "guaranteed", "certain" or "100%" ever appear.

---

## 7. Keeping it safe and private

- **HTTPS:** all traffic is encrypted.
- **Database rules:** each player can only read and write their own cloud save.
- **Content Security Policy:** the browser refuses to run any code except the app's own and Google's sign-in.
- **No third-party libraries** inside the app, so there is less code that could be tampered with.

Details are in `SECURITY.md`.

---

## 8. Testing: how we know it works

| Kind of test | What it does | How many |
|---|---|---|
| **Unit tests** (`npm test`) | Automatically check small pieces: scoring, word splitting, a year of riddles, course lessons, statistics, syncing, Memory Match, Lantern Words, crosswords, difficulty, meanings, voice choice, achievements, CSS animations, fresh levels, streak shields | 68 |
| **Word checker** | Checks every word only uses letters from that language's keyboard | ~2,000 words |
| **Browser tests** | A robot plays every game in every language on a simulated phone | 15 combinations plus course, insights, sync and offline |
| **Lighthouse** | Google's own audit for accessibility, best practice and SEO | 100 / 100 / 100 |

---

## 9. From code to Google Play

```mermaid
flowchart LR
  A[Edit files] --> B[Commit<br/>save a version]
  B --> C[Push to GitHub]
  C --> D[GitHub Pages<br/>website updates]
  D --> E[Bubblewrap<br/>builds the Android shell once]
  E --> F[.aab file]
  F --> G[Play Console<br/>testing → production]
```

After the first release you rarely need to rebuild the Android shell: website updates appear in the app automatically.

---

## 10. Glossary (A–Z)

| Term | Plain meaning |
|---|---|
| **.aab (Android App Bundle)** | The file you upload to Google Play; Play turns it into the app people install. |
| **Akshara** | One written syllable in Indian scripts (for example कि = क + ि). |
| **API level (target API)** | The Android version an app is built for. Play requires a recent one every year. |
| **App Check** | A Firebase feature that only lets your real app use your database, blocking fake requests. |
| **Asset Links (`assetlinks.json`)** | A small file on your website that proves the Play app and the website belong to the same owner. |
| **Bootstrap simulation** | Re-running someone's own past data many times with small random changes to see the range of likely futures. |
| **Branch** | A separate copy of the code to work on safely, merged in when ready. |
| **Bubblewrap** | Google's free tool that turns a web app into a Play Store app (a TWA). |
| **Cache** | Saved copies of files on the phone, so the app opens fast and works offline. |
| **CDN** | A worldwide network of servers that delivers files quickly (used for Firebase's code). |
| **Commit** | A saved snapshot of the code with a short description, like a version in a document's history. |
| **CSP (Content Security Policy)** | A rule list telling the browser which code is allowed to run, which blocks injected attacks. |
| **CSS** | The language for colours, sizes and layout. |
| **Data Safety form** | The Play Console form where you declare what data the app collects and why. |
| **Deploy** | Putting a new version online for players. |
| **DPDP Act 2023** | India's Digital Personal Data Protection Act, the law about personal data. |
| **Firebase** | Google's set of ready-made cloud services: sign-in, database, and more. |
| **Firestore** | Firebase's database, where cloud saves are kept. |
| **Forgetting curve** | The well-known finding that memories fade over time unless they are practised. |
| **GitHub** | The website where the code is stored, with full history. |
| **GitHub Actions** | Free automatic jobs on GitHub; here they send reminder notifications. |
| **GitHub Pages** | Free website hosting from a GitHub repository. |
| **HTML** | The language for the structure of a page. |
| **HTTPS** | Encrypted web traffic (the padlock in the address bar). |
| **JavaScript (JS)** | The programming language that makes pages interactive. |
| **JSON** | A simple text format for data, like `{"level": 12}`. |
| **Lighthouse** | Google's free tool that scores a web page on speed, accessibility, best practice and SEO. |
| **Local storage** | A small storage area in the browser on the phone. |
| **Manifest (`manifest.json`)** | The app's ID card: name, icons, colours, so it can be installed. |
| **Maskable icon** | An icon with extra margin, so Android can crop it into circles or squares neatly. |
| **Offline / service worker** | A background helper (`sw.js`) that saves the app's files so it works without internet, and shows notifications. |
| **Play App Signing** | Google keeps your app's final signing key safe for you. |
| **Push notification** | A message sent to the phone even when the app is closed. |
| **PWA (Progressive Web App)** | A website that can be installed and used like an app, including offline. |
| **Repository (repo)** | The project folder on GitHub, with all files and history. |
| **Seed** | A starting number that makes "random" choices repeatable (same seed, same puzzle). |
| **SEO** | Making pages easy for search engines to understand. |
| **Spaced practice** | Spreading practice over several days, which research links to better memory. |
| **SVG** | Pictures described as shapes instead of pixels, so they stay sharp and tiny. |
| **Sync** | Keeping the same data on several devices. |
| **Test (unit / browser)** | Automatic checks that the code still does what it should. |
| **TTS (text-to-speech)** | The phone's built-in voice that reads words aloud. |
| **TWA (Trusted Web Activity)** | An Android app that shows a website full screen through Chrome. |
| **VAPID keys** | A key pair that proves reminder notifications really come from your app. |
| **Web Push** | The standard way websites send notifications. |
