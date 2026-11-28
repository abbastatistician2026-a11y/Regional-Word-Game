# Word Game – Kannada, Tamil, Urdu

A free word puzzle with unlimited levels. Guess the hidden word with the help of a category clue.
It is one static page (HTML, CSS, JavaScript) with no server, no database and no login, so it runs on GitHub Pages for free and works offline.

## Features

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
| Kannada | one akshara, including conjuncts (ಪು · ಸ್ತ · ಕ) | vowel signs on top, consonants below, `ಅ ಆ` switches to vowels |
| Tamil | one letter as written; pulli letters are separate (அ · ம் · மா) | same layout, `அ ஆ` switches to vowels |
| Urdu | one letter (ک · ت · ا · ب); ھ counts as a letter | right-to-left alphabet |

To add a language, add a file in `js/lang/` (alphabet, keyboard, difficulty tiers and words) and register it in `js/app.js`. The engine needs no changes.

## ⚠️ Before launch: review the word lists

The word lists in `js/lang/*.js` are **drafts**. A fluent reader must check every word for spelling, common usage and suitability. Each word has an English gloss after `|` to make review faster.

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
