# Word Games India

*A product of **StatsTech**.*

Free word games with unlimited levels: **Daily Riddle**, **Memory Match**, **Guess the Word**, **Word Search**, **Word Connect** and **Lantern Words**, plus a **Script Course**. The menus are in English; only the puzzle words are in the chosen language: **Hindi, Kannada, Tamil, Urdu or English**.
It is one static page (HTML, CSS, JavaScript) with no server, no database and no login, so it runs on GitHub Pages for free and works offline.

## What's in the app (current version)

- **Main screen:** games only, as two-column tiles: Script Course (while learning), Daily Riddle, Memory Match, Guess the Word, Word Search, Word Connect and Lantern Words. Tapping a game opens its **level window**: difficulty tabs, Continue, finished levels to replay, and the next levels with their names. The ☰ menu holds the profile, daily goal, streak, My Progress, My Word Book, languages, settings, the tour, help and legal pages.
- **Two languages per player:** "I speak" (first language) and "I want to learn". Meanings appear in the player's own language, linked through the shared English meanings (`js/meaning.js`), with English as the fallback.
- **Difficulty:** Easy, Medium and Hard are separate tracks of levels, each with its own level number, progress and hints. Switch with the chip in every level-based game. Puzzle sizes never overlap between tracks (`TRACK` and `effectiveLevel` in `js/puzzles.js`).
- **Lantern Words** (`js/games/lantern.js`, `makeLanterns` in `js/puzzles.js`): a calm spelling game. The word's letters float as lanterns among decoys; light them in order from the picture and meaning. No timer. Hard uses look-alike decoys and shows the meaning only.
- **Terms acceptance:** new players tick "I agree" on the first screen; when `TERMS_VERSION` in `js/app.js` goes up, everyone accepts the new terms once.
- **Sign-in:** Google, or email with a 6-digit code sent from statstech2023@gmail.com by Firebase functions in `functions/` (setup: `docs/EMAIL-CODE-SIGNIN.md`). Players stay signed in on a phone until they sign out (Settings → Account). Deleting the account and cloud data is under Manage account, behind typing DELETE.
- **Word Connect is a real crossword:** words cross across and down, and every run of letters in the grid is one of the puzzle's words. No grid is wider or taller than 8.
- **Opening card and consent:** a 2-second splash (logo, name, "by StatsTech"). On first open, the player is asked to allow anonymous statistics, with optional name, age group, gender and country.
- **Voice:** a male voice is preferred, at natural pitch (Natural or Slow & clear), with optional recorded male clips (see `docs/VOICE-AND-AUDIO.md`).
- **Achievements and titles:** 20 achievements with names in each learning language (`js/achievements.js`). Earning them raises the player's title (Newcomer → Explorer → Student → Scholar → Expert → Champion), shown with their name in the menu, on the home screen and on the streak card.
- **Account:** sign in and sign out are in Settings → Account. Signing in fills in the player's first name from Google if they have not typed one.
- **Word Search clues:** words to find are never shown. Easy shows the meaning and first letter, Medium the meaning only, Hard just ❓ marks.
- **First-time tutorial:** a 3-step tour of the main screen, then a tutorial level with tips in each game (`coach` and `tipsOnce` in `js/ui.js`).
- **Memory Match:** pair each word with its picture (or meaning on Hard), using the emoji map in `js/emoji.js`.
- **Daily goal** ring around the streak flame; **Review fading words** quiz in the Word Book; gentle **vibration** with the sounds.
- **Less text:** three-line help cards; detailed explanations live in `terms.html` ("How we estimate").

## A language-learning game

Word Games India is built for people who want to **learn or improve** Tamil, Hindi, Kannada, Urdu or English through play:

- **Script Course** (`js/course-data.js`, `js/course-engine.js`, `js/games/course.js`): learn a script from zero in bite-sized lessons of 2–3 letters (Hindi 23, Kannada 25, Tamil 18, Urdu 17). Each new letter is hooked to an everyday English word written in the script (`js/anchor-words.js`), so learners read real words from lesson 1. Activities are Meet, Spot it, Pop the sound, Match pairs, Build syllables, A word you already know and Read real words. Older saves are converted to the new lesson numbers. Weak letters come back for review. You need 70% to unlock the next lesson. New players are asked "Can you read this script?" when they choose a language.
- **My Progress** (`js/games/insights.js`, `js/stats-model.js`, `js/charts.js`):
  - active play time (counted only while playing), speed per level, sessions, and accuracy;
  - a per-word memory model (forgetting curve with a spaced-practice boost);
  - plain-English insight cards that appear only when there is enough data;
  - a "what if" planner using a bootstrap simulation, shown as a likely range.
- **Careful wording:** every number is an estimate with a range, and there is no statistics jargon on screen. A test blocks words like "guaranteed", "certain" or "100%". See `terms.html` §2.
- **Research (opt-in):** anonymous daily totals help StatsTech calibrate the models (see docs/NEXT-STEPS-AND-COSTS.md).

