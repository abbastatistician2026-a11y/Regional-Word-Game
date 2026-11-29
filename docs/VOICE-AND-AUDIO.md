# Voice and pronunciation

## What players hear now

Every 🔊 button works in this order:

1. **A recorded clip, if one exists.** The app looks in `audio/<language>/index.json`. Today these files are empty (`{}`), so this step is skipped.
2. **The phone's own voice (text-to-speech).** The app picks the best voice the phone has for the language and **prefers a male voice**, at its natural pitch. Single letters are said more slowly than words, so each sound is clear. The **Voice** setting (Menu → Settings) has two choices:

| Setting | What it does |
|---|---|
| Natural (default) | Calm and clear, slightly slower than normal speech |
| Slow & clear | Slower again, for careful listening |

**Limits of phone voices:** on most Android phones, Chrome offers only the voice chosen in the phone's settings, so the app cannot always pick a male one itself. Players can choose one in Settings → Accessibility → Text-to-speech → Google → ⚙ → Install voice data → pick a male voice for each language. Many phones also have no Urdu voice.

## Getting the same male voice on every phone

Add recorded clips. Then every player hears the same clear voice, even offline and even without a voice installed.

### Option A: generate clips (about one hour, nearly free)

1. In the Google Cloud console, create a project.
2. Enable **Cloud Text-to-Speech API**.
3. Create an **API key**. Restrict it to that API.
4. Run this on your computer, inside the project folder:

```bash
GOOGLE_TTS_KEY=your-key node tools/make-audio.mjs all
```

5. Listen to a few clips in `audio/ta/` and the other folders. The tool uses a male WaveNet voice for each language (for example `ta-IN-Wavenet-B`) at natural pitch. To adjust the sound:
   - `PITCH=-2` sounds a little deeper;
   - `RATE=0.8` is slower;
   - `VOICE=hi-IN-Wavenet-C` picks a different male voice;
   - delete a folder's clips and run again.
6. In `sw.js`, change `VERSION`, then commit and push.

All words in all five languages come to about 2,100 short clips, roughly 12–18 MB in total. At the time of writing that is well inside Google's free monthly allowance. Check current pricing before you run it.

### Option B: real recordings (best quality)

Ask a male voice artist or a teacher with clear pronunciation to read each word and letter, then:

1. Save each recording as an mp3 file, for example `audio/ta/12.mp3`.
2. List each file in `audio/ta/index.json` like this: `{ "மயில்": "12.mp3", "பால்": "13.mp3" }`.
3. To get the list of every word and letter to record, run `node tools/make-audio.mjs list ta > ta-words.txt`. This needs no key.

You can mix both options: recordings for some words, generated clips for the rest.

## Offline

The clips are cached the first time each one plays. To make every clip available offline from the start, add the `audio/` files to the `FILES` list in `sw.js`. This makes the first download larger.
