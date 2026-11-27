# CLAUDE.md

Knight Zigg: a Knight's Tour puzzle game. One client-only web codebase (vanilla JS, no framework, no backend) built by Vite and shipped three ways: a PWA on GitHub Pages (https://knight-zigg.bundl-spaces.com), and through Capacitor 8 as an Android app (on Google Play's closed track) and, later, an iOS app.

[README.md](README.md) covers setup, configuration and CI for people. [ROADMAP.md](ROADMAP.md) is the live checklist of what's done and what's next; read it before suggesting next steps.

## Commands

```bash
npm run dev            # Vite dev server, http://localhost:5173 (root is src/)
npm test               # Vitest, tests/**/*.test.js (node environment, no DOM)
npx vitest run tests/game.test.js   # a single test file
npm run build          # production build into dist/ (game + /privacy/ page + service worker)
npm run preview        # serve dist/
npm run android:sync   # build, then copy dist/ into android/ (cap sync)
npm run android:open   # open android/ in Android Studio
npm run android:icons  # regenerate Android icons/splash from public/icons/icon.svg (needs Playwright, see script header)
npm run store:graphics # Play Store graphics into store/google-play/ (needs Playwright, see script header)
npm run daily:puzzles  # append daily puzzles to src/daily/puzzles.json (-- --days 730; -- --rebuild only before launch)
npm run checklist -- android vX.Y.Z   # write docs/testing/runs/vX.Y.Z-android.md
GITHUB_REF_NAME=release/vX.Y.Z node scripts/check-release.mjs   # the CI release check, locally
```

