# Roadmap

One web codebase (`src/`, built by Vite) ships three ways: as a PWA on a static host, and wrapped
by Capacitor as Android and iOS apps. Branding lives in `app.config.js`; feature switches in
`src/features.js`.

Legend: `[x]` done · `[ ]` to do · `[~]` built but switched off or partial

## Releases

| Version | Branch | Highlights | Notes |
|---|---|---|---|
| v0.7.1 | `release/v0.7.1` | Privacy policy page at `/privacy/`, linked from the ☰ menu | [v0.7.1](release-notes/v0.7.1.md) |
| v0.7.0 | `release/v0.7.0` | Android app id `com.bundlspaces.knightzigg`; app version from `package.json`; versioned test checklist | [v0.7.0](release-notes/v0.7.0.md) |
| v0.6.1 | `release/v0.6.1` | Web app moves to knight-zigg.bundl-spaces.com; share messages link to it | [v0.6.1](release-notes/v0.6.1.md) |
| v0.6.0 | `release/v0.6.0` | Android app project: Capacitor, native back/share/status bar/splash, icons, CI APK | [v0.6.0](release-notes/v0.6.0.md) |
| v0.5.0 | `release/v0.5.0` | Result and share for any finished game, not just full tours | [v0.5.0](release-notes/v0.5.0.md) |
| v0.4.1 | `release/v0.4.1` | Home section heading reads "Knight's Tour" | [v0.4.1](release-notes/v0.4.1.md) |
| v0.4.0 | `release/v0.4.0` | PWA: offline play, update prompt, install screenshots | [v0.4.0](release-notes/v0.4.0.md) |
| v0.3.0 | `release/v0.3.0` | CI/CD: tests on every push, release checks, GitHub Releases, GitHub Pages deploy | [v0.3.0](release-notes/v0.3.0.md) |
| v0.2.0 | `release/v0.2.0` | Board theme and appearance moved into a ☰ menu | [v0.2.0](release-notes/v0.2.0.md) |
| v0.1.0 | `release/v0.1.0` | Client-only rebuild with the new design | [v0.1.0](release-notes/v0.1.0.md) |

## Housekeeping