New to app development? Read **[docs/HOW-THIS-APP-WAS-BUILT.md](docs/HOW-THIS-APP-WAS-BUILT.md)**. For launch steps and costs, see **[docs/NEXT-STEPS-AND-COSTS.md](docs/NEXT-STEPS-AND-COSTS.md)**.

## Quick links

- **[PUBLISHING.md](PUBLISHING.md)**: step-by-step Google Play release, including the policy forms, Data safety answers, closed testing, and ads and ad-free plans.
- **[SECURITY.md](SECURITY.md)**: what protects what, and your security checklist.
- **[play-store/listing.md](play-store/listing.md)**: ready-to-paste store listing; images are in `play-store/images/`.

## Daily Riddle and reminders

- **Daily Riddle:** one riddle a day per language, the same for everyone, one try. Types rotate: "What does this word mean?", "Which word means…?", odd one out, and missing piece. English also has classic riddles and word scrambles. It's generated from the word lists (`js/riddles.js`), and tests check a full year in every language for exactly one right answer.
- **Reminders:** players choose Off, Once a day or Up to 3 a day in Settings. The app first explains why, after the player's 2nd finished puzzle. Messages rotate and are personal (streak, language), and afternoon and evening reminders are skipped once the player has played that day. They're sent by a free scheduled GitHub Action (`.github/workflows/reminders.yml`, `tools/send-reminders.mjs`), with Android's periodic background sync as a no-server backup. Setup is in PUBLISHING.md step 2.

## Appearance

Light, Dark or **Same as device** (follows the phone, including when it switches automatically at night), plus a high-contrast colour-blind palette. The calm palette is in the colour variables at the top of `css/style.css`.

## Learn while you play

- **Meaning:** every word in Hindi, Kannada, Tamil and Urdu has an English meaning, shown when the player finds or solves it.
- **Pronunciation guide:** Hindi, Kannada and Tamil words get an easy Latin-letter spelling (पानी *paanee*, ಪುಸ್ತಕ *pustaka*, பொங்கல் *pongal*). It's generated automatically by `js/learn.js` and follows each language's rules, such as Hindi dropping the final "a" (घर *ghar*) and Tamil softening letters (வீடு *veedu*). It's a guide for learners, not formal transliteration. Urdu has no guide, because written Urdu leaves out most vowels.
- **Hear it:** 🔊 buttons speak the word using the phone's own text-to-speech voice, so no audio files are downloaded. If a phone has no voice for a language, the game explains how to add one.
- **My Word Book:** every word a player meets is saved, with its meaning, pronunciation and a speak button, and can be searched. It syncs with cloud save.

## Ratings and feedback

After a player finishes 5 puzzles (in any games), the next result screen is followed by a short rating request: 1–5 stars, quick tags that change with the rating, and an optional comment. "Not now" asks once more 20 puzzles later. Players who give 4–5 stars are offered a button to share the game.

Where feedback goes is set in `js/app-config.js`:
- **If Firebase is set up:** it's saved to the `feedback` collection in Firestore. Read it in the Firebase console. The rules in `firestore.rules` let anyone add feedback in a fixed shape but not read it.
- **Otherwise, if `feedbackEmail` is set:** the player's email app opens with the feedback filled in.
- **Otherwise:** it is kept only on the player's phone.

## Quality checks

Run before every release:

```bash
npm test
```

```bash
node tools/check-words.mjs
```

