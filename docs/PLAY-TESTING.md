# From here to Play testing (Cloudflare hosting, Android app, Play Console)

Do the parts in order. Use your **private admin email** for every account.

---

## Part A: Move the website to Cloudflare Pages (about 45 minutes, free)

The Play app is your website in an Android shell, so the website must be reliable before anyone tests. Netlify's free credits have run out, so the site moves to Cloudflare. The address stays `wordgameindia.statstech.in`, so nothing else changes.

1. **Put the finished work on `main`.** GitHub → your repository → **Pull requests → New pull request**:
   - **base:** `main`
   - **compare:** `claude/sweet-lovelace-ngei5k`
   
   Click **Create pull request**, then **Merge**. (Claude can open this pull request for you if you ask.)
2. **Sign up** at **dash.cloudflare.com**, then go to **Workers & Pages → Create → Pages → Connect to Git**.
   - Allow Cloudflare to see your GitHub and choose the `Regional-Word-Game` repository.
3. **Build settings:**
   - **Production branch:** `main`
   - **Framework preset:** None
   - **Build command:**
     ```
     mkdir -p dist && cp -r index.html about.html contact.html privacy.html terms.html delete-account.html manifest.json sw.js _headers css js icons audio .well-known dist/
     ```
   - **Build output directory:** `dist`
   
   Click **Save and Deploy**.
4. When it says **Success**, open the `….pages.dev` address it shows and check that the game works.
5. **Connect your address.** In the Pages project → **Custom domains → Set up a custom domain** → type `wordgameindia.statstech.in` → Continue. Cloudflare shows a **CNAME** target (your `….pages.dev` address).
6. **Point GoDaddy at Cloudflare.** GoDaddy → My Products → statstech.in → **DNS** → find the existing **CNAME** record named `wordgameindia` (it points to Netlify) → **Edit**:
   - change the **Value** to the `….pages.dev` address;
   - save.
   
   Do not touch the TXT record from Search Console.
7. **Wait** until Cloudflare shows the custom domain as **Active**, usually minutes and sometimes a few hours. Then open `https://wordgameindia.statstech.in` on your phone; it should load with a padlock.
8. **In Netlify**, remove `wordgameindia.statstech.in` from the old project (Domain management), or delete the project.

Sign-in, App Check and the Firebase settings keep working, because the address is the same.

---

## Part B: Build the Android app (about 30 minutes, free)

### Easiest way: PWABuilder (no installing)
1. Open **pwabuilder.com**, enter `https://wordgameindia.statstech.in` and click **Start**.
2. Click **Package for stores → Android → Generate package**, and set:
   - **Package ID:** `com.statstech.wordgamesindia`
   - **App name:** `Word Games India`
   - **Short name:** `Word Games`
   - **Version:** `1`, version name `1.0.0`
   - **Signing key:** *Create new*. Fill in your name and StatsTech.
3. Download the zip. It contains:
   - the **`.aab`** file (what you upload to Play);
   - the **signing key** (`.keystore`) and a text file with its **passwords**.
4. **Back up the signing key and passwords in two safe places** (for example a USB drive and a private cloud folder). If you lose them, you can never update the app.

(Alternative for developers: Bubblewrap, described in PUBLISHING.md §3.)

---

## Part C: Play Console (about 2 hours of forms, then waiting)

### C1. Create the app
**Home → Create app** and enter:
- **Name:** Word Games India
- **Default language:** English (India)
- **App or game:** Game
- **Free or paid:** Free

Accept the declarations.

### C2. Fill in "Set up your app" (Dashboard)
| Section | What to choose |
|---|---|
| App access | All functionality is available without special access (sign-in is optional) |
| Ads | No, my app does not contain ads |
| Content rating | Fill in the questionnaire honestly (Category: game/puzzle). No violence, no gambling, no user-to-user chat |
| Target audience | 13–15, 16–17 and 18+ (not under 13) |
| News app | No |
| Data safety | Copy the table in PUBLISHING.md §5: account name/email (if signed in), anonymous app activity (after "Allow"), optional age group/gender/country, reminder address, feedback. Encrypted in transit: Yes. Deletion: Yes |
| Government / financial / health | No |
| Privacy policy | `https://wordgameindia.statstech.in/privacy.html` |
| Account deletion | Web link: `https://wordgameindia.statstech.in/delete-account.html` |
| App category | Game → Word |
| Store listing | Texts in `play-store/listing.md`; icon, feature graphic and screenshots in `play-store/images/` |
| Countries | India, plus any others you want (see the trader note) |

### C3. Internal testing first (you and a few friends, ready in minutes)
1. **Testing → Internal testing → Testers:**
   - make an email list with your own Gmail and 2–3 friends;
   - copy the **join link**.
2. **Create new release.**
   - Accept **Play App Signing** when asked.
   - Upload the `.aab`, enter release name `1.0.0` → **Next → Save → Roll out**.
3. On your phone, open the join link → **Accept** → install from the Play Store.

### C4. Remove the browser bar (link the app to the website)
1. Play Console → **Test and release → Setup → App integrity → App signing** → copy the **SHA-256 certificate fingerprint** of the **App signing key**.
2. Send it to Claude, or paste it yourself into `.well-known/assetlinks.json` in place of `REPLACE-WITH-SHA256…`. The fingerprint is not secret.
3. Merge to `main`, which deploys through Cloudflare. Then close and reopen the app on your phone: the address bar at the top should be **gone**. If it still shows, wait 10 minutes and reinstall.

### C5. Closed testing: the 12 testers for 14 days
1. Create a **Google Group** (groups.google.com) such as `wordgames-testers` and add 15–20 testers' Gmail addresses.
2. **Testing → Closed testing → Create track** (or use "Alpha") → **Testers** → add the Google Group.
3. **Create release → Add from library** (the same `.aab`) → roll out. The first closed release goes to **Google review**, which can take a few days.
4. Once approved, send everyone the **opt-in link**. They tap **Become a tester**, then install from the Play Store.
5. Ask them to play a little most days and to use the in-app feedback.
6. Keep **12 or more opted in for 14 days in a row**. Play Console's dashboard shows the count and the days.

### C6. Apply for production
After the 14 days, the Dashboard shows **Apply for production**. Answer honestly how you found testers, what feedback you got and what you changed. Approval usually takes a few days.

---

## Each time you update the game
- **Website changes** (games, words, fixes): merge to `main`. Cloudflare updates the site and the app shows the new version, with no new upload.
- **Only a new `.aab`** is needed when Google requires a newer Android version (Play Console warns you), or when you change the app's name or icon. Use the **same signing key**.
