import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import "@fontsource-variable/jetbrains-mono";
import "./style.css";
import { start, startPuzzle, move, undo, getHint, getScore, getTotal, getStatus, isLegalMove } from "./game.js";
import { newSession, MAX_HINTS } from "./session.js";
import { recordPlay, emptyStreak } from "./streak.js";
import { recordGame, emptyStats } from "./stats.js";
import { defaultSettings } from "./settings.js";
import { applyTheme, onSystemModeChange } from "./theme.js";
import { formatTime } from "./format.js";
import { FEATURES } from "./features.js";
import { isNative, onBackButton, syncSystemBars, hideSplash, shareImageNative, shareTextNative } from "./native.js";
import { setupServiceWorker } from "./pwa.js";
import { loadAll, saveSession, saveSettings, saveStats, saveStreak, saveDaily } from "./storage.js";
import { loadPuzzles, puzzleFor, rulesOf } from "./daily/puzzles.js";
import { emptyDaily, openDaily, withCurrent, recordDailyResult } from "./daily/state.js";
import { toDateKey } from "./dates.js";
import { sessionFor } from "./screens/mode.js";
import { renderHome } from "./screens/home.js";
import { renderPlay } from "./screens/play.js";
import { renderResult } from "./screens/result.js";
import { renderShare, shareData, drawShareCard, appSlug } from "./screens/share.js";

const state = {
  streak: emptyStreak(),
  stats: emptyStats(),
  session: newSession(),
  settings: defaultSettings(),
  daily: emptyDaily(),     // the daily puzzle's saved data: today's game and past results
  dailySession: null,      // today's daily game, once the puzzle list has loaded
  dailyRepeat: false,      // the list has run out, so an earlier puzzle is being replayed
};
let puzzles = null;        // the daily puzzle list, loaded after startup
let hint = null;           // suggested square; not saved, it disappears on the next change
let showSolution = false;  // the daily result screen shows the solution (once it's revealed)
let confirmReveal = false; // the "Show the solution?" question is open

const root = document.getElementById("app");

function persist(promise) {
  promise.catch(err => console.error("Failed to save", err));
}

// --- Routing -------------------------------------------------------------------------------
// Screens live in the URL hash so the browser (and later the Android) back button works.
// history.state.depth counts in-app steps, so "back" never leaves the app.

// The Knight's Tour plays on play/result/share; the daily puzzle on daily, daily/result and
// daily/share. Each screen's "mode" says which game it shows (see screens/mode.js).
const SCREENS = {
  home: () => renderHome(state),
  menu: () => renderHome(state, { menuOpen: true }),   // Home with the menu panel over it
  play: () => renderPlay(state, hint, "tour"),
  result: () => renderResult(state, "tour"),
  share: () => renderShare(state, "tour"),
  daily: () => renderPlay(state, null, "daily", { confirmReveal }),
  "daily/result": () => renderResult(state, "daily", { showSolution, confirmReveal }),
  "daily/share": () => renderShare(state, "daily"),
};

const modeOf = screen => (screen.startsWith("daily") ? "daily" : "tour");
const screenFor = (mode, step) => (mode === "daily" ? (step === "play" ? "daily" : `daily/${step}`) : step);

