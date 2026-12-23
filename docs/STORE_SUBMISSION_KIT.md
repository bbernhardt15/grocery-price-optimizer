# Store submission kit

Copy-paste fields, privacy worksheets, screenshots, and console clicks for Grocery Gitter **1.0** (build **1**). Grounded in the current repo: Capacitor 8 shells, `app.grocerygitter`, Codemagic iOS TestFlight and Android `.aab`. This file does not submit either store.

Related checklists: [APP_STORE.md](APP_STORE.md), [IOS_CLOUD_BUILD.md](IOS_CLOUD_BUILD.md), [ACCOUNTS.md](ACCOUNTS.md), [SUBSCRIPTIONS.md](SUBSCRIPTIONS.md), [DATA_DELETION.md](DATA_DELETION.md), [BETA_TESTING.md](BETA_TESTING.md).

## Operator and URLs

| Field | Value |
| --- | --- |
| Legal operator | `FIVE:25 ENTERPRISES, LLC` (Ohio LLC) |
| Governing law | Ohio |
| Public mailing address | `6809 Main St #1106, Cincinnati, OH 45244` |
| Support / legal email | `support@grocerygitter.org` |
| Copyright | `© 2026 FIVE:25 ENTERPRISES, LLC` |
| Bundle / application id | `app.grocerygitter` |
| Display name | Grocery Gitter |
| User-facing version | iOS `MARKETING_VERSION` 1.0, Android `versionName` 1.0, `package.json` 1.0.0 |
| Build number | iOS `CURRENT_PROJECT_VERSION` 1, Android `versionCode` 1 |

