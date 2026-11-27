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

## Daily puzzle

| ID | Check | Expected | Since | Removed in |
|---|---|---|---|---|
| DAILY-01 | Open the app | Home's daily card shows today's puzzle: its number, rule, difficulty pips, size and a small board; the button reads **Play** | v0.8.0 | |
| DAILY-02 | Play the daily puzzle | The knight starts on square 1 and the clock runs; clue numbers sit on their squares; the line under the progress bar names the rule | v0.8.0 | |
| DAILY-03 | Try to move onto a clue out of order | No green dot on it; only the next move's clue square, when it's a knight's move away, can be tapped | v0.8.0 | |
| DAILY-04 | Undo back to the start, then Restart | Undo stops at square 1 (the button greys out); Restart returns to square 1, and the clock keeps running | v0.8.0 | |
| DAILY-05 | Solve a puzzle | "Solved", time and undos; Home's card then shows **Solved · See result** and the time; the 🔥 streak counts the day | v0.8.0 | |
| DAILY-06 | Mid-puzzle, tap **Solution**, then Cancel; tap it again and **Show** | Cancel returns to the puzzle unchanged. Show opens the result with the solution numbered move by move; **Show my board** switches back; back goes to Home | v0.8.0 | |
| DAILY-13 | Get stuck, See result → **Show solution** → Show | Same as DAILY-06; afterwards Home's card reads **See the solution**, and the puzzle can't be played on that day | v0.8.0 | |
| DAILY-07 | Share a daily result | The card's chip reads "Daily #N" and the date is the day it was played; the text names the puzzle and its rule, without the solution | v0.8.0 | |
| DAILY-08 | Look at each rule over a week (Mon–Sun) | Blocked squares show stones; odd shapes leave gaps; marked-only fades the unmarked squares; start-and-finish flags the last square; closed tours ring the start square | v0.8.0 | |
| DAILY-09 | Mid-puzzle, swipe the app away and reopen | The puzzle resumes with its moves, time and undos | v0.8.0 | |
| DAILY-10 | Leave a puzzle unfinished overnight, then open the app the next day | Home shows the new day's puzzle; yesterday's isn't resumed | v0.8.0 | |
| DAILY-11 | In airplane mode, open the app and play the daily puzzle | It loads and plays offline | v0.8.0 | |
| DAILY-12 | Back on the daily Play screen, then on its Result screen | Play goes to Home; Result goes back to Play | v0.8.0 | |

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