function currentScreen() {
  const name = location.hash.replace(/^#\/?/, "") || "home";
  if (!(name in SCREENS)) return "home";
  const session = sessionFor(state, modeOf(name));
  if (!session) return "home";   // the daily puzzle list hasn't loaded yet
  // Once a daily puzzle's solution is shown, it can't be played on: its result takes over.
  if (name === "daily" && session.revealed) return "daily/result";
  // Result and share only make sense once the game is over: a full tour, stuck part-way, or a
  // daily puzzle whose solution was shown.
  const over = ["won", "stuck"].includes(getStatus(session.game)) || session.revealed;
  if (/result|share/.test(name) && !over) return "home";
  return name;
}

const currentMode = () => modeOf(currentScreen());

// Today's daily game, from the puzzle list and the save. A puzzle started before midnight stays
// while it's on screen, so it can be finished; anywhere else a new day brings the new puzzle.
function openToday() {
  const today = toDateKey();
  if (!puzzles || state.dailySession?.date === today) return;
  const { puzzle, repeat } = puzzleFor(puzzles, today);
  state.dailySession = openDaily(state.daily, puzzle, today);
  state.dailyRepeat = repeat;
}

let lastScreen = null;

// Identifies a control across re-renders, e.g. "setTheme|walnut", so focus can be put back.
const controlKey = el => el && [el.dataset.action, el.dataset.theme, el.dataset.appearance, el.dataset.size, el.dataset.x, el.dataset.y].join("|");

function render({ resetScroll = false } = {}) {
  const screen = currentScreen();
  if (modeOf(screen) !== "daily") openToday();
  if (screen !== lastScreen) {
    // Arriving on a revealed puzzle's result shows the solution first.
    showSolution = screen === "daily/result" && state.dailySession?.revealed === true;
    confirmReveal = false;
  }
  const focused = controlKey(document.activeElement?.closest("[data-action]"));
  const menuToggled = (lastScreen === "home" && screen === "menu") || (lastScreen === "menu" && screen === "home");

  root.innerHTML = SCREENS[screen]();
  // Entrance animations play only when arriving on a screen, not when it redraws in place.
  root.classList.toggle("settled", screen === lastScreen);
  document.documentElement.classList.toggle("menu-open", screen === "menu");

  if (menuToggled) {
    // Opening the menu moves focus into it; closing returns focus to the menu button.
    root.querySelector(screen === "menu" ? ".menu-close" : ".menu-btn")?.focus();
  } else if (focused && screen === lastScreen) {
    [...root.querySelectorAll("[data-action]")].find(el => controlKey(el) === focused)?.focus();
  }
  // The menu sits over Home, so opening or closing it keeps the page where it was.
  if (resetScroll && !menuToggled) window.scrollTo(0, 0);
  lastScreen = screen;
}

function navigate(name) {
  history.pushState({ depth: (history.state?.depth ?? 0) + 1 }, "", `#/${name}`);
  render({ resetScroll: true });
}

function goBack() {
  if (history.state?.depth > 0) {
    history.back();
  } else {
    history.replaceState({ depth: 0 }, "", "#/home");
    render({ resetScroll: true });
  }
}

window.addEventListener("popstate", () => render({ resetScroll: true }));

// --- Game actions --------------------------------------------------------------------------

// Saves the game in progress for a mode, without changing it.
function saveGame(mode) {
  if (mode === "daily") {
    state.daily = withCurrent(state.daily, state.dailySession);
    persist(saveDaily(state.daily));
  } else {
    persist(saveSession(state.session));
  }
}

function updateSession(changes, mode = currentMode()) {
  if (mode === "daily") state.dailySession = { ...state.dailySession, ...changes };
  else state.session = { ...state.session, ...changes };
  hint = null;
  saveGame(mode);
}

function finishGame(status, mode) {
  const session = sessionFor(state, mode);
  const { game, elapsed, undos, counted } = session;
  const won = status === "won";
  state.streak = recordPlay(state.streak);
  if (mode === "daily") {
    const { date, puzzle } = session;
    const result = { date, n: puzzle.n, rule: puzzle.rule, score: getScore(game), total: getTotal(game), won, time: elapsed, undos };
    if (status === "revealed") result.revealed = true;
    state.daily = recordDailyResult(state.daily, result, counted);
  } else {
    state.stats = recordGame(state.stats, {
      size: game.size,
      score: getScore(game),
      won,
      time: state.settings.timed ? elapsed : null,
      alreadyCounted: counted,
    });
    persist(saveStats(state.stats));
  }
  updateSession({ counted: true }, mode);
  persist(saveStreak(state.streak));
}

function updateSettings(changes) {
  state.settings = { ...state.settings, ...changes };
  persist(saveSettings(state.settings));
}

const actions = {
  play() {
    const { game } = state.session;
    const resumable = game.size === state.settings.size && getStatus(game) === "playing";
    if (!resumable) updateSession(newSession(state.settings.size));
    navigate("play");
  },
  playDaily() {
    const session = state.dailySession;
    if (!session) return;
    navigate(getStatus(session.game) === "won" || session.revealed ? "daily/result" : "daily");
  },
  askReveal() {
    confirmReveal = true;
    render();
    root.querySelector('[data-action="cancelReveal"]')?.focus();
  },
  cancelReveal() {
    confirmReveal = false;
    render();
  },
  // Shows the daily puzzle's solution, which ends the day's puzzle: it's recorded as played
  // (and counts for the streak, like getting stuck), never as solved.
  revealSolution() {
    const session = state.dailySession;
    if (!session || session.revealed || getStatus(session.game) === "won") return;
    finishGame("revealed", "daily");
    updateSession({ revealed: true }, "daily");
    // Replace the play screen in history, so back goes home rather than to a locked board.
    history.replaceState(history.state, "", "#/daily/result");
    showSolution = true;
    render({ resetScroll: true });
  },
  tap({ x, y }) {
    [x, y] = [Number(x), Number(y)];
    const mode = currentMode();
    if (mode === "daily" && state.dailySession.revealed) return;
    confirmReveal = false;
    const { game } = sessionFor(state, mode);
    if (!game.knight) {
      updateSession({ game: start(x, y, game.size) }, mode);
    } else if (isLegalMove(game, x, y)) {
      updateSession({ game: move(game, x, y) }, mode);
    } else {
      return;
    }
    const status = getStatus(sessionFor(state, mode).game);
    if (status === "won" || status === "stuck") finishGame(status, mode);
    render();
  },
  undo() {
    const mode = currentMode();
    const { game, undos } = sessionFor(state, mode);
    // A daily puzzle's knight starts on clue 1, so there's nothing to undo before move 2.
    if (!game.knight || (mode === "daily" && (game.moves.length <= 1 || state.dailySession.revealed))) return;
    confirmReveal = false;
    updateSession({ game: undo(game), undos: undos + 1 }, mode);
    render();
  },
  hint() {
    if (currentMode() === "daily") return;
    const { game, hintsUsed } = state.session;
    if (!FEATURES.hints || getStatus(game) !== "playing" || hintsUsed >= MAX_HINTS) return;
    const suggestion = getHint(game);
    updateSession({ hintsUsed: hintsUsed + 1 });
    hint = suggestion;
    render();
  },
  restart() {
    const mode = currentMode();
    if (mode === "daily" && state.dailySession.revealed) return;
    confirmReveal = false;
    if (mode === "daily") {
      // Back to clue 1. The clock and undo count carry on, so a daily time stays fair.
      const { puzzle } = state.dailySession;
      updateSession({ game: startPuzzle(puzzle.size, rulesOf(puzzle)) }, mode);
    } else {
      updateSession(newSession(state.session.game.size), mode);
    }
    render();
  },
  toggleSolution() {
    if (!state.dailySession?.revealed) return;
    showSolution = !showSolution;
    render();
  },
  showResult: () => navigate(screenFor(currentMode(), "result")),
  share: () => navigate(screenFor(currentMode(), "share")),
  home() {
    history.replaceState({ depth: 0 }, "", "#/home");
    render({ resetScroll: true });
  },
  back: goBack,
  openMenu: () => navigate("menu"),
  closeMenu: goBack,
  setSize({ size }) {
    updateSettings({ size: Number(size) });
    render();
  },
  toggleTimed() {
    updateSettings({ timed: !state.settings.timed });
    render();
  },
  setTheme({ theme }) {
    updateSettings({ theme });
    applySettingsTheme();
    render();
  },
  setAppearance({ appearance }) {
    updateSettings({ appearance });
    applySettingsTheme();
    render();
  },
  async copyText(_, button) {
    const { text } = shareData(state, new Date(), currentMode());
    try {
      await navigator.clipboard.writeText(text);
      button.querySelector("span").textContent = "Copied";
    } catch (err) {
      // Some Android WebViews block the clipboard; the share sheet has "Copy" too.
      if (isNative) shareTextNative(text).catch(e => console.error("Share failed", e));
      else console.error("Copy failed", err);
    }
  },
  async shareImage() {
    const data = shareData(state, new Date(), currentMode());
    const blob = await drawShareCard(data);
    const file = new File([blob], `${appSlug}.png`, { type: "image/png" });
    if (isNative) {
      // Dismissing the share sheet rejects too; nothing to report then.
      await shareImageNative(blob, file.name, data.text).catch(err => console.warn("Share closed or failed", err));
      return;
    }
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: data.text });
      } catch (err) {
        if (err.name !== "AbortError") console.error("Share failed", err);
      }
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = file.name;
    link.click();
    URL.revokeObjectURL(link.href);
  },
};

