# Email sign-in with a 6-digit code: one-time setup

Players tap **Settings → Account → Sign in with email**, type their email and get a 6-digit code **from statstech2023@gmail.com**. Typing the code signs them in, and a new email creates an account. They stay signed in on that phone until they tap **Sign out**.

The code is sent by two small server functions in `functions/index.js`. You deploy them once from your computer. Time: about 45 minutes.

---

## 1. Turn on pay-as-you-go (Blaze) in Firebase
Server functions need the Blaze plan. Small apps stay inside the free monthly allowance (currently 2 million function calls), but a card must be on file.

1. Firebase console → bottom left **Upgrade** → **Blaze** → link or create a billing account.
2. Set a **budget alert**: Google Cloud console → **Billing → Budgets & alerts → Create budget**, for example ₹100 a month, with email alerts.

## 2. Create a Gmail app password for statstech2023@gmail.com
The functions send the email through this Gmail account. Google needs an **app password** for this, not the normal password.

1. Sign in to **myaccount.google.com** as **statstech2023@gmail.com**.
2. **Security → 2-Step Verification:** turn it on if it is off.
3. Search for **App passwords** in the account settings, then create one named `Word Games`.
4. Copy the **16-letter password**. You will paste it in step 4, and you never need it again after that.

## 3. Install the tools on your computer (once)
1. Install **Node.js** (LTS) from nodejs.org.
2. In a terminal, install the Firebase tools:

```bash
npm install -g firebase-tools
```

3. Sign in with your **admin email** (the Firebase project owner):

```bash
firebase login
```

## 4. Connect the project folder and save the two secrets
1. Download the project from GitHub (Code → Download ZIP), unzip it, and open a terminal **inside that folder**.
2. Choose your Firebase project (`wordgamesindia`) when asked:

```bash
firebase use --add
```

3. Save the Gmail address. When asked, type `statstech2023@gmail.com`:

```bash
firebase functions:secrets:set GMAIL_USER
```

4. Save the app password. When asked, paste the 16-letter password from step 2:

```bash
firebase functions:secrets:set GMAIL_APP_PASSWORD
```

These are stored safely in Google Cloud Secret Manager, never in the code.

## 5. Deploy the functions
1. Install the functions' libraries:

```bash
cd functions && npm install && cd ..
```

2. Deploy. If it asks to enable Cloud Functions, Cloud Build or Artifact Registry, answer **yes**. The first deploy takes a few minutes.

```bash
firebase deploy --only functions
```

## 6. Allow the functions to sign players in (one setting)
1. Google Cloud console (same project) → **IAM & Admin → IAM**.
2. Find the account ending **`-compute@developer.gserviceaccount.com`** → ✏️ **Edit** → **Add another role** → **Service Account Token Creator** → **Save**.

Without this, the code is checked but sign-in fails.

## 7. Test it
1. Open the app → **Settings → Account → Sign in with email**.
2. Enter your own email, then type the code from the email (check spam the first time).
3. Close and reopen the app: you should still be signed in.

---

## Good to know
- **Limits:**
  - a code works for 10 minutes;
  - 5 wrong tries cancel it;
  - one code a minute and 5 an hour per email address;
  - Gmail sends up to about 500 emails a day, plenty for testing and launch.
  
  If you grow beyond that, the functions can switch to an email service.
- **Only your real app can call the functions** (App Check is enforced). If testers see "Could not check this app", App Check is not set up correctly (see CLOUD-SETUP.md).
- **"Email sign-in is not switched on yet"** in the app means the functions are not deployed, or were deployed to another project.
- **Updating the functions later:** change `functions/index.js`, then run `firebase deploy --only functions` again.
- **Codes are stored only in scrambled (hashed) form** in Firestore's `loginCodes` collection, which no app user can read, and are deleted once used or expired.