- [x] Commit the work so far (branch `release/v0.1.0`, tagged `v0.1.0`)
- [x] Update `README.md` for the new structure; add release notes in `release-notes/`
- [x] Merge `release/v0.1.0` into `main` and push the branch and tag (v0.1.0)
- [x] Name branches after their release: `release/vX.Y.Z`
- [x] Merge `release/v0.2.0` into `main` and push the branch and tag (v0.2.0)
- [x] Rename the first release branch from `feat/client-app` to `release/v0.1.0`
- [ ] Rename `name` in `package.json` if the app name changes (it's an id, not shown to players)

### CI/CD (GitHub Actions)

CI
- [x] Run tests and the build on every push and pull request (`.github/workflows/ci.yml`)
- [x] Use the Node version from `package.json` (`engines`) and cache npm installs
- [x] `main` ruleset: required `tests` check, linear history, no deletions or force pushes

Release checks (on `release/v*` branches and `v*` tags)
- [x] `package.json` version matches the branch or tag (`scripts/check-release.mjs`)
- [x] `release-notes/vX.Y.Z.md` exists for that version and isn't empty

CD
- [x] On a `v*` tag, create a GitHub Release using `release-notes/vX.Y.Z.md` as its description (`.github/workflows/release.yml`)
- [x] On a `v*` tag, deploy the web build to GitHub Pages (at the root of knight-zigg.bundl-spaces.com since v0.6.1; before that with `BASE_PATH=/knight-tour/`)
- [x] Android debug build in CI, APK attached to each run (v0.6.0)
- [ ] Signed release AAB in CI as a release asset (needs the signing key as a GitHub secret)
- [ ] iOS build in CI (TestFlight upload, needs a macOS runner), once Phase 5 is in place

### Web address and hosting

Goal: serve the web app from **knight-zigg.bundl-spaces.com**, an address you own, so the hosting behind it can change (the repo goes private after the app release) without players noticing. Hosting stays free; the only cost is the domain you already have.

Why before launch: saved progress belongs to the site's address. Moving from `phanindrapalisetty.github.io` to the subdomain starts web players fresh, so do it while there are few of them. The Android app keeps its own data and isn't affected. GitHub redirects the old address to the new one.

Switch to the subdomain (v0.6.1; do the code and DNS steps together, or the site requests its files from the old `/knight-tour/` path and fails to load)
- [x] DNS (AWS Route 53, hosted zone `bundl-spaces.com`): record `knight-zigg`, type CNAME, value `phanindrapalisetty.github.io` (it overrides the zone's wildcard record for this one name)
- [x] GitHub: verify `bundl-spaces.com` in account settings, with the TXT record GitHub provided added in Route 53
- [x] Code: Pages build served from `/` instead of `/knight-tour/` (`BASE_PATH` support kept); `siteUrl` in `app.config.js`, also used as the link in share messages; README links updated (v0.6.1)
- [x] GitHub: Settings → Pages → Custom domain `knight-zigg.bundl-spaces.com`, set right after the v0.6.1 deploy; certificate approved
- [x] GitHub: **Enforce HTTPS** on; `http://` and the old address now end at `https://knight-zigg.bundl-spaces.com` (took ~9 minutes for GitHub's cache to catch up)
- [x] Check: live at https://knight-zigg.bundl-spaces.com with a valid certificate, no errors, fonts and offline play work; the old address redirects (v0.6.1)
Before making the repo private (after the app release)
- [ ] Move hosting off GitHub Pages, which needs a paid plan for private repos. Options, all working with the Route 53 DNS:
  - AWS S3 + CloudFront: next to the domain (and likely how `bundl-spaces.com` already runs); practically $0 at this size; needs AWS credentials as a GitHub secret for the deploy
  - Netlify or Cloudflare Pages: free tiers that work with private repos; least setup
  - A small public repo holding only the built site, still on GitHub Pages
- [ ] Point the `knight-zigg` record at the new host; the address and players' progress stay the same
- [ ] Accept or pay for what changes on GitHub Free: the `main` ruleset stops being enforced, and Actions gets about 2,000 Linux minutes a month and 500 MB of artifact storage (a release uses roughly 15–20 minutes)
- [ ] Make the repository private

## Phase 1: Client-only game

- [x] Port the move logic from Python to JavaScript (`src/game.js`)
- [x] Remove the FastAPI backend, Jinja template and Dockerfile
- [x] Vite build and dev server; Vitest tests (`npm test`)
- [x] Fix the shared-board bug (every visitor shared one server-side game)
- [x] Save data through `@capacitor/preferences` (native storage in the apps, localStorage on the web)

## Phase 2: Mobile UI and features

- [x] Redesign from the design canvas: Home, Play, Result and Share screens
- [x] Board sizes 5×5 to 8×8
- [x] Timed mode with a best time per size
- [x] Undo and restart
- [~] Hints, 3 per game (built and tested; switched off in `src/features.js`)
- [x] Day streak with a Monday–Sunday week view
- [x] Lifetime stats per size on Home: best score, best time, games played, tours completed
- [x] Result screen and share card (copy text, share or download an image)
- [x] Result and share for any finished game, including stuck ones (v0.5.0)
- [x] Five board themes, each with a light and dark palette
- [x] Appearance setting: System, Light, Dark (contrast checked by tests)
- [x] Saved game resumes after closing; old save formats upgrade automatically
- [x] Open tabs stay in sync; data reloads when the app comes back into view
- [x] App name and brand colors in one place (`app.config.js`)
- [x] App icon: Closed tour, recolored to the Tournament palette; tile-less mark in the Home header
- [~] Daily puzzle (placeholder card on Home; no puzzle logic yet)
- [x] Menu (☰) on Home holding board theme and appearance (v0.2.0) 
- [ ] Test on real phones: Android Chrome, iPhone Safari

## Phase 3: Android app

Setup
- [x] Install Capacitor 8 (`core`, `cli`, `android`) and generate `android/` (v0.6.0)
- [x] `capacitor.config.ts` reading the name from `app.config.js`; app id `io.github.phanindrapalisetty.knightzigg` (v0.6.0), changed to `com.bundlspaces.knightzigg` before the first Play upload, after which it can never change (v0.7.0)
- [x] Android versionName and versionCode taken from `package.json` (0.7.0 → 700), so every release uploads a higher versionCode (v0.7.0)
- [x] Service worker skipped inside the native app (v0.4.0)
- [x] CI builds a debug APK on every push and attaches it to the run (v0.6.0)
- [x] Install Android Studio (brings the Android SDK) to build and run locally
- [x] Gradle builds always run on Java 21 (`android/gradle/gradle-daemon-jvm.properties`): Android Studio's bundled Java 25 is too new for Gradle 8.14 (v0.7.0)
- [x] Try the debug APK on a real Android phone: it installs and works (first look)
- [x] Versioned manual checklist (`docs/testing/android-checklist.md`) and a run file per release (`npm run checklist -- android vX.Y.Z`)
- [ ] Go through the full checklist for v0.7.0 on the phone and record it in `docs/testing/runs/v0.7.0-android.md`
- [ ] Run the app from Android Studio on the phone (USB debugging) or an emulator

Native behavior (`src/native.js`; no-ops on the web)
- [x] Android back button follows in-app navigation, closes the menu, and exits from Home (`@capacitor/app`) (v0.6.0)
- [x] Share image and text through the native share sheet (`@capacitor/share` + `@capacitor/filesystem`) (v0.6.0)
- [x] Status bar icons follow light/dark (Capacitor 8's built-in `SystemBars`, so no `@capacitor/status-bar`); edge to edge with safe-area padding (v0.6.0)
- [x] No flash of the wrong light/dark mode: the splash stays up until the saved theme is drawn (`@capacitor/splash-screen`) (v0.6.0)
- [x] Adaptive and legacy launcher icons and splash images, generated from `public/icons/icon.svg` by `scripts/android-icons.mjs` (v0.6.0)
- [ ] Haptics on moves and on finishing (`@capacitor/haptics`), optional

Release
- [ ] Create the upload keystore (outside the repo) and back it up with its password in two places; Play App Signing holds the real app signing key, so a lost upload key can be reset, but it takes days
- [x] Build a signed AAB in Android Studio (Build → Generate Signed App Bundle or APK): v0.7.0, `com.bundlspaces.knightzigg`, versionCode 700
- [~] Play Console account ($25 one-time): personal account "Bundl Spaces" created; identity verification pending, then the contact phone number. **Create app** stays greyed out until both are done
- [x] Privacy policy at https://knight-zigg.bundl-spaces.com/privacy/ (`src/privacy/`, on the subdomain so it survives the repo going private), linked from the ☰ menu (v0.7.1)
- [x] Contact email for the policy and the Play listing: bundlspaces.app@gmail.com, set as `contactEmail` in `app.config.js` (v0.7.1)
- [ ] Data safety form, content rating, target audience, store screenshots and description
- [ ] Closed test with 12+ testers for 14 days (required for new personal accounts)
- [ ] Production release

## Phase 4: PWA

- [x] Manifest generated from `app.config.js`: name, description, colors, standalone display
- [x] Icons: 192 and 512 PNG, maskable 512, SVG, Apple touch icon
- [x] Theme color, viewport and safe areas for notched phones
- [x] Deploy over HTTPS to GitHub Pages on each `v*` tag: https://phanindrapalisetty.github.io/knight-tour/ (v0.3.0); moving to knight-zigg.bundl-spaces.com, see "Web address and hosting"
- [x] Offline play: `vite-plugin-pwa` (Workbox) precaches the whole build, fonts included; replaces the placeholder `public/sw.js` (v0.4.0)
- [x] Update flow: "A new version is available" prompt; Reload saves the game, then switches to the new version (v0.4.0)
- [x] Manifest `id` and install screenshots for the richer install dialog (v0.4.0)
- [x] Verified: offline reload keeps the game, update prompt works, no installability errors in Chrome (v0.4.0)
- [ ] Try installing on a real Android phone and iPhone from the live site

## Phase 5: iOS app

- [ ] Apple Developer Program ($99/year)
- [ ] `npx cap add ios`; open in Xcode
- [ ] Check safe areas, the share sheet and haptics on a real iPhone
- [ ] iOS icon set and launch screen
- [ ] TestFlight beta
- [ ] App Store review and release

## Phase 6: Later

- [ ] Daily puzzle logic (fixed start, blocked squares, difficulty rising Monday to Sunday)
- [ ] Streak reminder notifications in the apps (`@capacitor/local-notifications`)
- [ ] Live updates for the apps (Capgo or Capawesome), only if store review delays become a problem
