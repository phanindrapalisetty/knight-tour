import { getLegalMoves, getScore, getTotal, getStatus, toNotation } from "../game.js";
import { MAX_HINTS } from "../session.js";
import { FEATURES } from "../features.js";
import { RULES } from "../daily/rules.js";
import { formatTime, plural } from "../format.js";
import { boardLabels, playCells } from "./board.js";
import { sessionFor, titleFor, revealConfirm } from "./mode.js";
import * as icon from "../icons.js";

export { boardLabels };

function legend(daily) {
  return `
    <div class="legend small muted" aria-label="Legend">
      <span><span class="legend-dot"></span>Possible move</span>
      ${daily
        ? `<span><span class="clue legend-badge">9</span>Clue: land here on move 9</span>`
        : `<span>${icon.cross(12)}Visited</span>`}
    </div>`;
}

// `mode` is "tour" for the Knight's Tour or "daily" for today's puzzle (see mode.js).
// `confirmReveal` shows the "Show the solution?" question over the controls.
export function renderPlay(state, hint, mode = "tour", { confirmReveal = false } = {}) {
  const session = sessionFor(state, mode);
  const daily = mode === "daily";
  const puzzle = daily ? session.puzzle : null;
  const { game } = session;
  const status = getStatus(game);
  const count = getScore(game);
  const total = getTotal(game);
  const legal = getLegalMoves(game).length;
  const hintsLeft = MAX_HINTS - session.hintsUsed;
  const showHints = FEATURES.hints && !daily;
  const { ranks, files } = boardLabels(game.size);
  const { title, chip } = titleFor(session, mode);
  const movesText = { idle: "Tap any square to start", won: "Solved", stuck: "No moves left" }[status]
    ?? `${plural(legal, "move")} available`;
  const cur = game.knight ? toNotation(...game.knight, game.size) : "";
  // A daily puzzle starts with the knight placed, so there's nothing to undo before move 2.
  const atStart = daily ? count <= 1 : status === "idle";

  return `
    <div class="screen play" style="--n:${game.size}">
      <header class="topbar">
        <button class="icon-btn" data-action="back" aria-label="Back to home">${icon.back}</button>
        <div class="topbar-title">
          <span class="title">${title}</span>
          <span class="chip">${chip}</span>
        </div>
        ${daily || state.settings.timed
          ? `<div class="clock mono" id="clock" role="timer" aria-label="Time elapsed">${formatTime(session.elapsed)}</div>`
          : `<div class="topbar-spacer"></div>`}
      </header>

      <div class="progress">
        <div class="progress-row">
          <span class="muted"><span class="count">${count}</span> / ${total} squares</span>
          <span class="muted small strong">${movesText}</span>
        </div>
        <div class="bar"><div style="width:${Math.round(count / total * 100)}%"></div></div>
        ${daily ? `<p class="rule-reminder small"><b>${RULES[puzzle.rule].name}.</b> ${RULES[puzzle.rule].reminder}</p>` : ""}
      </div>

      <div class="board-area">
        <div class="ranks mono" aria-hidden="true">${ranks}</div>
        <div class="board" role="grid" aria-label="Chess board">${playCells(game, { hint, puzzle })}</div>
        <div class="files mono" aria-hidden="true">${files}</div>
      </div>

      ${legend(daily)}

      ${status === "stuck" ? `
        <div class="banner banner-stuck" role="status">
          <div class="banner-text">
            <b>No moves left from ${cur}</b>
            <span class="muted small">You covered ${count} of ${total} squares. Undo a few moves, restart, or share it.</span>
          </div>
          <button class="btn btn-ink" data-action="showResult">See result</button>
        </div>` : ""}
      ${status === "won" ? `
        <button class="banner banner-won" data-action="showResult" role="status">
          <b>Solved. All ${total} squares.</b>
          <span class="small">See your result</span>
        </button>` : ""}

      ${confirmReveal && daily && status !== "won" ? revealConfirm() : ""}

      <div class="actions">
        <button class="action-btn" data-action="undo" ${atStart ? "disabled" : ""}>${icon.undo}Undo</button>
        ${showHints ? `
        <button class="action-btn" data-action="hint" ${status !== "playing" || hintsLeft === 0 ? "disabled" : ""}>
          ${icon.hint}Hint
          <span class="badge mono ${hintsLeft ? "" : "badge-empty"}" aria-label="${hintsLeft} of ${MAX_HINTS} hints left">${hintsLeft}/${MAX_HINTS}</span>
        </button>` : ""}
        <button class="action-btn" data-action="restart" ${atStart ? "disabled" : ""}>${icon.restart}Restart</button>
        ${daily ? `<button class="action-btn" data-action="askReveal" ${status === "won" ? "disabled" : ""}>${icon.eye}Solution</button>` : ""}
      </div>
      ${showHints && hintsLeft === 0 && status === "playing" ? `<p class="muted small" role="status">You've used all ${MAX_HINTS} hints for this game.</p>` : ""}
    </div>`;
}