`/privacy` and `/terms` are filled in [PR #117](https://github.com/bbernhardt15/grocery-price-optimizer/pull/117). Merge that PR before you paste those URLs into a store listing.

Custom domain `grocerygitter.org` / `www.grocerygitter.org` is being attached on Railway. Paste the `www` URLs into App Store Connect and Play Console only after DNS and SSL are verified live. Until then, use the Railway fallback. Native API calls still default to that Railway origin (`public/native-shell.js`, Codemagic `CAPACITOR_API_URL`). Leave that bake alone until the custom domain is verified.

| Use | Pending custom domain | Live Railway fallback |
| --- | --- | --- |
| Support / Marketing / website | `https://www.grocerygitter.org/` | `https://grocery-price-optimizer-production.up.railway.app/` |
| Privacy Policy | `https://www.grocerygitter.org/privacy` | `https://grocery-price-optimizer-production.up.railway.app/privacy` |
| Terms | `https://www.grocerygitter.org/terms` | `https://grocery-price-optimizer-production.up.railway.app/terms` |

Two launch modes. Fill the store forms for the build you actually ship.

| Mode | Server flags | What the shopper sees |
| --- | --- | --- |
| **Free beta** | `AUTH_SECRET` unset (and no Apple / Google / Resend provider). `REVENUECAT_WEBHOOK_SECRET` unset. | Guest shopping. Sign-in hidden. Every current feature stays available, including the multi-store split, price alerts, shared lists, and cart handoffs. `GET /api/billing/status` reports `enforced: false`. |
| **Paid launch** | `AUTH_SECRET` plus at least one provider. `REVENUECAT_WEBHOOK_SECRET` set. Entitlement id defaults to `pro`. | Optional Sign in with Apple, Google, or email link. Purchases require an account. Free plan: one store, one shared list, coupon links. Pro: multi-store split, price alerts, unlimited shared lists, cart handoffs, typed-in coupons. Website does not charge. |

Do not create or reuse a HangAbout RevenueCat project for Grocery Gitter. The Grocery Gitter RevenueCat project does not exist yet.

## What the current app actually does

Use this list when a form asks what the app is. Do not add features that are not here.

- ZIP gate: a 5-digit ZIP is accepted only when it is in the launch area (a Census ZCTA within 10 miles of both a Kroger-family store and a Walmart Supercenter or Neighborhood Market). Out-of-area copy: “Grocery Gitter isn’t available in your area yet — we need a Kroger-family store and a Walmart nearby.” Reviewer ZIP: **`45103`** (Batavia / Cincinnati area; in the allow-list).
- Browse departments, search, and typeahead against the catalog. Nearby prices for that ZIP. Kroger is priced for the nearest store. Walmart figures are the walmart.com catalog, not a promise of the nearest store shelf.
- Shopping list on the device. Plan / Review the split. When billing is off, the planner can split the list across stores. When billing is on, the free plan uses one store and Pro splits.
- Store handoff: Kroger cart write after Kroger’s own login (optional). Walmart add-to-cart or search link. Target search. Weekly-ad / Flipp when configured. Instacart shopping-list link only when that integration is on and the shopper taps it. Checkout stays with the retailer.
- Shared lists by link, with an optional display name.
- Price watches and an in-app alerts panel. Web Push only when VAPID keys are set and the shopper taps Notify this browser. Native shells do not register a phone push token.
- Digital receipt / order import: paste, photo, PDF, file, share sheet, or speech. The server parses lines to item names. Uploaded images, PDFs, and audio are not written to disk. Raw receipt text is not stored as a receipt archive. Learned brand habits can land on the taste profile.
- Optional taste profile on the device (`gg-profile`): household, allergies, diets, product picks. Guests keep it on the device. A signed-in shopper syncs it as `tasteProfile` on the saved list.
- Optional Grocery Gitter account. Optional Grocery Gitter Pro in the iOS and Android apps.
- Delete my data in Settings (type `DELETE`).
- No ads, no advertising identifier, no third-party analytics SDK.

## App Store Connect copy-paste

Character counts are for the strings in the boxes below.

| Field | Limit | Paste |
| --- | --- | --- |
| App Name | 30 | `Grocery Gitter` |
| Subtitle | 30 | `Nearby Kroger & Walmart prices` |
| Promotional Text | 170 | `Enter a nearby ZIP to compare Kroger and Walmart prices, split a cheaper trip, and hand the cart to the store. Guest shopping needs no account.` |
| Keywords | 100 | `grocery,kroger,walmart,prices,shopping list,compare,split,savings,cincinnati,coupons,receipt` |
| Support URL | | `https://www.grocerygitter.org/` after DNS/SSL; until then `https://grocery-price-optimizer-production.up.railway.app/` |
| Marketing URL | | Same as Support URL |
| Privacy Policy URL | | `https://www.grocerygitter.org/privacy` after DNS/SSL; until then `https://grocery-price-optimizer-production.up.railway.app/privacy` |
| Category | | Primary: **Shopping**. Secondary: **Food & Drink** |
| Copyright | | `© 2026 FIVE:25 ENTERPRISES, LLC` |
| Contact email | | `support@grocerygitter.org` |

**Description** (paste as-is):

```
Grocery Gitter helps you shop a grocery list for less in areas with a nearby Kroger-family store and a Walmart.

Enter a 5-digit ZIP. If that ZIP is outside the launch area, Grocery Gitter says it isn’t available there yet.

Browse departments, search the catalog, and compare Kroger and Walmart prices for your ZIP. Build a list, review the trip, and split items across stores when that costs less. Hand a Kroger cart to Kroger after you sign in on Kroger’s site, or open a Walmart add-to-cart link. Checkout stays with the store.

You can also:
• Share a list with a link
• Watch prices and see drops
• Upload a digital receipt or order so Grocery Gitter can read the items
• Shop as a guest, with no account
• Sign in later to keep a list on another device, when accounts are turned on
• Subscribe to Grocery Gitter Pro in the app, when billing is turned on

Grocery Gitter is not a grocery store. It does not sell groceries, take payment for them, or deliver them.

Prices can be a live catalog price, a weekly-ad price, or a labeled demo price. Confirm the price and the product on the store’s site before you pay.

Questions: support@grocerygitter.org
```

**Age rating.** Click through Apple’s questionnaire. Suggested answers from the current app:

- Cartoon or fantasy violence, realistic violence, sexual content, nudity, profanity, horror, drugs, alcohol, tobacco, gambling, contests: **None**
- Unrestricted web access: **Yes** if you count retailer handoff pages (Kroger, Walmart, Target, Instacart, coupon pages). The app is not a general browser.
- User-generated content: **Yes**. A shared grocery list (item names and an optional display name) is visible to anyone with the link.
- Age assurance / messaging / loot boxes: **No**
- Made for Kids: **No**. The privacy policy says this is a shopping tool for adults.

**App Review notes** (paste, then edit the bracketed lines for the build you submit):

```
Grocery Gitter 1.0 (app.grocerygitter).

The app is ZIP-gated. Reviewer ZIP: 45103. That ZIP is in the launch area (nearby Kroger-family store and Walmart). An out-of-area ZIP such as 04101 is refused with “Grocery Gitter isn’t available in your area yet.”

Guest path, no account required:
1. Open the app. If an invite screen appears, the beta gate is on; we will send the invite code with this build.
2. Finish or skip the welcome / taste-profile screens.
3. Enter ZIP 45103.
4. Browse a department or search “milk”.
5. Add a few items, open Review / Plan, and confirm a priced trip.
6. Open a store handoff. Kroger cart login is optional and happens on Kroger’s site in the system browser. Walmart opens a link; Grocery Gitter does not sign in to Walmart.

Sign-in: [OFF for free beta — AUTH_SECRET unset, Settings hides account buttons] / [ON for paid launch — Sign in with Apple, Google, or email link].
Billing: [OFF for free beta — REVENUECAT_WEBHOOK_SECRET unset, every current feature stays available] / [ON for paid launch — Pro is an auto-renewable subscription; Restore purchases is on Settings → See Pro].

Location is optional and approximate. It is requested only after Find nearby stores / Use my location, once, to fill a ZIP. Coordinates are not stored.

Privacy: [paste the live /privacy URL]
Terms: [paste the live /terms URL]
Support: support@grocerygitter.org
Operator: FIVE:25 ENTERPRISES, LLC, 6809 Main St #1106, Cincinnati, OH 45244
```

Export compliance: `Info.plist` sets `ITSAppUsesNonExemptEncryption` to false. The iOS binary uses HTTPS. Kroger cookie encryption runs on the server.

Paid Apps agreement, banking, and tax must be complete before a Pro subscription can be reviewed.

## Google Play Console copy-paste

| Field | Limit | Paste |
| --- | --- | --- |
| Title | 30 | `Grocery Gitter` |
| Short description | 80 | `Compare Kroger and Walmart prices, split the trip, and hand off the cart.` |
| Category | | **Shopping** |
| Contact email | | `support@grocerygitter.org` |
| Website | | `https://www.grocerygitter.org/` after DNS/SSL; until then `https://grocery-price-optimizer-production.up.railway.app/` |
| Privacy policy | | `https://www.grocerygitter.org/privacy` after DNS/SSL; until then `https://grocery-price-optimizer-production.up.railway.app/privacy` |
| Address | | `6809 Main St #1106, Cincinnati, OH 45244` |
| Phone | | Leave blank unless Play requires one for the payments profile |

**Full description** (paste as-is):

```
Grocery Gitter helps you shop a grocery list for less in areas with a nearby Kroger-family store and a Walmart.

Enter a 5-digit ZIP. If that ZIP is outside the launch area, Grocery Gitter says it isn’t available there yet.

Browse departments, search the catalog, and compare Kroger and Walmart prices for your ZIP. Build a list, review the trip, and split items across stores when that costs less. Hand a Kroger cart to Kroger after you sign in on Kroger’s site, or open a Walmart add-to-cart link. Checkout stays with the store.

You can also share a list with a link, watch prices, upload a digital receipt or order so Grocery Gitter can read the items, shop as a guest, and — when those features are turned on — sign in to keep a list on another device or subscribe to Grocery Gitter Pro in the app.

Grocery Gitter is not a grocery store. It does not sell groceries, take payment for them, or deliver them. Prices can be a live catalog price, a weekly-ad price, or a labeled demo price. Confirm the price and the product on the store’s site before you pay.

Questions: support@grocerygitter.org
Operator: FIVE:25 ENTERPRISES, LLC
6809 Main St #1106, Cincinnati, OH 45244
```

**Content rating notes** (IARC questionnaire):

- Shopping utility. No ads.
- User-generated content: shared grocery lists (item names and an optional display name) shown to people who have the link.
- Users can interact / share content: yes, via a link the shopper sends.
- Digital purchases: only if the paid-launch build has billing on.
- Location: approximate, optional, only after Find nearby stores.
- Target age: adults. Not designed for children.

High-res icon: `public/icons/gitter-icon-512.png`. Feature graphic: 1024×500, still to be made. Phone screenshots: at least 2, at most 8.

## App Privacy (Apple) and Data safety (Google Play)

Answer tracking **No** for every type. No advertising identifier. Crash reports stay not linked to identity. If `SENTRY_DSN` is unset on the build you ship, answer **No** for crash data.

Guest use is not linked to an identity. When sign-in is on, email, account name, account id, and the synced taste profile are linked to the user for App Functionality.

Receipt photos, PDFs, and Speak audio are sent for that request when those import paths are on. They are not written to disk. Parsed item names can be added to the list or taste profile. If the shipped build has `OPENAI_API_KEY` / vision keys unset, photo reading stays off; paste still works.

### Free beta (sign-in and billing off)

Leave account, email, user id, and purchases **off** the Apple nutrition label and the Play form.

| Data | Stored / sent | Apple | Play | Linked? |
| --- | --- | --- | --- | --- |
| ZIP code | On device. Sent with browse, search, plan, watches. Server keeps `ShopperZip` hit count, last seen, sometimes a Kroger location id. Not tied to a name. | Coarse Location. Collected. App Functionality. Not linked. | Location → Approximate. Collected. Shared with retailer APIs that need a ZIP. | No |
| Optional approximate device location | Shells only, after Find nearby stores. Sent to `GET /api/geo/zip` (Census geocoder). Coordinates dropped. Not stored. | Coarse Location. Same row as ZIP. Precise Location: No. | Approximate only. `ACCESS_FINE_LOCATION` is not declared. | No |
| List items | On device until share or plan. Plan sends name, brand, quantity, catalog id, UPC for that request. Not stored as the list. | User Content → Other User Content | App activity → Other user-generated content | No |
| Shared lists | Server `SharedList`: items, optional display name (max 40), title, edit or view-only, timestamps, SHA-256 hashes of share and owner secrets. | User Content. Optional display name can be Contact Info → Name, not linked. | Other user-generated content. Shared with people who open the link. Name if typed. | No |
| Receipts parsed to items | Upload parsed to item names. Images/PDFs/audio not kept on disk. Learned habits stay on the device taste profile for guests. | User Content. Photos or Audio only if that import path is on in the shipped build. | Photos / Audio only if that path is on. Files if a PDF/CSV is uploaded. | No |
| Search words | Sent to price a shelf. `CatalogDemand` keeps shared phrase counts, not a per-shopper log. | Search History. Not linked. | App activity → In-app search history. Shared with the price source for that request. | No |
| Price watches / alerts | `PriceWatch` / `PriceAlert` keyed by random `gg-device` (not a hardware or advertising id), plus ZIP and item prices. | Identifiers → Device ID. User Content. | Device or other IDs. Other user-generated content. | No |
| Web Push endpoint / keys | Only when VAPID is set and the shopper opts in. Endpoint, `p256dh`, `auth`, same device id. Native shells do not register a phone push token. | Identifiers → Device ID | Device or other IDs | No |
| Kroger OAuth token | After Kroger login. AES-256-GCM sealed `kroger_shopper` cookie. Plaintext not stored. Used only to add cart items. | Other Data / User Content as your questionnaire allows. Not a Grocery Gitter password. | Treat as app functionality. Not sold. | No |
| Taste profile | Allergies, diets, household, product picks in `gg-profile` on the device. Guest mode does not upload it. | Not collected while it stays on the device. | Not collected while it stays on the device. | — |
| Auth email / OAuth | Off. No `Account` rows. | Do not declare Contact Info or User ID. | Do not declare Email or User IDs. | — |
| RevenueCat purchase state | Off. No card number is ever stored. Website does not charge. | Do not declare Purchases. | Do not declare Financial info. | — |
| Sentry crash reports | Only when `SENTRY_DSN` is set. Message, stack, git sha, OS/browser, page or API path. No email, list, Kroger token, cookies, or Authorization header. | Diagnostics → Crash Data. Not linked. | App info → Crash logs. | No |
| Host request logs | IP, time, path, if the host keeps them. | Diagnostics → Other Diagnostic Data | App info → Diagnostics | No |
| Sale / ads | None | Tracking: No. Advertising Data: No. | Data sold: No. Shared for advertising: No. | — |

### Paid launch (sign-in and RevenueCat on)

Keep every free-beta row above, then add:

| Data | Stored / sent | Apple | Play | Linked? |
| --- | --- | --- | --- | --- |
| Email | Verified email from Apple, Google, or the email link. Apple may send a private relay. | Contact Info → Email Address. App Functionality. Linked. | Personal info → Email address. Linked. Not sold. | Yes |
| Account name | Optional display name from the provider or the shopper. | Contact Info → Name. Linked. | Personal info → Name. Linked. | Yes |
| Account id | Grocery Gitter account id. Also sent to RevenueCat as the app user id. | Identifiers → User ID. Linked. | Personal info → User IDs. Linked. | Yes |
| Taste profile | Synced on `SavedList.tasteProfile`, including allergies and diets. | Health / Sensitive Info if the questionnaire has that row; otherwise Other User Content. Linked. App Functionality. | Health and fitness if Play lists it; otherwise Other user-generated content. Linked. | Yes |
| Saved list sync | One saved list per account, starter-list book, coupons the shopper typed. | User Content. Linked. | Other user-generated content. Linked. | Yes |
| RevenueCat purchase state | Account stores `free` or `pro` and the period end. Apple or Google charges. No card number. | Purchases → Purchase History. Linked. | Financial info → Purchase history. Linked. | Yes |
| Sign in with Apple / Google subjects | `AuthIdentity` provider + subject. Session token stored hashed. Magic-link token stored hashed. | User ID | User IDs | Yes |

Deletion: Settings → Delete my data, type `DELETE`. Guest: device rows. Signed in: also the account, other devices, entitlement record. Does not cancel the App Store or Play subscription. Does not delete `ShopperZip` totals, `CatalogDemand` phrases, host logs, or Sentry reports. Email `support@grocerygitter.org` for those.

Play Data safety header answers:

- Collect or share user data: **Yes**
- Encrypted in transit: **Yes** (HTTPS)
- Users can ask for deletion: **Yes**
- Data sold: **No**
- Data shared for advertising: **No**

## Screenshot shot list

Take these on a release build synced **without** `CAPACITOR_SERVER_URL`, ZIP **45103**, light theme unless noted. No alpha. JPEG or PNG.

iPhone 6.9" (1320×2868, 1290×2796, or 1260×2736) and 6.5" / Dynamic Island class (1206×2622 or 1179×2556). iPad 13" is required because the Xcode target includes iPad (`TARGETED_DEVICE_FAMILY` 1,2): 2064×2752 or 2048×2732. Android phone: 9:16, each side 320–3840 px. Play also wants 7-inch and 10-inch tablet shots if the listing is offered on tablets.

| # | Screen | What to show |
| --- | --- | --- |
| 1 | ZIP gate | Welcome or ZIP field with **45103**, or the out-of-area sentence on a refused ZIP. Prefer the accepted 45103 path for the store gallery. |
| 2 | Search / browse | Department shelf or search results for “milk” with prices. |
| 3 | Cheapest split | Review / Plan with the list split across stores and the savings line. |
| 4 | Store comparison | A product or plan card that shows Kroger vs Walmart prices. |
| 5 | Checkout handoff | Plan with **Send to Kroger cart** or the Walmart add-to-cart / open-store button. |
| 6 | Optional | Shared list, price alerts, or receipt import review. Use this if you have a sixth slot. |

Existing phone-audit frames under `docs/phone-audit/` can guide framing. Recapture on the release build you submit; do not upload audit shots that still show an old shell.

## Console click checklist

Accounts Brandon already has: Apple Developer, Google Play Console, RevenueCat. Create a **new** RevenueCat project for Grocery Gitter. Do not attach this app to HangAbout.

### Apple Developer

1. Confirm membership is active.
2. Certificates, Identifiers & Profiles → Identifiers → App ID `app.grocerygitter` (explicit). Description: Grocery Gitter.
3. Leave Sign in with Apple **off** on that App ID until the paid-launch accounts work. For paid launch, enable Sign in with Apple on the App ID, create a Services ID (for example `app.grocerygitter.service`), and register the return URL on the live API host (`/api/auth/apple/callback`).
4. Create an App Store Connect API key with App Manager access if Codemagic does not already have one. Download the `.p8` once.

### App Store Connect

1. Apps → New App. iOS. Name Grocery Gitter. Bundle ID `app.grocerygitter`. SKU such as `grocery-gitter`.
2. Copy the numeric Apple ID into Codemagic `APP_STORE_APPLE_ID`.
3. App Information: category Shopping, privacy policy URL from the table above, subtitle, copyright `© 2026 FIVE:25 ENTERPRISES, LLC`.
4. Pricing: Free. Availability as you choose. The ZIP gate still blocks out-of-area shoppers inside the app.
5. App Privacy: fill from the worksheet for the mode you ship. Privacy Policy URL as above.
6. Version 1.0: promotional text, description, keywords, support URL, marketing URL, screenshots, review notes, contact `support@grocerygitter.org`.
7. Age rating questionnaire as above.
8. After Codemagic uploads, attach the TestFlight build. Internal testing does not need public review.
9. Paid launch only: Paid Apps agreement, banking, tax. Subscription group Grocery Gitter Pro. Auto-renewable product (for example `gg_pro_monthly`). Paywall screenshot from Settings → See Pro. Submit the subscription with the app version.

### Codemagic

1. Personal Codemagic account, GitHub repo `grocery-price-optimizer`, configuration file `codemagic.yaml`.
2. Team integration name exactly `app_store_connect`.
3. Environment group exactly `grocery_gitter`:
   - `CAPACITOR_API_URL` = `https://grocery-price-optimizer-production.up.railway.app` until the custom domain is verified
   - `APP_STORE_APPLE_ID` = numeric Apple ID
   - Android: `CM_KEYSTORE`, `CM_KEYSTORE_PASSWORD`, `CM_KEY_ALIAS`, `CM_KEY_PASSWORD`
   - Optional Sentry: `SENTRY_DSN` and, for debug files, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`
4. iOS workflow **iOS TestFlight** archives and submits to TestFlight.
5. Android workflow **Android App Bundle** builds a signed `.aab` and stops. Play publishing in `codemagic.yaml` is commented out. Upload the first AAB by hand.
6. Workflows trigger on git tags `v*`. **No `v*` tags exist yet.** Start a build by hand, or create the first `v*` tag when you are ready. A normal push does not start these workflows.

### Google Play Console

1. Create app Grocery Gitter. Package `app.grocerygitter`. Play App Signing: let Google hold the app signing key.
2. Store listing: title, short description, full description, category Shopping, contact email, website, privacy policy, screenshots, feature graphic, `gitter-icon-512.png`.
3. Store settings: contact details and `6809 Main St #1106, Cincinnati, OH 45244`.
4. Data safety: worksheet above, for the mode you ship.
5. Content rating questionnaire, using the notes above.
6. Internal testing track first. Upload the Codemagic `.aab` by hand.
7. Paid launch only: payments profile, subscription product, license testers, Play service account for RevenueCat.

### Resend

Needed only when email magic links are turned on (`RESEND_API_KEY` and `AUTH_EMAIL_FROM`).

1. Add and verify the sending domain you will put in `AUTH_EMAIL_FROM` (for example a `grocerygitter.org` address). Support mail can stay `support@grocerygitter.org`.
2. Create an API key. Put it on the Railway **web** service as `RESEND_API_KEY`. Do not commit it.
3. Set `AUTH_EMAIL_FROM` to a verified From address.
4. Set `APP_PUBLIC_URL` to the live `https` origin with no trailing slash (`https://www.grocerygitter.org` after DNS/SSL; until then the Railway fallback).
5. Leave Resend unset for a free beta with sign-in off.

### RevenueCat

1. Create a **new** project named for Grocery Gitter. Do not use HangAbout.
2. Add an iOS app, bundle id `app.grocerygitter`, and an Android app, package `app.grocerygitter`.
3. Entitlement identifier **`pro`** (matches `REVENUECAT_ENTITLEMENT_ID` default).
4. Attach the App Store and Play products to that entitlement. Current offering with a package the paywall can list.
5. Public SDK keys → Railway `REVENUECAT_IOS_API_KEY` (`appl_…`) and `REVENUECAT_ANDROID_API_KEY` (`goog_…`).
6. Secret API key → `REVENUECAT_SECRET_API_KEY` if Settings should refresh after purchase. Optional.
7. Webhook URL: `https://grocery-price-optimizer-production.up.railway.app/api/billing/revenuecat` until the custom domain is verified; then `https://www.grocerygitter.org/api/billing/revenuecat`. Authorization: the same string as `REVENUECAT_WEBHOOK_SECRET` (`Bearer` or raw). Set the Railway secret **before** a test event, or the route returns 503.
8. Leave `REVENUECAT_WEBHOOK_SECRET` unset for free beta. Setting it is the billing switch.

Repo names, verified in `src/billing/config.ts` and `POST /api/billing/revenuecat`:

- `REVENUECAT_WEBHOOK_SECRET`
- `REVENUECAT_ENTITLEMENT_ID` (default `pro`)
- `REVENUECAT_SECRET_API_KEY`
- `REVENUECAT_IOS_API_KEY`
- `REVENUECAT_ANDROID_API_KEY`

## Pre-tag launch checklist

Do these before the first `v*` tag, because that tag starts both Codemagic workflows.

- [ ] PR #117 merged, `/privacy` and `/terms` live on the URL you will paste into the stores.
- [ ] `https://www.grocerygitter.org` DNS and SSL verified, or store URLs still pointing at the Railway fallback.
- [ ] Codemagic `CAPACITOR_API_URL` still the Railway HTTPS origin until that verification.
- [ ] No `v*` git tags exist yet. First tag such as `v1.0.0` will start iOS TestFlight and Android AAB.
- [ ] Play publishing block in `codemagic.yaml` is still commented out. First AAB upload is manual.
- [ ] iOS build number and Android `versionCode` bumped on every later upload.
- [ ] Free beta: `AUTH_SECRET` unset, `REVENUECAT_WEBHOOK_SECRET` unset, review notes say sign-in and billing are off.
- [ ] Paid launch: Apple Paid Apps agreement, Play payments profile, RevenueCat Grocery Gitter project with entitlement `pro`, webhook live, public SDK keys on Railway.
- [ ] **Native Sign in with Apple / GoogleAuth plugin gap.** `public/app.js` uses `Capacitor.Plugins.SignInWithApple` and `Capacitor.Plugins.GoogleAuth` when those plugins are present. `package.json` does not depend on `@capacitor-community/apple-sign-in` or a Google Auth Capacitor plugin. Until those native plugins are added and synced, the shells fall back to `/api/auth/apple/start` and the Google redirect / browser flow. Do not turn accounts on for an App Store build that also offers Google or email unless Sign in with Apple works in the iOS shell. See [ACCOUNTS.md](ACCOUNTS.md).
- [ ] Reviewer ZIP `45103` in App Review notes.
- [ ] Screenshots captured on the release build.
- [ ] Support email `support@grocerygitter.org` monitored.
- [ ] `SENTRY_DSN` decision matches the privacy answers you submit.
