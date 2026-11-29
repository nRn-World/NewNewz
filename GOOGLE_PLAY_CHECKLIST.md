# Google Play Release Checklist — NewNewz (`nrnworld.newnewz`)

Everything in the codebase is configured for Google Play (`targetSdkVersion 36`, `minSdkVersion 24`, Android 15/16 Edge-to-Edge insets, adaptive launcher icons, native splash screen, strict HTTPS, in-app Privacy link, and Play Payments Policy compliance).

## 1. Build & Download Your Signed `NewNewz.aab`
Google Play requires an **Android App Bundle (`.aab`)**, not an `.apk`.

1. Go to **GitHub → Actions → `Build Google Play Bundle (NewNewz.aab)` → Run workflow**.
2. Once green, download the **`NewNewz-Play-Bundle`** artifact containing **`NewNewz.aab`** (automatically signed and verified with `bundletool validate`).
3. **Important (Signing Key):**
   - For maximum safety, back up your upload keystore (`.p12`) offline and store `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASS`, and `ANDROID_KEY_ALIAS` in **GitHub → Settings → Secrets and variables → Actions**.
   - Enable **Play App Signing** in Google Play Console (recommended by Google).
   - After Google Play generates your App Signing SHA-256 fingerprint, you can add it alongside your upload key fingerprint if you want Android App Links (`https://nrnworld.one/NewNewz/...`) to open straight into the Play Store app.

## 2. Google Play Console — Required Policy Declarations

| Section | Exact Value / Answer |
|---|---|
| **Package name** | `nrnworld.newnewz` |
| **App Category** | News & Magazines |
| **Privacy Policy URL** | `https://nrnworld.one/NewNewz/privacy.html` (Swedish: `https://nrnworld.one/NewNewz/privacy-sv.html`) |
| **Support Email** | `bynrnworld@gmail.com` |
| **Website** | `https://nrnworld.one/NewNewz/` |
| **Ads** | **No**, my app does not contain ads |
| **App Access** | **All functionality is available without special access** (no login / no account required) |
| **In-App Purchases / Payments** | **Free, no in-app purchases** (external Ko-fi link is automatically hidden inside the Android app) |
| **News App Declaration** | **Yes** — News aggregator displaying public headlines & links to original publishers (ownership: `nRn World`, contact: `bynrnworld@gmail.com`, privacy & content disclaimer linked in-app) |
| **Target Audience** | **13+ / 16+ / 18+** (Do **not** select children under 13 — real-world news includes crime/accidents) |
| **Content Rating (IARC)** | News & Magazines (mild/real-world news references; no user-generated posting inside the app itself — external links only) |
| **Data Safety** | **Does your app collect or share any required user data types?** → **No** (no account, no analytics, no ad SDK; favourites, saved stories, and background alert checks stay on-device; optional coarse/fine location is only sent ephemerally to reverse-geocode your current place when you tap the locate button and is never stored on any server) |

## 3. Store Listing Copy (Ready to Paste)

### English
- **App name:** `NewNewz – Local News 3D Globe`
- **Short description (≤ 80 chars):** `Spin the 3D globe. Tap any street, city or country for the latest local news.`
- **Full description:**
  > Spin the 3D satellite globe and tap any country, city, neighbourhood, or street on Earth to read the latest local news, official police updates, and community forum discussions — all in one fast, clean broadsheet feed.
  >
  > **Key features:**
  > • **Interactive 3D Globe:** Zoom down to individual neighbourhoods and streets anywhere in the world.
  > • **Latest 100 Unique Stories:** Strict place matching and first-publisher deduplication keep your feed clean and up to the minute.
  > • **Official Police Feeds:** Direct police incident updates (e.g. Polisen.se in Sweden and official police sources worldwide).
  > • **Local Forums:** Discover what locals are talking about on Reddit, Flashback, Ekşi Sözlük, and national forums across 190+ countries.
  > • **Favourite Alerts:** Save any country, city, or street address and receive instant Android notifications when something new happens — with quiet hours and topic filters.
  > • **Privacy First:** No account, no login, no ads, and no tracking. Your favourites and saved stories stay on your device, with 1-click JSON backup & import.

### Svenska
- **Appnamn:** `NewNewz – Lokala Nyheter 3D`
- **Kort beskrivning (≤ 80 tecken):** `Snurra 3D-globen. Klicka på valfri gata, stad eller land för senaste nyheterna.`
- **Fullständig beskrivning:**
  > Snurra den interaktiva 3D-globen och klicka på vilket land, vilken stad, stadsdel eller gata som helst i världen för att läsa de senaste lokala nyheterna, polishändelser och forumdiskussioner.
  >
  > **Funktioner:**
  > • **Interaktiv 3D-glob:** Zooma ända ner till gator och adresser över hela jorden.
  > • **Senaste 100 unika nyheterna:** Strikt platsmatchning och dubblettfilter som bara visar källan som var först.
  > • **Polisen & myndigheter:** Direkta händelsenotiser från bl.a. Polisen.se och lokala källor.
  > • **Lokala forum:** Se vad folk pratar om på Flashback, Reddit, Ekşi Sözlük och nationella forum i hela världen.
  > • **Favoritnotiser:** Spara land, stad eller din egen adress som favorit och få Android-notiser så fort något nytt händer, med tysta timmar och ämnesfilter.
  > • **100 % utan konto & reklam:** Inget konto, inga annonser, ingen spårning. Allt sparas lokalt på din mobil med enkel backup/import.

## 4. Graphic Assets Needed in Play Console
- **App icon:** `public/icons/icon-512.png` (512×512 PNG — already in repo)
- **Feature graphic:** 1024×500 PNG (take a crisp screenshot of the 3D globe + NewNewz logo banner)
- **Phone screenshots:** 2–8 screenshots (portrait 9:16 or 1080×1920) showing:
  1. 3D globe + news feed for a city/street
  2. Local Forum tab
  3. Favourites & instant notifications settings
  4. Broadsheet Paper View
- **Bumping version for future Play Store updates:** Increment `android:versionCode` (+1) and `android:versionName` in `android/AndroidManifest.xml`, push a `v*` tag (or run `Build Google Play Bundle` manually), and upload the new `NewNewz.aab`.
