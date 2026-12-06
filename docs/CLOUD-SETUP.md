# Cloud setup: Google sign-in, cloud save and App Check

*For a **new** Firebase project. Do every step with your **private admin email**, unless a step says otherwise. Time: about 1 hour. Cost: free.*

Order matters: **App Check is turned on in the app first, checked, and only then enforced.** Enforcing before the app sends App Check tokens blocks every request ("Could not reach the cloud").

---

## Step 1: Create the project (5 min)

1. Open **console.firebase.google.com** → **Create a project**.
2. Name: `Word Games India`. Note the **project ID** Firebase shows under the name (for example `word-games-india-1a2b3`).
3. **Google Analytics:** turn it **off**. The app does not use it, and leaving it off keeps the privacy policy simple.
4. Click **Create project**.

## Step 2: Register the web app and copy its config (5 min)

1. On the project home page, click the **Web** icon `</>`.
2. App nickname: `Word Games India web`. **Do not** tick "Firebase Hosting" (you use Netlify). Click **Register app**.
3. Firebase shows a block of code with `const firebaseConfig = { ... }`. Copy the six values:
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `storageBucket`
   - `messagingSenderId`
   - `appId`
4. In the repository, open `js/firebase-config.js` and **replace all six values** with the new ones. The old ones belong to the project you deleted and will not work. Leave `appCheckSiteKey: ''` for now.

You can find these values again any time: ⚙ **Project settings → General → Your apps**.

## Step 3: Turn on Google sign-in (5 min)

1. **Build → Authentication → Get started.**
2. **Sign-in method** tab → **Google** → switch **Enable** on.
3. **Project support email:** choose your admin email for now (Step 8 explains how to show statstech2023 instead) → **Save**.
4. **Email sign-in** uses a 6-digit code sent by small server functions, not Firebase's Email/Password provider. Set it up with **docs/EMAIL-CODE-SIGNIN.md** after this guide.
5. **Settings** tab → **Authorized domains** → **Add domain**, and add each of these:
   - `wordgameindia.statstech.in`
   - your Netlify address, for example `word-games-india.netlify.app`

   `localhost` is already listed.

## Step 4: Create the database and its rules (10 min)

1. **Build → Firestore Database → Create database.**
2. **Location:** `asia-south1 (Mumbai)`. It cannot be changed later.
3. Choose **Start in production mode** → **Create**.
4. Open the **Rules** tab. Delete everything there, paste the whole content of `firestore.rules` from the repository, then click **Publish**.

## Step 5: Deploy and test sign-in, before App Check (10 min)

1. Commit and push `js/firebase-config.js`. Netlify deploys in about a minute.
2. On your phone, open `https://wordgameindia.statstech.in`. If the old version shows, pull down to reload, or close and reopen the app.
3. Menu → **Settings → Account → Sign in with Google**. Choose your account.
4. Play one level, then open Settings again. It should say **"☁️ All progress saved"**.
5. In Firebase → **Firestore Database → Data**, a `players` collection now holds one document.

**If this step fails, stop here and fix it first.** App Check is not the cause, because it isn't on yet. Check that:
- the six config values are from the new project;
- your domain is in **Authorized domains**;
- the rules were published.

## Step 6: App Check: create the reCAPTCHA key and add it to the app (15 min)

App Check proves to Firestore that a request really comes from your app, not from someone's script.

### 6a. Create a reCAPTCHA Enterprise key in the same project

1. Open **console.cloud.google.com**. At the top, pick the **same project** as Firebase (same project ID as in Step 1).
2. Search for **reCAPTCHA** and open **Security → reCAPTCHA**. If asked, click **Enable** for the reCAPTCHA Enterprise API.
   - If Google asks you to link a **billing account**, it's safe to add one. At the time of writing the first 10,000 checks a month are free, and App Check reuses each check for an hour, so a small app stays far below that.
   - Then set a **budget alert** (Billing → Budgets & alerts, for example ₹100) so you're warned before any charge.
3. Click **Create key**:
   - **Display name:** `Word Games India web`
   - **Application type:** Web
   - **Domains:** add `wordgameindia.statstech.in` and your Netlify address (for example `word-games-india.netlify.app`)
   - **Checkbox challenge:** **No** (leave it as a score-based key; players should never see a puzzle)
   - Click **Create key**.
4. Copy the **key ID**. It starts with `6L…`. This is the **site key**. It is not secret; it is meant to be in the website.

> The key you made before was in the deleted project, so it no longer works. Make a new one here.

### 6b. Register the key in Firebase App Check

1. Firebase console → **Build → App Check** → **Apps** tab.
2. Click your web app → **reCAPTCHA Enterprise** → paste the site key. Leave the token time to live at the default → **Save**.
3. **Do not** click "Enforce" yet.

### 6c. Put the key in the app

1. In `js/firebase-config.js`, set `appCheckSiteKey: '6L…your key…'`.
   - It goes **here only**, not in `js/app-config.js`. The `pushPublicKey` field there is for reminder notifications, which use a different kind of key.
2. Commit and push. Netlify deploys.
3. On your phone, reopen the app (pull down to reload in the browser), sign in, and play a couple of levels.

## Step 7: Check the numbers, then enforce (wait 15 minutes to 1 day)

1. Firebase → **App Check → APIs** tab → **Cloud Firestore**. The chart shows the last requests:
   - **Verified requests** should be close to 100% of your recent traffic.
   - **Unverified: outdated client requests** come from phones still running the old version. Reopen the app on those phones.
   - **Unverified: invalid requests** mean the key or domain is wrong. Check Step 6 (same project, domain added to the key, key pasted correctly).
