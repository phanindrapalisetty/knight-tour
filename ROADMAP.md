# Roadmap

One web codebase (`src/`, built by Vite) ships three ways: as a PWA on a static host, and wrapped
by Capacitor as Android and iOS apps. Branding lives in `app.config.js`; feature switches in
`src/features.js`.

Legend: `[x]` done · `[ ]` to do · `[~]` built but switched off or partial

## Releases

| Version | Branch | Highlights | Notes |
|---|---|---|---|
| v0.8.0 | `release/v0.8.0` | Daily puzzle: numbered clues, a rule of the day, one solution each, Monday easy to Sunday hard | [v0.8.0](release-notes/v0.8.0.md) |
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
- [x] Daily puzzle on Home (v0.8.0; see Phase 6)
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
- [x] Play Console account ($25 one-time): personal account "Bundl Spaces", identity and phone verified; app created with package `com.bundlspaces.knightzigg`
- [x] Privacy policy at https://knight-zigg.bundl-spaces.com/privacy/ (`src/privacy/`, on the subdomain so it survives the repo going private), linked from the ☰ menu (v0.7.1)
- [x] Contact email for the policy and the Play listing: bundlspaces.app@gmail.com, set as `contactEmail` in `app.config.js` (v0.7.1)
- [x] Store graphics: 1024×500 feature graphic and six 1080×1920 screenshots rendered from the real app into `store/google-play/` (`npm run store:graphics`)
- [x] Data safety form, content rating, target audience, store listing text
- [~] Closed test with 12+ testers for 14 days (required for new personal accounts): v0.7.1 approved and live on the closed track (Nov 2026) with 8 testers; the 14 days start once 12 have opted in (aim for 14–15)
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

## Phase 6: Daily puzzle, reminders and live updates

Doesn't depend on Phase 5, so it can come first; reminders and live updates start on Android and
follow on iOS once that app exists. Each part is its own release, shipped to the closed test track
(and later production) like any other: daily puzzle (v0.8.0), then reminders (v0.9.0); live updates
only if needed. Everything stays on the device: no server, no account.

### Daily puzzle (v0.8.0)

The same puzzle for every player on a given day. A script builds the puzzles ahead of time,
checks that each has exactly one solution, rates how hard it is, and assigns it to a date. The
app ships the list as a JSON file and looks up today's puzzle by the local date, so it needs no
server, plays offline, and the difficulty curve (easy on Monday, hard on Sunday) is set by hand.

Each puzzle combines **numbered clues** (some move numbers shown on the board, as in Hidato) with
**one rule of the day** that changes the board or the goal. The clues are what make the answer
unique; the rule keeps each day different, and most rules share the same code.

#### Game rules

The base rule never changes: move the knight so it visits every playable square exactly once.
On top of it:

- **Clues.** Some squares show a number: the knight must land there on exactly that move. Clue 1
  (the start) is always shown, and the knight is already standing on it when the puzzle opens.
- **One solution.** Every daily puzzle has exactly one answer, checked by the solver before it's
  accepted. So two players who solve it found the same tour, and times are fair to compare.
- **The game enforces the rules; you can only get stuck.** A green dot appears only on a square
  the next move may legally go to: a free playable square a knight's move away that has no clue
  for a different move number. When the next move number has a clue, its square is the only
  legal one. On a closed-tour day the last move must also land a knight's move from the start.
  When no move is legal the game is "stuck", as in the Knight's Tour today.
- **Undo** steps back one move at a time, down to the start square (never off the board).
  **Restart** returns to the start square with the clues.
- **Solved** means every playable square visited under the day's rule; with one solution, that
  is always the stored solution.

Rules of the day (each puzzle has exactly one):

| Rule | What changes | Shown as | Note |
|---|---|---|---|
| Numbers | Nothing: plain square board, more clues than other days | Clue numbers only | The easiest days |
| Blocked squares | A few squares can't be visited | A stone on the square | |
| Start and finish | The final square is given too (clue N) | ⚑ on the final square | |
| Closed tour | The last square must be a knight's move from the first | A ring around the start | Needs an even number of playable squares |
| Odd shape | The board isn't a square: corners cut, a cross, a ring… | Missing squares aren't drawn | |
| Marked squares only | Only the marked squares of a full board are played | Unmarked squares dimmed | |

