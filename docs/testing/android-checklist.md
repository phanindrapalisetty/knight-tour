# Android test checklist

Manual checks for the Android app on a real phone. Don't tick boxes here: for each release, create a run file with only the checks that apply to it, and record results there:

```bash
npm run checklist -- android v0.6.1     # writes docs/testing/runs/v0.6.1-android.md
```

## How this list is maintained

- **IDs are permanent.** Results in old run files refer to them, so never reuse or renumber an ID.
- **`Since`** is the first version a check applies to. **`Removed in`** is the first version it no longer applies to; leave it empty while the check is current. A check applies to version V when `Since ≤ V < Removed in`.
- **Feature removed:** fill in `Removed in`. Don't delete the row; it's the history.
- **Behavior changed:** fill in `Removed in` on the old row and add a new row with a new ID.
- **New feature:** add a row with the release's version in `Since`.

## Install and launch

| ID | Check | Expected | Since | Removed in |
|---|---|---|---|---|
| INST-01 | Find the app on the home screen and in the app drawer | Named **Knight Zigg**, with the closed-tour icon | v0.6.0 | |
| INST-02 | Look at the icon under different launcher shapes, if your launcher offers them | The icon fills the shape; the tour's corners aren't cut off | v0.6.0 | |
| INST-03 | Launch the app | Splash with the icon on the app's background colour, then Home; no white flash, no flash of the wrong light/dark mode | v0.6.0 | |
| INST-04 | Use the app for a while | "Ready to play offline" and "A new version is available" never appear (they're for the website only) | v0.6.0 | |
| INST-05 | Install a newer test APK from CI over an older one | Fails ("App not installed"): each CI build has its own temporary key. Uninstall first, which wipes progress | v0.6.0 | |
| INST-06 | Long-press the icon → App info (scroll to the bottom if needed) | Version matches the release being tested, e.g. **0.7.0**, not 1.0 | v0.7.0 | |

## Screen layout

| ID | Check | Expected | Since | Removed in |
|---|---|---|---|---|
| LAY-01 | Look at the top of each screen | The header and ☰ sit below the status bar and camera cutout, not behind them | v0.6.0 | |
| LAY-02 | Look at the bottom of Play and Result | Undo/Restart and the result buttons sit above the gesture bar or navigation buttons | v0.6.0 | |
| LAY-03 | Switch ☰ → Appearance between Light and Dark | Status bar icons are dark on light themes and light in dark mode | v0.6.0 | |
| LAY-04 | Set Appearance to System, then change the phone's dark mode setting | App and status bar icons follow the phone | v0.6.0 | |
| LAY-05 | Rotate the phone to landscape on Home and Play | Still usable (scrolling is fine); nothing overlaps | v0.6.0 | |
| LAY-06 | Set the phone's font size to the largest | Text grows without overlapping or being cut off | v0.6.0 | |

## Back button and back gesture

| ID | Check | Expected | Since | Removed in |
|---|---|---|---|---|
| BACK-01 | Back on the Play screen | Goes to Home | v0.6.0 | |
| BACK-02 | Back with the ☰ menu open | Closes the menu and stays on Home | v0.6.0 | |
| BACK-03 | Back on Result, then on Share | Share → Result, Result → the board | v0.6.0 | |
| BACK-04 | Back on Home, then reopen the app | Leaves the app; reopening continues where you were | v0.6.0 | |

## Gameplay

| ID | Check | Expected | Since | Removed in |
|---|---|---|---|---|
| PLAY-01 | Start each board size (5×5 to 8×8) | Tapping a square places the knight; green dots show the legal moves | v0.6.0 | |
| PLAY-02 | Undo and Restart during a game | Undo steps back one move; Restart clears the board | v0.6.0 | |
| PLAY-03 | Timed mode on: switch to another app for a minute, then back | The clock doesn't count the time away | v0.6.0 | |
| PLAY-04 | Get stuck (e.g. b6, d5, c7, a8 on 8×8) | The banner has **See result**; Result shows your squares and your best for that size | v0.6.0 | |
| PLAY-05 | Complete a full tour (5×5 is quickest) | Result shows "Tour complete" | v0.6.0 | |
| PLAY-06 | Finish any game | Today is marked in the streak's week view on Home | v0.6.0 | |

## Sharing

| ID | Check | Expected | Since | Removed in |
|---|---|---|---|---|
| SHARE-01 | Share image, and send it to yourself (chat app or email) | Android's share sheet opens with the card attached; it arrives intact | v0.6.0 | |
| SHARE-02 | Copy text, then paste it elsewhere | The button says "Copied" and the text pastes; if the phone blocks copying, the share sheet opens with the text instead | v0.6.0 | |
| SHARE-03 | Read the shared message | It ends with `https://knight-zigg.bundl-spaces.com` | v0.6.1 | |

## Links

| ID | Check | Expected | Since | Removed in |
|---|---|---|---|---|
| LINK-01 | ☰ → **Privacy** at the bottom of the menu | The privacy policy opens in the phone's browser; going back returns to the app where you left it | v0.7.1 | |

## Saved progress

| ID | Check | Expected | Since | Removed in |
|---|---|---|---|---|
| SAVE-01 | Mid-game, swipe the app away from recent apps, then reopen | The game resumes; theme and settings are unchanged | v0.6.0 | |
| SAVE-02 | Restart the phone, then open the app | Streak, stats and settings are still there | v0.6.0 | |

## Offline

| ID | Check | Expected | Since | Removed in |
|---|---|---|---|---|
| OFF-01 | Turn on airplane mode, then launch and play | Everything works (the app's files are built in); only sharing to online apps needs the internet | v0.6.0 | |
