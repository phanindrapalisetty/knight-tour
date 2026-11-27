// Drawing the board's squares, shared by the Play and Result screens. The Knight's Tour shows
// visited squares as crosses; a daily puzzle shows move numbers, its clues, and its unplayed
// squares the way the day's rule draws them (see src/daily/rules.js).
import { OFF, getLegalMoves, toNotation, clueAt } from "../game.js";
import { RULES } from "../daily/rules.js";
import * as icon from "../icons.js";

const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
const shade = (x, y) => ((x + y) % 2 ? "sq-dark" : "sq-light");

export function boardLabels(size) {
  const ranks = Array.from({ length: size }, (_, i) => `<span>${size - i}</span>`).join("");
  const files = Array.from({ length: size }, (_, i) => `<span>${"abcdefgh"[i]}</span>`).join("");
  return { ranks, files };
}

// Grid order, top-left first: calls draw(x, y, square in notation) for every square.
function eachSquare(size, draw) {
  return Array.from({ length: size * size }, (_, i) => {
    const [x, y] = [i % size, Math.floor(i / size)];
    return draw(x, y, toNotation(x, y, size));
  }).join("");
}

// A square that isn't played. `tag` is "button" on the play screen, "span" on the result.
function offCell(rule, x, y, sq, tag) {
  const style = RULES[rule]?.off;
  if (style === "gap") return `<span class="cell cell-gap" aria-hidden="true"></span>`;
  const label = style === "stone" ? "blocked" : "not in this puzzle";
  const attrs = tag === "button" ? `aria-label="${sq}, ${label}" disabled` : "";
  const inner = style === "stone" ? `<span class="stone"></span>` : "";
  return `<${tag} class="cell ${shade(x, y)} ${style === "stone" ? "" : "cell-dim"}" ${attrs}>${inner}</${tag}>`;
}

const clueBadge = (n, { last, next } = {}) =>
  `<span class="clue ${last ? "clue-end" : ""} ${next ? "clue-next" : ""}">${n}</span>`;
const moveNumber = n => `<span class="num">${n}</span>`;

// The play screen's squares. `puzzle` is the daily puzzle, or null for the Knight's Tour.
export function playCells(game, { hint = null, puzzle = null } = {}) {
  const legal = getLegalMoves(game);
  const last = puzzle?.rule === "start-finish" ? puzzle.solution.length : null;
  const start = puzzle?.rule === "closed" ? game.moves[0] : null;
  return eachSquare(game.size, (x, y, sq) => {
    const order = game.board[y][x];
    if (order === OFF) return offCell(puzzle.rule, x, y, sq, "button");
    const ring = same(start, [x, y]) ? "cell-start" : "";
    const tap = `data-action="tap" data-x="${x}" data-y="${y}"`;
    if (same(game.knight, [x, y])) {
      const label = puzzle ? `${sq}, knight here, move ${order + 1}` : `${sq}, knight here`;
      return `<button class="cell sq-current ${ring}" aria-label="${label}" ${tap}>${icon.knight("70%", "var(--accent)")}</button>`;
    }
    const clue = puzzle ? clueAt(game, x, y) : null;
    if (legal.some(m => same(m, [x, y]))) {
      const hinted = same(hint, [x, y]);
      const inner = clue ? clueBadge(clue, { last: clue === last, next: true })
        : `<span class="${hinted ? "dot dot-hint" : "dot"}"></span>`;
      const label = clue ? `${sq}, move ${clue}, move here` : `${sq}, ${hinted ? "suggested move" : "move here"}`;
      return `<button class="cell ${shade(x, y)}" aria-label="${label}" ${tap}>${inner}</button>`;
    }
    if (order >= 0) {
      const label = puzzle ? `${sq}, move ${order + 1}` : `${sq}, visited`;
      return `<button class="cell ${shade(x, y)} ${ring}" aria-label="${label}" disabled>${puzzle ? moveNumber(order + 1) : icon.cross("55%")}</button>`;
    }
    if (clue) {
      return `<button class="cell ${shade(x, y)}" aria-label="${sq}, move ${clue}" disabled>${clueBadge(clue, { last: clue === last })}</button>`;
    }
    const idle = !game.knight;
    return `<button class="cell ${shade(x, y)}" aria-label="${sq}${idle ? ", start here" : ""}" ${idle ? tap : "disabled"}></button>`;
  });
}

// The result screen's squares: the finished board, or the puzzle's solution when `solution`
// is given. The first and last squares of the path are highlighted.
export function resultCells(game, { puzzle = null, solution = null } = {}) {
  const numberAt = solution
    ? Object.fromEntries(solution.map(([x, y], i) => [`${x},${y}`, i]))
    : null;
  const visited = solution ? solution.length : game.moves.length;
  return eachSquare(game.size, (x, y, sq) => {
    if (game.board[y][x] === OFF) return offCell(puzzle.rule, x, y, sq, "span");
    const order = numberAt ? numberAt[`${x},${y}`] ?? -1 : game.board[y][x];
    const end = order === 0 || order === visited - 1;
    const cls = end ? "sq-current" : shade(x, y);
    if (order === -1) return `<span class="cell ${cls}"></span>`;
    return `<span class="cell ${cls}">${puzzle ? moveNumber(order + 1) : icon.cross("55%")}</span>`;
  });
}

// The small board on Home's daily card: unplayed squares, clues and the start.
export function miniCells(puzzle) {
  const off = new Set(puzzle.off.map(([x, y]) => `${x},${y}`));
  const clued = new Set(Object.values(puzzle.clues).map(([x, y]) => `${x},${y}`));
  const style = RULES[puzzle.rule].off;
  const [sx, sy] = puzzle.clues[1];
  return eachSquare(puzzle.size, (x, y) => {
    const key = `${x},${y}`;
    if (off.has(key)) return `<span class="${style === "gap" ? "mini-gap" : `${shade(x, y)} mini-${style}`}"></span>`;
    const mark = x === sx && y === sy ? "mini-start" : clued.has(key) ? "mini-clue" : "";
    return `<span class="${shade(x, y)} ${mark}"></span>`;
  });
}