root.addEventListener("click", event => {
  const el = event.target.closest("[data-action]");
  if (!el || el.disabled) return;
  actions[el.dataset.action]?.(el.dataset, el);
});

root.addEventListener("keydown", event => {
  if (confirmReveal && event.key === "Escape") actions.cancelReveal();
  if (currentScreen() !== "menu") return;
  if (event.key === "Escape") actions.closeMenu();
  // Keep Tab cycling inside the open menu instead of leaving the page.
  if (event.key === "Tab") {
    const controls = [...root.querySelectorAll(".drawer button")];
    const [first, last] = [controls[0], controls.at(-1)];
    if (event.shiftKey && document.activeElement === first) {
      last.focus();
      event.preventDefault();
    } else if (!event.shiftKey && document.activeElement === last) {
      first.focus();
      event.preventDefault();
    }
  }
});

// --- Timer ---------------------------------------------------------------------------------
// Counts only while the play screen is showing, the game is live and the app is in front.

let ticks = 0;
setInterval(() => {
  const screen = currentScreen();
  if ((screen !== "play" && screen !== "daily") || document.hidden) return;
  const mode = modeOf(screen);
  const session = sessionFor(state, mode);
  if (getStatus(session.game) !== "playing") return;
  const next = { ...session, elapsed: session.elapsed + 1 };
  if (mode === "daily") state.dailySession = next;
  else state.session = next;
  const clock = document.getElementById("clock");
  if (clock) clock.textContent = formatTime(next.elapsed);
  if (++ticks % 5 === 0) saveGame(mode);
}, 1000);