2. When recent requests are verified, click **Enforce** for **Cloud Firestore** → confirm.
3. Test again on your phone: sign in, play, and check Settings shows **"All progress saved"**.
4. Leave **Authentication** unenforced. Only Firestore holds the data that needs protecting.

**If the chart shows "Unverified: invalid requests":** the app sends a token, but the reCAPTCHA check behind it fails. Open the site on a computer, press F12 → **Console**, reload, and read the line that starts with **"App Check"**. Then check, in this order:

1. **Same project:** at the top of the reCAPTCHA page in Google Cloud, the project ID must match `projectId` in `js/firebase-config.js`.
2. **Key type:** the key's details must show a **score-based** website key, with **no checkbox challenge**, **not** a "WAF" or "Express" key. If it's wrong, create a new score-based key.
3. **Domains on the key:** the exact address you open (for example `wordgameindia.statstech.in`, or `word-games-india.netlify.app`) must be in the key's domain list, without `https://` or a trailing `/`. Allow up to 30 minutes after editing domains.
4. **Same key in both places:** Firebase → App Check → Apps → your web app → **reCAPTCHA Enterprise** shows exactly the same key as `appCheckSiteKey`. It must be registered on the **reCAPTCHA Enterprise** tab, not the "reCAPTCHA" (v3) tab.
5. **Classic v3 key:** if the key was made at google.com/recaptcha/admin (a "reCAPTCHA v3" key, which comes with a secret key), either make an Enterprise key as in Step 6a, or set `appCheckProvider: 'v3'` and register it under the **reCAPTCHA** tab with its secret key.

**If it shows "Could not reach the cloud" after enforcing:** click **Unenforce** (the game keeps working on the phone meanwhile), then check the App Check metrics as in point 1.

### Testing on a computer (optional)

On `localhost` the app uses an App Check **debug token** instead of reCAPTCHA:

1. Open the browser console.
2. Copy the line `App Check debug token: …`.
3. Add it in Firebase → **App Check → Apps → ⋮ → Manage debug tokens**.

Never share this token.

## Step 8: Show statstech2023@gmail.com instead of your admin email

Google shows the **support email** on the Google sign-in screen, in the "developer info" for your app. Firebase only lets you pick **the email you're signed in with**, or a **Google Group** you manage. You have two ways to show statstech2023 instead.

### Option A (recommended): let statstech2023 choose itself

1. Firebase → ⚙ **Project settings → Users and permissions → Add member**:
   - Email: `statstech2023@gmail.com`
   - Role: **Editor**
   
   Accept the invitation in that Gmail.
2. In a **separate browser profile** (or private window), sign in to console.firebase.google.com as **statstech2023**, then open the project.
3. **Authentication → Sign-in method → Google → Project support email** → choose `statstech2023@gmail.com` → **Save**.
   - If the email is not in the list, change its role to **Owner** in point 1 and try again.
4. Also set the sign-in screen's branding: Google Cloud console → **APIs & Services → OAuth consent screen** (also called **Branding**).
   - App name: `Word Games India`
   - User support email: `statstech2023@gmail.com`
   - Developer contact: `statstech2023@gmail.com`
   - Home page: `https://wordgameindia.statstech.in`
   - Privacy policy: `https://wordgameindia.statstech.in/privacy.html`
   
   Save. The Google sign-in window then shows your app's name instead of `…firebaseapp.com`.

Your admin email stays the project **owner** and stays hidden. Keep 2-step verification on statstech2023, because it can now change the project.

### Option B: a Google Group

1. Signed in as the admin email, go to **groups.google.com → Create group**:
   - Name: `StatsTech Support`
   - Email: for example `statstech-support@googlegroups.com`
2. Add `statstech2023@gmail.com` as a member.
3. Choose the group as the support email in Step 3 and in the OAuth consent screen.

Players see the group address, and messages to it arrive in statstech2023's inbox.

---

## About the messages in the browser console

| Message | What it means | Action |
|---|---|---|
| Content Security Policy notice about an inline script, during sign-in | Google's sign-in window runs its own small scripts, which the app's security rules don't need to allow. | None. It doesn't affect sign-in or saving. |
| `Cross-Origin-Opener-Policy policy would block the window.closed call` | A known, harmless warning from Firebase's sign-in popup. | None |
| `App Check debug token: …` | Only on localhost (see Step 7). | Optional: add it as a debug token |
| `exchangeRecaptchaEnterpriseToken … 400`. To see why: F12 → **Network** → click that request → **Response**. If it says `"App not registered: 1:…:web:…"` | App Check has no **reCAPTCHA Enterprise** registration for the web app whose App ID is in `firebase-config.js`: the dialog wasn't saved, the key is under the plain "reCAPTCHA" option, or it's registered on another web app. | App Check → Apps → the app with that App ID → **reCAPTCHA Enterprise** → paste the key → **Save** |
| `AppCheck: … 403` or `Requests from referer … are blocked` | The reCAPTCHA key is from another project, or your domain isn't on the key. | Redo Step 6a |

---

## Checklist

- ☐ New project created; Google Analytics off
- ☐ Six config values from the new project in `js/firebase-config.js`
- ☐ Google sign-in enabled; `wordgameindia.statstech.in` and the Netlify address in Authorized domains
- ☐ Firestore in `asia-south1`; `firestore.rules` published
- ☐ Sign-in and "All progress saved" work **before** App Check
- ☐ reCAPTCHA Enterprise key created in the **same** project, with both domains
- ☐ Key registered in App Check **and** pasted into `appCheckSiteKey`
- ☐ App Check metrics show verified requests
- ☐ Firestore **enforced**, then tested again
- ☐ Support email and OAuth consent screen set to statstech2023
