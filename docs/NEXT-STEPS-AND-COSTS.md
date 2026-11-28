# From here to Google Play: next steps and costs

*For StatsTech · Word Games India. Prices are approximate as of late 2026 and change over time, so check each provider before paying. ₹ amounts use about ₹85 = US$1.*

---

## The short version

| | Minimum to launch | Recommended launch |
|---|---|---|
| **One-time** | ~₹2,700 (Play account + domain) | ~₹25,000–55,000 (adds word review, legal review, trademark) |
| **Every month** | ₹0 | ₹0–700 |
| **Every year** | ~₹700–1,000 (domain renewal) | ~₹2,500–3,500 (domain + optional work email) |
| **Time** | About 3–5 weeks, mainly Google's 14-day testing rule | About 5–8 weeks |

---

## Step-by-step checklist

### Week 1: accounts and domain
| ☐ | Step | Cost | Time |
|---|---|---|---|
| ☐ | Turn on **2-step verification** for statstech2023@gmail.com and GitHub | Free | 15 min |
| ☐ | Buy a **domain**, for example `wordgamesindia.in` (GoDaddy, Hostinger, Namecheap, BigRock) | ₹500–900 first year (.in), ₹900–1,300 (.com) | 30 min |
| ☐ | Point the domain to **GitHub Pages** and tick "Enforce HTTPS" (PUBLISHING.md §1) | Free | 1 hour plus up to 24 hours waiting |
| ☐ | Decide: **personal** or **organisation** Play account (see the box below) | Free decision | – |
| ☐ | Create the **Google Play developer account** | **US$25 once (~₹2,100–2,200)** | 1 hour plus 1–3 days identity check |

> **Personal or organisation account?**
> - **Organisation (StatsTech):** needs a free **D-U-N-S number** (apply at dnb.com, 1–4 weeks). The developer name shows as StatsTech, and there's **no 12-tester rule**. Recommended if StatsTech is a registered business.
> - **Personal:** faster to open, but new personal accounts must run a **closed test with at least 12 testers for 14 days in a row** before going public.

### Week 1–2: turn on the cloud features
| ☐ | Step | Cost | Time |
|---|---|---|---|
| ☐ | Create the **Firebase** project, turn on Google sign-in and Firestore, and publish `firestore.rules` (README → "Google sign-in and cloud save") | Free (Spark plan) | 1–2 hours |
| ☐ | Turn on **App Check** (blocks fake traffic) | Free tier; may need a billing account on file, with no charge at small scale | 30 min |
| ☐ | Set up **reminders**: VAPID keys and GitHub secrets (PUBLISHING.md §2.4) | Free | 30 min |
| ☐ | Paste the Firebase config into `js/firebase-config.js` and the push key into `js/app-config.js` | Free | 10 min |

### Week 2: content and legal quality
| ☐ | Step | Cost | Time |
|---|---|---|---|
| ☐ | **Native-speaker review** of each word list and Script Course (Hindi, Kannada, Tamil, Urdu): spelling, meanings and pronunciation guides | ₹2,000–6,000 per language from a freelance teacher or translator, so ₹8,000–24,000 in total (or free from fluent friends) | 1 week |
| ☐ | **Legal review** of `privacy.html` and `terms.html` by a lawyer familiar with India's DPDP Act | ₹5,000–20,000 (recommended, especially because the app shows learning estimates) | 1 week |
| ☐ | **Trademark** "Word Games India" or a more distinctive brand name (optional). Government fee per class: **₹4,500** for individuals, startups and small enterprises, or **₹9,000** for others. Classes 9 (apps) and 41 (education and entertainment) are usual. Very descriptive names can be hard to register. | ₹4,500–18,000 plus optional attorney ₹2,000–8,000 | Filing 1 day; registration takes months |

