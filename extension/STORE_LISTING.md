# NewNewz — Chrome Web Store & Firefox Add-ons (AMO) Store Listing

Allt som behövs för att publicera **NewNewz** på både **Chrome Web Store** och **Firefox Add-ons (addons.mozilla.org)**.

---

## 1. Grunduppgifter (Store Listing)

- **Appnamn / Name:** `NewNewz — Local News & 3D Globe`
- **Kort namn / Short Name:** `NewNewz`
- **Version:** `1.6.1`
- **Utvecklare / Author:** `nRnWorld`
- **Webbplats / Homepage URL:** `https://nrnworld.one/NewNewz/`
- **Support-e-post / Support Email:** `bynrnworld@gmail.com`
- **Kategori (Chrome Web Store):** `News & Weather`
- **Kategori (Firefox AMO):** `News & Weather` / `Feeds, News & Blogging`
- **Licens (Firefox AMO):** `All Rights Reserved` (eller se `LICENSE` i repot)

---

## 2. Kort beskrivning / Summary (max 132 tecken)

**English (128 chars):**
> Spin the 3D globe. Click any street, neighbourhood or city on Earth for local news, police updates, forums & custom alerts.

**Svenska (129 chars):**
> Snurra 3D-jordgloben. Klicka på valfri gata, stadsdel eller stad på jorden för lokala nyheter, polishändelser, forum & larm.

---

## 3. Fullständig beskrivning / Full Description

### English
**NewNewz** turns the entire planet into your personal local newspaper — right in your browser tab or side panel.

**Key features:**
- **Interactive 3D Globe & Map:** Spin the Earth and click any street, neighbourhood, district, city, or country to read what is happening there right now.
- **Local News, Official Police Feeds & Forums:** Combines local press, official police event feeds, and local forum discussions in one clean newspaper layout.
- **Favourites with Live Toolbar Badge:** Star your home address, neighbourhood, or favourite cities. Even when you close the NewNewz tab, the extension checks in the background and shows a red unread counter directly on the toolbar icon when genuinely new stories appear.
- **Custom Notification Frequency:** Receive instant alerts for every new event, or choose hourly, every 3/5/10 hours, daily, every 2–3 days, weekly, biweekly, or monthly one-line digest summaries.
- **Multi-language Translation:** Switch between 8 languages (English, Swedish, Turkish, Arabic, Spanish, French, German, Kurdish) and automatically translate headlines.
- **My Newspaper, Bookmarks & Custom RSS:** Build your own front page from all favourites, bookmark stories, compare two places side-by-side, and add custom RSS/Atom feeds.
- **Privacy-First:** No account required, no tracking, no ad networks. All favourites and settings stay locally in your browser.

### Svenska
**NewNewz** gör hela planeten till din personliga lokaltidning — direkt i en webbläsarflik eller i sidopanelen.

**Funktioner:**
- **Interaktiv 3D-jordglob & karta:** Snurra jorden och klicka på valfri gata, stadsdel, stad eller land för att läsa vad som händer just där och nu.
- **Lokala nyheter, Polisen & forum:** Samlar lokalpress, officiella polishändelser och lokala forumdiskussioner i en stilren tidningsvy.
- **Favoriter med live-siffra på ikonen:** Spara din hemadress, stadsdel eller favoritstäder. Även när du stänger fliken kollar tillägget i bakgrunden och visar en röd siffra direkt på tilläggsikonen när helt nya nyheter dyker upp.
- **Valbar notisfrekvens:** Få notis direkt vid minsta händelse, eller välj varje timme, var 3/5/10:e timme, varje dag, varannan/var tredje dag, varje vecka, varannan vecka eller varje månad (samlade på en rad).
- **Inbyggd översättning på 8 språk:** Byt mellan svenska, engelska, turkiska, arabiska, spanska, franska, tyska och kurdiska — rubrikerna översätts automatiskt.
- **Min tidning, bokmärken & egna RSS-flöden:** Skapa din egen förstasida av dina favoriter, spara artiklar, jämför platser och lägg till egna RSS-flöden.
- **Integritetsvänlig:** Inget konto, ingen spårning, inga annonser. Dina favoriter sparas lokalt i din webbläsare.

---

## 4. Integritetspolicy & Villkor (Privacy Policy & Terms)

- **Privacy Policy URL (EN):** `https://nrnworld.one/NewNewz/privacy.html`
- **Integritetspolicy URL (SV):** `https://nrnworld.one/NewNewz/privacy-sv.html`
- **Datainsamling (Chrome Web Store "Privacy practices" & Firefox AMO):**
  - Samlar **inte** in personuppgifter, webbhistorik, platsdata eller analysdata.
  - Favoritplatser och inställningar lagras enbart lokalt i webbläsarens `localStorage` / `storage.local`.
  - Vid bakgrundskoll skickas endast dina valda favoritplatsers namn/koordinater till vår egen proxy (`newnewz-proxy.bynrnworld.workers.dev/push/poll`) för att hämta färska RSS-rubriker — inget lagras eller loggas per användare.
  - Säljer eller delar **aldrig** data med tredje part.

---

## 5. Chrome Web Store — Single Purpose & Permission Justifications

Kopiera dessa svar direkt in i fliken **Privacy practices** i Chrome Web Store Developer Dashboard:

- **Single purpose description:**
  > NewNewz provides an interactive 3D globe and local newspaper interface in a browser tab or side panel, with background unread badge updates for user-selected favourite places.

- **`sidePanel` justification:**
  > Allows users to optionally open and pin the NewNewz local news reader inside Chrome's built-in Side Panel alongside their browsing.

- **`storage` justification:**
  > Stores the user's favourite places, seen article URLs, and unread badge count locally so the background worker can check favourites even when the extension tab is closed.

- **`alarms` justification:**
  > Schedules a lightweight periodic background check (every 5 minutes) to update the unread news counter on the extension toolbar icon when new stories appear in the user's favourites.

- **`notifications` justification:**
  > Displays optional desktop alerts when new local news or forum posts appear in the user's watched favourite places, according to the user's chosen alert frequency.

- **`host_permissions` (`https://newnewz-proxy.bynrnworld.workers.dev/*`) justification:**
  > Required so the background service worker can fetch deduplicated RSS news and forum headlines for the user's saved favourite places via NewNewz's own Cloudflare Worker proxy without CORS blocks.

- **Remote code:** `No, I am not using Remote code` (all JS/CSS/fonts/workers are bundled locally inside the zip).

---

## 6. Filer redo för uppladdning

- **Chrome Web Store paket:** `NewNewz-chrome.zip`
- **Firefox Add-ons (AMO) paket:** `NewNewz-firefox.zip`
- **Butiksikon (128×128):** `store-assets/store-icon-128x128.png`
- **Small promo tile (440×280):** `store-assets/promo-small-440x280.png`
- **Marquee promo tile (1400×560):** `store-assets/promo-marquee-1400x560.png`
- **Skärmdumpar (1280×800):** `store-assets/screenshot-*.png`
