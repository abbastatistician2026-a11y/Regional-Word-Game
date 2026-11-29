# Voice and pronunciation

## What players hear now

Every 🔊 button works in this order:

1. **A recorded clip, if one exists.** The app looks in `audio/<language>/index.json`. Today these files are empty (`{}`), so this step is skipped.
2. **The phone's own voice (text-to-speech).** The app picks the best voice the phone has for the language. It prefers Google, "Natural" and "Neural" voices in the exact language (for example Tamil, India). It then applies the player's **Voice** setting (Menu → Settings):

| Setting | What it does |
|---|---|
| 🧒 Child-like (default) | A higher, brighter pitch and a little slower |
| 🐢 Slow & clear | Normal pitch and slower, for careful listening |
| 🗣️ Natural | The voice as it is |

Single letters are always said more slowly than words, so each sound is clear.

**Limits of phone voices:**

- The voice changes from phone to phone.
- Raising the pitch makes an adult voice sound younger, but not like a real child.
- Many phones have no Urdu voice. Some have no Kannada voice until the player installs one (Settings → Accessibility → Text-to-speech → Google → Install voice data).

## Getting a real child-like voice on every phone

Add recorded clips. Then every player hears the same clear voice, even offline and even without a voice installed.

### Option A: generate clips (about one hour, nearly free)

1. In the Google Cloud console, create a project.
2. Enable **Cloud Text-to-Speech API**.
3. Create an **API key**. Restrict it to that API.
4. Run this on your computer, inside the project folder:

```bash
GOOGLE_TTS_KEY=your-key node tools/make-audio.mjs all
```

5. Listen to a few clips in `audio/ta/` and the other folders. To adjust the sound:
   - `PITCH=6` sounds younger and `PITCH=2` sounds closer to an adult (the default is 4);
   - `VOICE=ta-IN-Wavenet-A` picks a specific voice;
   - delete a folder's clips and run again.
6. In `sw.js`, change `VERSION`, then commit and push.

All words in all five languages come to about 2,100 short clips, roughly 12–18 MB in total. At the time of writing that is well inside Google's free monthly allowance. Check current pricing before you run it.

### Option B: real recordings (best quality)

Ask a child (with a parent's written permission) or a voice artist to read each word and letter, then:

1. Save each recording as an mp3 file, for example `audio/ta/12.mp3`.
2. List each file in `audio/ta/index.json` like this: `{ "மயில்": "12.mp3", "பால்": "13.mp3" }`.
3. To get the list of every word and letter to record, run `node tools/make-audio.mjs list ta > ta-words.txt`. This needs no key.

You can mix both options: recordings for some words, generated clips for the rest.

## Offline

The clips are cached the first time each one plays. To make every clip available offline from the start, add the `audio/` files to the `FILES` list in `sw.js`. This makes the first download larger.