- **Unit tests:** 68 tests covering scripts, scoring, puzzle generators, a year of riddles in every language, every Script Course lesson, the statistics models and their wording, streaks, cloud sync and pronunciation.
- **Level variety:** a test confirms 500 different Word Search levels in every language, at least 300 different Word Connect puzzles in levels 1–500, and no repeated words.
- **Browser tests** (Playwright, run during development): every game in every language played to the end; themes; reminders; offline start; cloud sync across three phones.
- **Lighthouse** (Google's audit) on the last check: Accessibility 100, Best Practices 100, SEO 100 on every page, and Performance 90+ (GitHub Pages compression and caching improve it further).

## Size

The whole app (all five languages and every game) is about **165 KB** compressed, with no images except three small app icons. Fonts come from the phone, icons are inline SVG, and audio uses the phone's voice. After the first visit it works offline.

## Games

- **Guess the Word**: guess a hidden word with colour clues and a category hint.
- **Word Search**: drag across a grid to find themed words. Grids grow and directions get harder with each level. Found words show their English meaning.
- **Word Connect**: slide across a wheel of letters (or aksharas) to fill a small crossword. Extra real words count as bonus words and earn hints.

All puzzles are generated from the word lists, so a new language works in every game without extra code. Each level's puzzle is generated from a fixed seed, so it is the same after a reload.

## Streaks and the achievement card

- **Daily streak**: days in a row on which the player finished at least one puzzle in any game and any language. It is shown on the home screen.
- **Game streaks**: the same, counted separately for each game.
- **Streak shields** 🛡️ (stored as `freezes` in the code): if a day is missed, a shield is used automatically and the daily streak survives. Players earn the first on day 20 of a streak, then one more every 30 days (days 50, 80…), and can hold up to 2. The streak window and card show the daily streak and the best game streak only. They are free and can't be bought.
- **Streak badges** 🏆 at 3, 7, 14, 30, 50, 100, 200 and 365 days.
- **Achievement card**: a 1080×1350 image showing the player's name, streak, best streak, shields, game streaks and levels, and badges. It can be shared directly through the phone's share sheet (WhatsApp, Instagram and so on) or downloaded. The name is stored only on the phone, and the image is drawn on the phone.

The logic is in `js/streaks.js` (tested in `tests/streaks.test.mjs`); the image is drawn in `js/card.js`.

## Google sign-in and cloud save

Sign-in is **optional**: everyone can still play straight away without an account. Signing in with Google saves all progress (levels, stats, streaks, shields, hints and settings for every language) to the cloud and keeps it in sync on every device.

- Changes upload about 2 seconds after they happen, and immediately when the app is closed or comes back online.
- Changes made on another device arrive live.
- On a new phone, players can sign in from the first screen to get their progress back.
- If the phone and the account both already have progress, the player chooses which to keep.
- Each saved item records when it last changed, and the newer copy wins.
- **Settings → Delete my cloud data** removes the cloud copy (required by app stores).

It uses **Firebase** (Google's free backend for apps), so the game can stay a static site with no server. Until it is set up, Settings → Account shows "Playing as a guest" and the game works on the phone only.

### Setting it up (about 1 hour, free)

Follow **`docs/CLOUD-SETUP.md`**: project, web app config, Google sign-in, Firestore and its rules, and App Check (key in `js/firebase-config.js` → `appCheckSiteKey`; enforce only after requests show as verified).

The config values are not secret; they only identify your project. Security comes from the Firestore rules and App Check.

The free Spark plan allows 50,000 reads and 20,000 writes a day. Each player usually needs a few dozen per day, which covers several hundred daily players. Watch the usage in the Firebase console as you grow.

**Code:** `js/sync.js` (merge and sync logic, tested in `tests/sync.test.mjs`), `js/firebase-adapter.js` (Firebase calls), `js/cloud-ui.js` (buttons and dialogs), `firestore.rules` (security).

## Guess the Word features

- Unlimited levels. Words don't repeat until the whole list has been played, and they get longer as levels rise.
- Category clue for every word (Animal, Food, Home and so on), shown in the language and in English.
- Feedback colours: green (right place), blue (right consonant, different vowel sign; Kannada and Tamil only), yellow (somewhere else in the word), grey (not in the word). Each colour also has a shape mark, so it can be read without colour.
- Hints: 💡 reveals one box. Players start with 3 and earn one every 3 wins, plus 2 for the daily word. There are no paid hints.
- Daily bonus word (📅) that is the same for everyone each day, with a countdown.
- Stats, streaks and badges at 10/25/50/100/250/500/1000 levels, saved on the phone.
- Share a spoiler-free grid, or send it straight to WhatsApp.
- Dark mode, a high-contrast colour-blind palette, and an RTL layout for Urdu.
- Installable PWA that works offline.

## Languages and how letters work

| Language | One box holds | Keyboard |
|---|---|---|
| English | one letter | QWERTY |
| Hindi | one akshara, including conjuncts (दो · स्त) and nukta letters (ड़, ज़) | vowel signs on top, consonants below, `अ आ` switches to vowels |
| Kannada | one akshara, including conjuncts (ಪು · ಸ್ತ · ಕ) | vowel signs on top, consonants below, `ಅ ಆ` switches to vowels |
| Tamil | one letter as written; pulli letters are separate (அ · ம் · மா) | same layout, `அ ஆ` switches to vowels |
| Urdu | one letter (ک · ت · ا · ب); ھ counts as a letter | right-to-left alphabet |

To add a language, add a file in `js/lang/` (alphabet, keyboard, difficulty tiers and words) and register it in `js/app.js`. The games need no changes.

Word Connect always builds a real crossword in every language: each level starts from a different word and adds words that cross it, from the same theme when possible.

## ⚠️ Before launch: review the word lists

The word lists in `js/lang/*.js` are **drafts** (about 630 English words, 370 Hindi, and about 350 in each other language). A fluent reader must check every word for spelling, common usage and suitability. Each word has an English gloss after `|` to make review faster.

```bash
node tools/check-words.mjs --list
```

This prints every word split into boxes, with its gloss and length, and fails if a word contains a character that isn't on the keyboard. Remove or fix words directly in the language file.

Right now any complete guess is accepted, even if it isn't a real word, because there isn't yet a large dictionary of valid guesses. Adding one later would let the game reject made-up guesses with "not in word list".

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Run the tests with:

```bash
npm test
```

## Deploy to GitHub Pages

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, then select the branch and the `/ (root)` folder.
3. After a minute the game is live at `https://<user>.github.io/<repo>/`.

When you change any file, bump `VERSION` in `sw.js` so installed copies update.

## Before applying for AdSense

- Add a custom domain.
- Add a real contact email in `contact.html` (marked `TODO`).
- Update `privacy.html` to describe the ad provider.
- Place ads only between levels or in a bottom banner, and block gambling, dating, alcohol and adult categories.
