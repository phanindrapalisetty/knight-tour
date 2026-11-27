// Builds one daily puzzle: a board for the day's rule, a random knight's path over it, and as
// few clues as the target allows while the solver still finds exactly one solution.
// Pure and seeded: the same options always give the same puzzle. Used by scripts/daily-puzzles.mjs.
import { solve } from "./solver.js";
import { randomSource, shuffle, pick } from "./random.js";
import { SHAPES } from "./shapes.js";

const TOUR_BUDGET = 200_000;       // effort allowed to find a random tour on a board
const UNIQUE_BUDGET = 1_500_000;   // effort allowed to prove a hidden clue keeps a single solution
const MAX_ATTEMPTS = 40;

// Difficulty from 1 to 5, from how often the solver had to guess (see solver.js): it rises by
// one at each of these guess counts. A starting point, to be calibrated with playtest times.
// Past the last step a puzzle rates 6: too hard to be fun, and too slow to check, so never used.
export const RATING_STEPS = [10, 100, 1000, 10000, 100000];
export const rate = guesses => 1 + RATING_STEPS.filter(step => guesses >= step).length;

const allSquares = size => Array.from({ length: size * size }, (_, i) => [i % size, Math.floor(i / size)]);
const key = ([x, y]) => `${x},${y}`;

function without(squares, removed) {
  const gone = new Set(removed.map(key));
  return squares.filter(sq => !gone.has(key(sq)));
}

// A random self-avoiding knight's walk of `length` squares, for "Marked squares only": the walk
// becomes the marked squares, so the board always has a solution.
function randomWalk(size, length, random) {
  const moves = [[2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2], [1, -2], [2, -1]];
  const seen = new Set();
  const path = [];
  const free = ([x, y]) => x >= 0 && x < size && y >= 0 && y < size && !seen.has(key([x, y]));
  const step = ([x, y]) => moves.map(([dx, dy]) => [x + dx, y + dy]).filter(free);
  let budget = 100_000;
  function extend(sq) {
    if (--budget < 0) return false;
    seen.add(key(sq));
    path.push(sq);
    if (path.length === length) return true;
    for (const next of shuffle(step(sq), random)) if (extend(next)) return true;
    seen.delete(key(sq));
    path.pop();
    return false;
  }
  return extend(pick(allSquares(size), random)) ? path : null;
}

// The squares not played and, when the board fixes it, the knight's path; null to try again.
function board(spec, random) {
  const { rule, size } = spec;
  if (rule === "blocked") {
    return { off: shuffle(allSquares(size), random).slice(0, spec.blocked) };
  }
  if (rule === "shape") {
    const [shape, off] = pick(Object.entries(SHAPES[size]), random);
    return { off, shape };
  }
  if (rule === "marked") {
    const [low, high] = spec.marked;
    const walk = randomWalk(size, low + Math.floor(random() * (high - low + 1)), random);
    return walk && { off: without(allSquares(size), walk), tour: walk };
  }
  return { off: [] };
}

function findTour(spec, off, random) {
  const start = pick(without(allSquares(spec.size), off), random);
  const result = solve({ size: spec.size, off, clues: { 1: start }, closed: spec.rule === "closed" },
    { limit: 1, random, budget: TOUR_BUDGET });
  return result.solutions[0] ?? null;
}

// Hides clues one at a time, in random order. A hide is kept only if the answer stays unique and
// the puzzle doesn't get harder than `maxRating`; at least `keep` clues always stay.
function hideClues(base, tour, { keep, required, maxRating }, random) {
  let clues = Object.fromEntries(tour.map((sq, i) => [i + 1, sq]));
  let check = solve({ ...base, clues }, { limit: 2 });
  for (const n of shuffle(tour.map((_, i) => i + 1).filter(n => !required.includes(n)), random)) {
    if (Object.keys(clues).length <= keep) break;
    const { [n]: hidden, ...fewer } = clues;
    const result = solve({ ...base, clues: fewer }, { limit: 2, budget: UNIQUE_BUDGET });
    if (result.complete && result.count === 1 && rate(result.guesses) <= maxRating) {
      clues = fewer;
      check = result;
    }
  }
  return { clues, check };
}

// spec: { rule, size, rating: [min, max], minClues (fraction of squares always shown), blocked?,
// marked? }; seed: any string. Returns { rule, size, off, shape?, clues, solution, rating,
// guesses }, or null if no puzzle in the rating band was found.
export function generatePuzzle(spec, seed) {
  const random = randomSource(seed);
  const [minRating, maxRating] = spec.rating;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const layout = board(spec, random);
    if (!layout) continue;
    const tour = layout.tour ?? findTour(spec, layout.off, random);
    if (!tour) continue;
    const total = tour.length;
    const base = { size: spec.size, off: layout.off, closed: spec.rule === "closed" };
    const required = spec.rule === "start-finish" ? [1, total] : [1];
    const keep = Math.max(required.length, Math.round(total * spec.minClues));
    const { clues, check } = hideClues(base, tour, { keep, required, maxRating }, random);
    const rating = rate(check.guesses);
    if (check.count !== 1 || rating < minRating) continue;
    return {
      rule: spec.rule, size: spec.size, off: layout.off, shape: layout.shape,
      clues, solution: tour, rating, guesses: check.guesses,
    };
  }
  return null;
}