Node ≥ 22.12. Android builds need Java 21 (pinned in `android/gradle/gradle-daemon-jvm.properties`; Gradle 8.14 rejects Android Studio's bundled Java 25).

## Architecture

```
app.config.js      single source of name, description, siteUrl, developer, contactEmail, brand colors
vite.config.js     root=src, publicDir=public, outDir=dist; fills %APP_*% in HTML; emits manifest.json; vite-plugin-pwa
capacitor.config.ts  appId com.bundlspaces.knightzigg, webDir dist, splash/system-bar settings
src/
  main.js          the only stateful module: app state, hash routing, actions, timer, persistence, startup
  game.js          pure board rules (start/move/undo/getHint/getStatus/fromMoves); immutable game objects;
                   optional puzzle rules { off, clues, closed } for the daily puzzle (none = Knight's Tour)
  session.js       game in progress + elapsed/hints/undos/counted; serialize/parse
  streak.js stats.js settings.js   pure data modules: empty*/record*/parse*
  dates.js         local "YYYY-MM-DD" day keys and day arithmetic (UTC-based, DST-safe)
  daily/           daily puzzle: rules.js (rule names/drawing), puzzles.js (list format, today's lookup),
                   state.js (saved data under "daily"), schedule.js (LAUNCH_DATE, weekday table);
                   solver.js, generate.js, shapes.js, random.js are used only by the script and tests
  storage.js       load/save through @capacitor/preferences (localStorage on web, native prefs in apps)
  theme.js         THEMES (5 × light/dark palettes), applyTheme sets CSS variables
  native.js        Capacitor-only behavior (back button, share sheet, system bars, splash); no-ops on web
  pwa.js           service worker registration + update toast; web only, never in the native app
  features.js      feature switches (hints: false)
  screens/         home, menu, play, result, share: each a render function returning an HTML string;
                   board.js draws squares for both games; mode.js picks the tour or daily session
  privacy/         standalone privacy policy page, built as a second Vite input, served at /privacy/
```

How the pieces fit:

- **State flow.** `main.js` holds `state = { streak, stats, session, settings }`. Actions build new objects with spread (`updateSession`, `updateSettings`), save them via `storage.js`, then call `render()`. Domain modules never touch the DOM or storage.
- **Rendering.** Each screen returns a template-string HTML; `render()` replaces `#app`'s `innerHTML` and restores focus by a control key. There is no virtual DOM or framework.
- **Events.** One delegated click listener on `#app`: any element with `data-action="name"` calls `actions[name](el.dataset, el)`. To add an interaction, add a `data-action` (plus `data-*` args) in the screen and a handler in `actions`.
- **Routing.** Screens live in the URL hash (`#/home`, `#/menu`, `#/play`, `#/result`, `#/share`, and `#/daily`, `#/daily/result`, `#/daily/share`) in the `SCREENS` map. `history.state.depth` counts in-app steps so back never leaves the app; result/share redirect home unless the game is `won` or `stuck`.
- **Two games, one set of screens.** Play/Result/Share take a `mode`: `"tour"` uses `state.session`, `"daily"` uses `state.dailySession` (today's puzzle plus its game, built by `openDaily` once `puzzles.json` has loaded with a dynamic import). Actions use `currentMode()`, from the route.
- **Daily rules are enforced, not checked.** A move is legal only if it respects the clues and the rule, so a daily game ends only as `won` or `stuck`. Unplayed squares are `OFF` (-2) on the board.
- **Coordinates.** `board[y][x]` holds the move index or -1; `y = 0` is the top rank on screen. `toNotation` maps to chess notation (a8 is `[0, 0]`).
- **Saved data is versioned.** Each stored blob has a `version`; `parse*` functions accept anything (bad JSON, old versions, missing fields) and return a valid object, upgrading old formats instead of discarding them. Sessions store only the move list and are rebuilt (and validated) with `fromMoves`. When changing a stored format, bump its version, keep the old branch in `parse*`, and add a test.
- **Sync.** State reloads on `visibilitychange` and on `storage` events (keys prefixed `CapacitorStorage.`) so multiple tabs and resumed apps don't overwrite newer saves.
- **Platform split.** Gate native code with `isNative` from `native.js`; the service worker is registered only when `import.meta.env.PROD && !isNative`.

## Conventions and gotchas

- **Config, not literals.** App name, URLs, colors and contact details come from `app.config.js`. In HTML use `%APP_NAME%`-style placeholders; a placeholder not defined in `vite.config.js` (`vars` in `appConfig()`) fails the build on purpose. `tourModeName` ("Knight's Tour") is the puzzle's name, separate from the app name.
- **Renaming the app** also needs `app_name` and `title_activity_main` in `android/app/src/main/res/values/strings.xml` (Capacitor wrote them once).
- **Never change `appId`** in `capacitor.config.ts`: it is permanent on Google Play.
- **Android version comes from `package.json`**: `android/app/build.gradle` computes versionCode as `major*10000 + minor*100 + patch`, so minor and patch must stay below 100.
- **TypeScript is pinned to 6.x** only so the Capacitor CLI can read `capacitor.config.ts`; 7 dropped the API it uses. There is no other TypeScript in the project.
- **The CI job id `tests`** in `.github/workflows/ci.yml` is the required check of the `main` ruleset; renaming it blocks pushes to `main`.
- **Privacy page** is excluded from the service worker's navigate fallback (`navigateFallbackDenylist`) so it isn't replaced by the game offline. `tests/privacy.test.js` checks its placeholders and a "Last updated" date.
- **Daily puzzles never change once published.** `scripts/daily-puzzles.mjs` only appends dates; `tests/daily-list.test.js` re-solves every puzzle and rebuilds the first week from the generator. Anything that changes the generator's output (solver order, random source, shapes, `WEEK`, `RATING_STEPS`) breaks published dates: give new behaviour to new dates only. `LAUNCH_DATE` is provisional until v0.8.0 ships.
- **Hints** are built and tested but hidden (`FEATURES.hints = false`); keep their code and saved counts intact. The daily puzzle card on Home is a placeholder with no logic.
- **Style.** Small ES modules, pure functions with a short comment saying why, immutable updates (copy boards with `map(row => [...row])`). Errors from saves are caught and logged via `persist()`; don't let a storage failure break play.
- **Tests** live in `tests/` and cover the pure modules and screen output (screens render strings, so they're testable without a DOM). Add or update tests with every behavior change.
- `dist/`, `android/app/src/main/assets/public` and `node_modules/` are generated; don't edit them.

## Releases

Semantic versioning; pre-1.0, a feature is a minor bump and a fix a patch.

1. Branch `release/vX.Y.Z`; set `version` in `package.json`.
2. Add `release-notes/vX.Y.Z.md` (one file per release, no CHANGELOG). Update ROADMAP.md's Releases table and checklist, and README if behavior or structure changed.
3. If the release changes the Android app, update `docs/testing/android-checklist.md` (IDs are permanent; use `Since` / `Removed in`, never delete rows) and generate the run file with `npm run checklist`.
4. CI (`ci.yml`) runs tests, build, `check-release.mjs` (version matches branch, notes exist and aren't empty) and a debug APK build.
5. Tag `vX.Y.Z` and push: `release.yml` creates the GitHub Release from the notes and deploys to GitHub Pages. Then fast-forward `main`.

Docs-only edits (README, ROADMAP) get no version of their own: leave them for the next release branch. Commit, push, tag and merge only when asked.