Blocked squares, odd shapes and marked squares are one rule underneath (a set of squares that
aren't played); they differ only in how they're drawn. Start and finish is just clue N. So the
engine needs three things: playable squares, clues, and an optional closed-tour check.

#### Puzzle list (`scripts/daily-puzzles.mjs`, run by hand, output committed)

- [x] Solver (`src/daily/solver.js`, pure, used by the script and the tests, not by the app): counts solutions up to 2, pruning paths that would strand a square (each square but the last needs a way in and out) or can't reach the next clue in time; Warnsdorff order finds tours fast
- [x] Generator (`src/daily/generate.js`): a seeded random knight's tour over the day's board (a random walk for marked squares, so a solution always exists); reveal all its numbers, then hide clues one at a time in random order, keeping each hide only if the solver still finds exactly one solution and the rating stays within the weekday's band
- [~] Rating 1–5 from how often the solver had to guess (steps at 10, 100, 1,000 and 10,000 guesses; over 100,000 is rejected as too hard); calibrate with playtest times
- [x] Weekly curve as a table (`WEEK` in `src/daily/schedule.js`), a starting point to tune after playtesting:

  | Day | Rule | Board | Rating |
  |---|---|---|---|
  | Monday | Numbers | 5×5 or 6×6 | 1 |
  | Tuesday | Blocked squares | 6×6 | 2 |
  | Wednesday | Start and finish | 6×6 or 7×7 | 2–3 |
  | Thursday | Odd shape | about 7×7 | 3 |
  | Friday | Marked squares only | 8×8 board, 30–40 marked | 3–4 |
  | Saturday | Closed tour | 6×6 | 4 |
  | Sunday | Closed tour or Numbers | 8×8, fewest clues | 5 |

- [x] Schedule: one puzzle per date from the launch date, rule and size picked from the table by a seed from the date, so running the script again gives the same result
- [x] Published dates never change (players compare and share them): the script only appends new dates and refuses to rebuild after the launch date; a test rebuilds the first week from the generator, so a change that would alter published puzzles fails
- [x] First list covers a year: 365 puzzles, 127 KB (24 KB gzipped), built in about 80 seconds (`npm run daily:puzzles`); later lists are appended in a normal release
- [x] Puzzle format in `src/daily/puzzles.json`, squares in chess notation so the file is readable:

  ```json
  { "n": 12, "date": "2027-01-14", "rule": "closed", "size": 6, "off": [],
    "clues": { "1": "c3", "9": "e5", "20": "b2" }, "solution": "c3 e4 …", "rating": 4 }
  ```

  `n` is the puzzle number ("Daily #12"); `off` lists the squares not played (blocked, missing or unmarked, depending on `rule`); the solution is shipped for "Show solution" and future hints

Checks (Vitest and CI)
- [x] Every puzzle in the file: the solver finds exactly one solution and it equals the stored one; clue 1 is shown; the rating matches what the script computes; a closed-tour puzzle has an even number of playable squares
- [x] Dates are consecutive with no gaps or repeats, and puzzle numbers rise by one
- [x] The weekday table is followed: each date's rule, size and rating match its weekday
- [x] `check-release.mjs` fails when fewer than 60 days of puzzles are left, so a new list ships in time

#### In the app

Game rules (`src/game.js`; the Knight's Tour keeps working unchanged)
- [x] `createGame(size, { off, clues, closed })`; the Knight's Tour is the case with no off squares, no clues and an open tour
- [x] Legal moves follow the rules above: off squares and squares clued for another move are never legal; a clued next move has one legal square; on closed days the final move must land a knight's move from the start
- [x] `getTotal` counts playable squares only, so "won" still means every playable square visited
- [x] Undo and restart stop at the start square; `fromMoves` takes the puzzle and rejects saves that break its rules
- [x] Tests for each rule, on small hand-made puzzles; the existing Knight's Tour tests pass unchanged

Today's puzzle (`src/daily/`)
- [x] Look up today's local date (`toDateKey`, as the streak uses) in the list; the JSON is loaded with a dynamic import, so startup isn't slowed, and the service worker precaches it for offline play
- [x] Before the first date (a clock set wrong): show puzzle #1. After the last date: start the list again from #1 until an app update brings more, and say so on the card
- [x] Midnight: a puzzle started before midnight can still be finished and counts for the day it started; Home then shows the new one

Saved data
- [x] New storage key `daily`: the date, moves so far, elapsed time and undos; the puzzle itself comes from the list, so it's never stored
- [x] Results per date (moves reached, solved, time), kept for a week view and lifetime counts: puzzles solved, solved without undo, best time per rule
- [x] `parseDaily` accepts anything and returns a valid object, like the other `parse*` functions; a save from an earlier day is closed out, not resumed
- [x] Finishing a daily (solved or stuck) counts toward the 🔥 streak through `recordPlay`; daily games don't change the per-size Knight's Tour stats

Screens
- [x] Home: the daily card shows today's mini board (clues, unplayed squares, start), the rule name, difficulty pips and size, and the button reads Play, Continue or Solved · See result, with the time once solved; replaces the "Coming soon" placeholder
- [x] Play (route `#/daily`): the board drawn for the day's rule (stones, gaps, dimmed squares, ⚑, start ring), clue numbers on their squares, a one-line rule reminder ("Finish a knight's move from the start"), and a heading like "Daily #12 · Closed tour"
- [x] Result and Share: "Solved" with time and undos, or "No moves left" with the squares reached; a **Solution** button while playing (and "Show solution" once stuck) shows the stored solution, numbered, after asking: seeing it ends the day's puzzle as played, not solved, so the answer can't be copied for a solve; the share card and text name the puzzle and rule, never the solution
- [x] Accessibility: aria labels for clues, move numbers and unplayed squares ("c5, move 9", "c5, blocked"); clue and move numbers use colour pairs the theme tests already check, and the stone's contrast on both square colours is tested in every theme

Release
- [ ] Playtest two full weeks on the phone; tune the weekly table and the rating, then regenerate (before launch, nothing is published yet, so the whole list may still change)
- [ ] Set `LAUNCH_DATE` in `src/daily/schedule.js` to the release date of v0.8.0 (it's 7 December 2026 for now, a Monday), then `npm run daily:puzzles -- --rebuild` for the first year
- [x] Android checklist rows DAILY-01 to DAILY-13 (each rule, resume, midnight, offline, back); README features, daily puzzle section and project structure
- [ ] Refresh store graphics (`npm run store:graphics`) and install screenshots to show the daily card
- [ ] Update the Play listing text to mention the daily puzzle

### Streak reminders (v0.9.0, apps only)

An optional, local notification ("Keep your 🔥 5-day streak going") at a time the player picks,
only on days they haven't played yet. No push server; on the web the setting is hidden.

Setup
- [ ] Install `@capacitor/local-notifications`, `npx cap sync android`
- [ ] Small monochrome notification icon (`res/drawable/ic_stat_knight`), added to `scripts/android-icons.mjs`
- [ ] Notification wrappers in `src/native.js` (schedule, cancel, ask permission); no-ops on the web like the rest

Behavior
- [ ] Off by default. A "Daily reminder" switch and time (default 19:00) in the ☰ menu, only shown in the apps
- [ ] Ask for notification permission (Android 13+ `POST_NOTIFICATIONS`) only when the player turns the switch on; if they refuse, turn it back off and say how to allow it in system settings
- [ ] Schedule one reminder per day for the next 7 days, skipping today once a game is finished; reschedule whenever the app opens, a game finishes or the setting changes
- [ ] Inexact timing (`allowWhileIdle`), so no `SCHEDULE_EXACT_ALARM` permission, which Google Play restricts
- [ ] The message uses the current streak; tapping it opens the app on Home (or straight into today's daily puzzle once v0.8.0 is out)
- [ ] Settings save format to version 2 with `reminder: { on, time }`, upgrading version 1 saves (today `parseSettings` resets everything when the version doesn't match, so add a version 1 branch)
- [ ] Tests: which days get a reminder for a given streak and setting, settings upgrade from version 1

Release
- [ ] Android checklist rows (`NOTIF-xx`): permission prompt and refusal, reminder arrives, none on a day already played, still arrives after restarting the phone, switching off cancels them
- [ ] Privacy policy: mention optional reminders, scheduled on the device, no data sent; update "Last updated"
- [ ] Re-check the Play data safety form (should stay "no data collected")

### Live updates (only if store review delays become a problem)

Ships new web code (`dist/`) straight to installed apps without a store review. Google Play allows
this for code running in the WebView as long as the app's purpose doesn't change; native changes
(plugins, permissions, Capacitor upgrades) still need a store release.

Decide
- [ ] Trigger: Play review or rollout delays actually hurt, e.g. an urgent bug fix waiting days; until then, skip this part
- [ ] Choose a service: Capgo (hosted or self-hosted) or Capawesome Cloud; compare free tier, price at this size, offline behavior and rollback
- [ ] Rule for which releases can go out live (web-only changes) and which need the store (anything under `android/` or a new plugin)

Setup
- [ ] Install the service's Capacitor plugin; the app checks for an update on launch and applies it on the next start, never mid-game
- [ ] Native/web compatibility: each bundle records the native version it needs, so an update never reaches an app too old to run it
- [ ] Rollback: if a new bundle fails to start, the app returns to the previous one automatically
- [ ] CI: on a `v*` tag for a web-only release, upload the bundle to the service (API key as a GitHub secret)
- [ ] Privacy policy and data safety form: the update service sees the app's requests (IP address, app version); update both

Release
- [ ] Try it on the closed test track first: install from Play, publish a test bundle, check it arrives, then roll it back
- [ ] Android checklist rows (`LIVE-xx`); README section on when to use a live update vs a store release
