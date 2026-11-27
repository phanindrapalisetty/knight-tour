import { getScore, getStatus, getTotal, toNotation } from "../game.js";
import { displayedStreak } from "../streak.js";
import { sizeStats } from "../stats.js";
import { formatTime, plural } from "../format.js";
import { boardLabels, resultCells } from "./board.js";
import { sessionFor, titleFor, revealConfirm } from "./mode.js";
import { FEATURES } from "../features.js";
import * as icon from "../icons.js";

function streakLine(streak) {
  const current = displayedStreak(streak);
  const gap = streak.best - current;
  return gap > 0 ? `${plural(gap, "day")} to beat your best.` : "That's your best streak yet.";
}

function tourSummary(state, game, won) {
  const visited = getScore(game);
  const first = toNotation(...game.moves[0], game.size);
  const last = toNotation(...game.moves.at(-1), game.size);
  const best = sizeStats(state.stats, game.size).bestScore;
  const size = `${game.size}×${game.size}`;
  return won
    ? `Your knight visited every square once, from ${first} to ${last}.`
    : `Your knight visited ${visited} of ${getTotal(game)} squares, from ${first} to ${last}. `
      + (visited >= best ? `That's your best on ${size}.` : `Your best on ${size} is ${best}.`);
}

function dailySummary(session, won, showingSolution) {
  const { game, elapsed, undos, revealed } = session;
  const reached = `${getScore(game)} of ${getTotal(game)} squares`;
  if (showingSolution) return "The puzzle's only solution, numbered move by move.";
  if (won) return `You found the only solution in ${formatTime(elapsed)}${undos ? ` with ${plural(undos, "undo")}` : ", without an undo"}.`;
  if (revealed) return `Your knight reached ${reached} before showing the solution.`;
  return `Your knight reached ${reached}. Go back to undo a few moves and try again, or see the solution.`;
}

// A daily puzzle you didn't solve: ask before revealing the solution; once revealed, switch
// between it and your own board.
function solutionControls(session, solving, confirmReveal) {
  if (session.revealed) {
    return `<button class="btn btn-outline" data-action="toggleSolution" aria-pressed="${solving}">${solving ? "Show my board" : "Show solution"}</button>`;
  }
  return confirmReveal ? revealConfirm() : `<button class="btn btn-outline" data-action="askReveal">${icon.eye}Show solution</button>`;
}

// Shown for any finished game: a full tour, one that got stuck part-way, or a daily puzzle whose
// solution was shown. `showSolution` swaps the board for the solution, once it's been revealed.
export function renderResult(state, mode = "tour", { showSolution = false, confirmReveal = false } = {}) {
  const session = sessionFor(state, mode);
  const daily = mode === "daily";
  const puzzle = daily ? session.puzzle : null;
  const { game } = session;
  const total = getTotal(game);
  const visited = getScore(game);
  const won = getStatus(game) === "won";
  const solving = daily && !won && session.revealed && showSolution;
  const { ranks, files } = boardLabels(game.size);
  const { title, chip } = titleFor(session, mode);
  const cells = resultCells(game, { puzzle, solution: solving ? puzzle.solution : null });
  const summary = daily ? dailySummary(session, won, solving) : tourSummary(state, game, won);
  const boardLabel = solving ? "The solution, every square numbered"
    : won ? "Completed board, every square visited" : `Final board, ${visited} of ${total} squares visited`;

  return `
    <div class="screen result" style="--n:${game.size}">
      <header class="topbar">
        <button class="icon-btn" data-action="back" aria-label="Back">${icon.back}</button>
        <div class="topbar-title">
          <span class="title">${title}</span>
          <span class="muted small">${chip}</span>
        </div>
        <div class="topbar-spacer"></div>
      </header>

      <div class="board-area">
        <div class="ranks mono" aria-hidden="true">${ranks}</div>
        <div class="board" role="img" aria-label="${boardLabel}">${cells}</div>
        <div class="files mono" aria-hidden="true">${files}</div>
      </div>

      <section class="sheet" aria-label="Result">
        <div class="sheet-head">
          <span class="eyebrow">${visited} / ${total} squares</span>
          <h1>${won ? (daily ? "Solved" : "Tour complete") : session.revealed ? "Solution shown" : "No moves left"}</h1>
          <p class="muted">${summary}</p>
        </div>
        <dl class="tiles tiles-auto">
          <div class="tile"><dt>Time</dt><dd>${formatTime(session.elapsed)}</dd></div>
          ${FEATURES.hints && !daily ? `<div class="tile"><dt>Hints</dt><dd>${session.hintsUsed}</dd></div>` : ""}
          <div class="tile"><dt>Undos</dt><dd>${session.undos}</dd></div>
        </dl>
        ${daily && !won ? solutionControls(session, solving, confirmReveal) : ""}
        <div class="streak-callout">
          <span class="flame">${icon.flame(32)}</span>
          <div>
            <b>${displayedStreak(state.streak)} day streak</b>
            <span class="muted small">${streakLine(state.streak)}</span>
          </div>
        </div>
        <div class="two-buttons">
          <button class="btn btn-outline btn-large" data-action="share">${icon.share}Share</button>
          <button class="btn btn-primary btn-large" data-action="home">Back home</button>
        </div>
      </section>
    </div>`;
}