### Week 2–3: build and test the Android app
| ☐ | Step | Cost | Time |
|---|---|---|---|
| ☐ | Install Node.js and Java 17 on a computer, and run **Bubblewrap** (PUBLISHING.md §3) | Free | 2–3 hours |
| ☐ | **Back up the signing keystore** and passwords in two safe places | Free | 15 min |
| ☐ | Upload to **Internal testing**, put the SHA-256 fingerprint into `.well-known/assetlinks.json`, and check there's no browser bar | Free | 1 hour |
| ☐ | Fill in **Store listing** (text in `play-store/listing.md`, images in `play-store/images/`) | Free | 1 hour |
| ☐ | Complete **App content**: privacy policy, Data safety, content rating, target audience 13+, ads "No", account deletion URL (answers in PUBLISHING.md §5) | Free | 1–2 hours |
| ☐ | Work through the **phone checklist** (PUBLISHING.md §6) on 2–3 real Android phones | Free (friends' phones) | 2 hours |

### Week 3–5: testing, then launch
| ☐ | Step | Cost | Time |
|---|---|---|---|
| ☐ | **Closed testing** with 15–20 friends (12+ must stay opted in for 14 days on a personal account) | Free | 14 days |
| ☐ | Fix anything in Play's **Pre-launch report** and testers' feedback | Free | As needed |
| ☐ | Apply for **Production**. Google's review usually takes a few days. | Free | 1–7 days |
| ☐ | 🎉 **Launch**: share in WhatsApp and Telegram groups, language-learning communities and college groups | ₹0, or optional ads ₹2,000+ | Ongoing |

### After launch (months 1–3)
| ☐ | Step | Cost |
|---|---|---|
| ☐ | Watch Play Console statistics (installs, uninstalls, ratings) and the Firebase feedback collection weekly | Free |
| ☐ | Reply to every review in the first months, because it builds trust | Free |
| ☐ | Grow word lists in batches of 100–200 reviewed words | Reviewer time |
| ☐ | Use the opt-in **research totals** to check the learning estimates against real data (see below) | Free |
| ☐ | When you have steady daily players (for example 300–500 a day), apply for **AdSense**, then add the one-time **"Remove ads"** purchase (PUBLISHING.md, "Ads and the paid ad-free version") | Free to apply; Google takes a share of purchases (usually 15% for small developers) |

---

## Running costs in detail

| Service | Free allowance | When you might pay | Likely cost |
|---|---|---|---|
| GitHub (code and website) | Free for public repositories | Never for this app | ₹0 |
| GitHub Actions (reminders) | Unlimited for public repos; 2,000 min/month for private | Reminders use about 90 min/month | ₹0 |
| Firebase Auth (sign-in) | Generous free tier for Google sign-in | Very large scale only | ₹0 |
| Firestore (cloud saves, feedback, research) | 50,000 reads and 20,000 writes a day | Roughly beyond several hundred daily signed-in players | ₹0 → a few hundred ₹ a month on the Blaze plan |
| Domain | – | Yearly renewal | ₹700–1,300 a year |
| Professional email (optional), for example `hello@wordgamesindia.in` | Gmail is free | If you want a branded address | ~₹140–170 per user per month (Google Workspace) |

**Tip:** if you move Firebase to the pay-as-you-go **Blaze** plan, set a **budget alert** (for example ₹500 a month) in Google Cloud Billing, so you're warned before any surprise.

---

## Money, tax and business (please confirm with a CA)

- **AdSense and in-app purchase income** is business income for StatsTech; keep simple records from day one.
- **GST registration** is generally needed only above the turnover threshold (₹20 lakh for services in most states). Rules for income from Google (a foreign company) have special cases, so ask a **Chartered Accountant** before you start earning.
- Google pays AdSense and Play earnings to a bank account in your name or StatsTech's, so set this up in the payment profile.

---

## Turning the data into insights (the StatsTech advantage)

The app is ready to support real learning research once players opt in to **Help research** (Settings):

1. **Collect:** each opted-in phone sends one anonymous daily row (minutes, levels, answers, correct answers, new words, language). Read them in Firebase → Firestore → `research`.
2. **Export:** use Firebase's export to BigQuery or Google Sheets (free at small scale).
3. **Analyse:** for example, how accuracy changes with days of practice, and whether players who spread practice over more days remember more. Mixed-effects or survival models fit this kind of data well.
4. **Calibrate:** replace the cautious starting assumptions in `js/stats-model.js` (`project`, `practise`) with values estimated from your own players. Keep showing ranges, never certainties.
5. **Publish insights** (optional): an anonymised "What 10,000 learners taught us" report is great marketing for StatsTech. Report only aggregates, and say so in the privacy policy, which already allows anonymous research use.

---

## Who to contact for help

| Need | Where |
|---|---|
| Play Console questions | support.google.com/googleplay/android-developer |
| Firebase questions | firebase.google.com/support |
| Bubblewrap problems | github.com/GoogleChromeLabs/bubblewrap (Issues) |
| Trademark filing | ipindia.gov.in |
| D-U-N-S number | dnb.com (search "D-U-N-S request") |