// --- Staying in sync -----------------------------------------------------------------------
// State is loaded once at startup, so reload it whenever it may have changed elsewhere:
// another browser tab saved (the "storage" event; web only), or the app comes back into view
// (switching tabs, or the phone app resuming, possibly on a new day). Without this a stale tab
// would show old numbers and overwrite newer saves when it finishes a game.

async function reloadState() {
  // A daily puzzle from before midnight stays while it's on screen; otherwise today's game is
  // rebuilt from the freshly loaded save.
  const keepDaily = currentMode() === "daily" && state.dailySession?.date !== toDateKey();
  try {
    Object.assign(state, await loadAll());
  } catch (err) {
    console.error("Failed to reload saved data", err);
    return;
  }
  if (!keepDaily) {
    state.dailySession = null;
    openToday();
  }
  hint = null;
  applySettingsTheme();
  render();
}

window.addEventListener("storage", event => {
  // key is null when storage was cleared; Capacitor Preferences prefixes its keys on the web.
  if (event.key === null || event.key.startsWith("CapacitorStorage.")) reloadState();
});

function saveGames() {
  saveGame("tour");
  if (state.dailySession) saveGame("daily");
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) saveGames();
  else reloadState();
});

// --- Start ---------------------------------------------------------------------------------

// Colors the page, and in the apps the status bar icons, for the saved theme and appearance.
const applySettingsTheme = () => syncSystemBars(applyTheme(state.settings.theme, state.settings.appearance));

// Android back button: step back through screens (closing the menu first); exit from Home.
onBackButton(() => {
  if (currentScreen() === "home") return false;
  goBack();
  return true;
});

// With the "system" appearance, follow the device as it switches between light and dark.
onSystemModeChange(() => {
  if (state.settings.appearance !== "system") return;
  applySettingsTheme();
  render();
});

history.replaceState({ depth: 0 }, "", location.hash || "#/home");
applySettingsTheme();
render();
try {
  Object.assign(state, await loadAll());
} catch (err) {
  console.error("Failed to load saved data", err);
}
applySettingsTheme();
render();
hideSplash();   // apps only: the splash covered the first draw, so the saved theme never flashes

// The daily puzzle list loads after the first draw; Home shows "Loading" on its card until then.
loadPuzzles()
  .then(list => {
    puzzles = list;
    openToday();
    render();
  })
  .catch(err => console.error("Failed to load the daily puzzles", err));

// Offline support and update prompts on the web. The native apps bundle their files already.
if (import.meta.env.PROD && "serviceWorker" in navigator && !isNative) {
  setupServiceWorker({
    beforeReload: () => Promise.all([
      saveSession(state.session),
      state.dailySession ? saveDaily(withCurrent(state.daily, state.dailySession)) : null,
    ]),
  });
}
