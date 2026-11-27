export const SIZES = [5, 6, 7, 8];
export const DEFAULT_SIZE = 8;

// Marks a square that isn't part of the board in a daily puzzle (blocked, cut away or unmarked).
export const OFF = -2;

const KNIGHT_MOVES = [
  [2, 1], [1, 2], [-1, 2], [-2, 1],
  [-2, -1], [-1, -2], [1, -2], [2, -1],
];

// Daily puzzles add rules; the Knight's Tour has none.
//   off:    squares that aren't played, [[x, y], …]
//   clues:  move number (from 1) → the square that move must land on, { 1: [x, y], … }
//   closed: whether the last square must be a knight's move from the first
const NO_RULES = Object.freeze({ off: [], clues: {}, closed: false });

// board[y][x] holds the move number that visited the square (from 0), -1 if unvisited, or OFF.
// y = 0 is the top rank, as drawn on screen.
export function createGame(size = DEFAULT_SIZE, rules = NO_RULES) {
  const off = new Set(rules.off.map(([x, y]) => y * size + x));
  return {
    size,
    board: Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => (off.has(y * size + x) ? OFF : -1))),
    knight: null,
    moves: [],
    rules,
  };
}

const same = (a, b) => a[0] === b[0] && a[1] === b[1];

export function isKnightMove([x1, y1], [x2, y2]) {
  const dx = Math.abs(x1 - x2);
  const dy = Math.abs(y1 - y2);
  return (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
}

function isFree(game, x, y) {
  return x >= 0 && x < game.size && y >= 0 && y < game.size && game.board[y][x] === -1;
}

// The clue number shown on a square, or null.
export function clueAt(game, x, y) {
  const found = Object.entries(game.rules.clues).find(([, sq]) => same(sq, [x, y]));
  return found ? Number(found[0]) : null;
}

// Whether the next move may land on (x, y), ignoring where the knight is: the square is free,
// it isn't clued for a different move, the next move's clue (if any) is this square, and on a
// closed tour the last square is a knight's move from the first.
function canEnter(game, x, y) {
  if (!isFree(game, x, y)) return false;
  const next = game.moves.length + 1;
  const { clues, closed } = game.rules;
  if (clues[next]) return same(clues[next], [x, y]);
  if (clueAt(game, x, y) !== null) return false;
  if (closed && next === getTotal(game) && next > 1) return isKnightMove(game.moves[0], [x, y]);
  return true;
}

export function getLegalMoves(game) {
  if (!game.knight) return [];
  const [x, y] = game.knight;
  return KNIGHT_MOVES
    .map(([dx, dy]) => [x + dx, y + dy])
    .filter(([nx, ny]) => canEnter(game, nx, ny));
}

export function isLegalMove(game, x, y) {
  return getLegalMoves(game).some(m => same(m, [x, y]));
}

function visit(game, x, y) {
  const board = game.board.map(row => [...row]);
  board[y][x] = game.moves.length;
  return { ...game, board, knight: [x, y], moves: [...game.moves, [x, y]] };
}

export function start(x, y, size = DEFAULT_SIZE, rules = NO_RULES) {
  return visit(createGame(size, rules), x, y);
}

// A daily puzzle opens with the knight already on clue 1.
export function startPuzzle(size, rules) {
  return start(...rules.clues[1], size, rules);
}

const hasFixedStart = game => Boolean(game.rules.clues[1]);

// Returns the new game, or null if the move is not legal.
export function move(game, x, y) {
  return isLegalMove(game, x, y) ? visit(game, x, y) : null;
}

// Steps back one move. Undoing the starting square returns to an empty board, except in a
// puzzle with a fixed start, where the knight stays on it.
export function undo(game) {
  if (game.moves.length <= 1) return hasFixedStart(game) ? game : createGame(game.size, game.rules);
  const [x, y] = game.moves.at(-1);
  const board = game.board.map(row => [...row]);
  board[y][x] = -1;
  const moves = game.moves.slice(0, -1);
  return { ...game, board, knight: moves.at(-1), moves };
}

// Warnsdorff's rule: suggest the legal move with the fewest onward moves.
export function getHint(game) {
  let best = null;
  let bestCount = Infinity;
  for (const [x, y] of getLegalMoves(game)) {
    const count = getLegalMoves(visit(game, x, y)).length;
    if (count < bestCount) {
      best = [x, y];
      bestCount = count;
    }
  }
  return best;
}

// Rebuilds a game from saved moves, or returns null if they don't form a legal tour.
export function fromMoves(moves, size = DEFAULT_SIZE, rules = NO_RULES) {
  if (!SIZES.includes(size) || !Array.isArray(moves)) return null;
  let game = createGame(size, rules);
  for (const square of moves) {
    if (!Array.isArray(square) || square.length !== 2 || !square.every(Number.isInteger)) return null;
    const [x, y] = square;
    if (!game.knight) {
      if (!canEnter(game, x, y)) return null;
      game = visit(game, x, y);
    } else {
      game = move(game, x, y);
      if (!game) return null;
    }
  }
  return game;
}

export function getScore(game) {
  return game.moves.length;
}

// Squares to visit: the whole board, less any that aren't played.
export function getTotal(game) {
  return game.size * game.size - game.rules.off.length;
}

export function getStatus(game) {
  if (!game.knight) return "idle";
  if (game.moves.length === getTotal(game)) return "won";
  if (getLegalMoves(game).length === 0) return "stuck";
  return "playing";
}

const FILES = "abcdefgh";

export function toNotation(x, y, size = DEFAULT_SIZE) {
  return FILES[x] + (size - y);
}

// "c3" → [2, size - 3], or null if it isn't a square of the board.
export function fromNotation(square, size = DEFAULT_SIZE) {
  const match = typeof square === "string" && square.match(/^([a-h])([1-8])$/);
  if (!match) return null;
  const x = FILES.indexOf(match[1]);
  const y = size - Number(match[2]);
  return x < size && y >= 0 ? [x, y] : null;
}
