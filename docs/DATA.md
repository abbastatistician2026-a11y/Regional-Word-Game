# Player data: what is collected, where it is kept, how to download it

## 1. What is collected, and where it lives

| Data | When | Where | Who can read it |
|---|---|---|---|
| Progress, streaks, Word Book, settings, name, age group, gender, country | Always, as people play | **On the phone only** (browser storage) | Only that phone |
| A copy of the above | Only if the player **signs in** (Google or email) | Firestore → `players` collection, one document per account | Only that player (database rules). You can see it in the Firebase console, but it is personal data: leave it alone unless the player asks for help |
| **Anonymous daily totals**: day, language learned, language spoken, minutes, levels, answers, correct answers, new words, a random install code, and the optional age group, gender and country | Only if the player tapped **"Allow"** on the first screen (or turned on "Help research" in Settings) | Firestore → `research` collection, one row per phone per day, sent the day after | Only you, in the Firebase console or with the download tool. Never the name or email |
| **Feedback**: star rating, tags, comment, language, number of puzzles finished | Only when a player sends feedback | Firestore → `feedback` collection | Only you |
| **Reminder address**: notification address, reminder choice, language, last day played | Only if reminders are turned on | Firestore → `pushSubs` collection | Only the reminder sender |

The app cannot read other players' data, and nobody can read `research`, `feedback` or `pushSubs` from the app. This is enforced by `firestore.rules`.

## 2. Look at it in the browser (no setup)

Firebase console → **Firestore Database** → **Data** → click `research` or `feedback` to see the rows. This is fine for a quick look, but there is no download button here.

## 3. Download it as spreadsheets (CSV)

### One-time setup on your computer (10 minutes)
1. Install **Node.js** (nodejs.org, the LTS version).
2. Download the project folder from GitHub (Code → Download ZIP) and unzip it, or use the copy you already have.
3. Create a key: Firebase console → ⚙ **Project settings → Service accounts → Generate new private key → Generate key**. A `.json` file downloads.
   - **This key gives full access to your database.** Keep it **outside** the project folder (for example in your Documents folder), never email it, upload it or commit it, and delete and regenerate it if it ever leaks.
4. Open a terminal in the project folder and run once:

```bash
npm install --no-save firebase-admin@13
```

### Every time you want the data

On macOS or Linux:

```bash
GOOGLE_APPLICATION_CREDENTIALS=/full/path/to/your-key.json node tools/export-data.mjs
```

On Windows (PowerShell):

```bash
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\full\path\to\your-key.json"; node tools/export-data.mjs
```

To download only recent days, add `--since 2026-12-01` at the end.

The files appear in the `exports` folder:
- `research-<date>.csv`, one row per phone per day;
- `feedback-<date>.csv`.

They open in Excel, Google Sheets, R or Python. The `exports` folder is never committed to GitHub.

## 4. Using it responsibly
- **Report only totals or averages**, never single rows, and only for groups of at least 20 people, so no one can be recognised.
- **Keep the CSV files private** on your computer. Delete old exports you no longer need.
- **If a player asks for their data to be deleted**, their cloud save is removed with Manage account → Delete. Research rows contain no name or email, so they cannot be linked back to a person.
- **If you start collecting anything new**, update `privacy.html` and the Play Data safety form first.
