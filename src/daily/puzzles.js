// The daily puzzle list (puzzles.json, built by scripts/daily-puzzles.mjs) and today's lookup.
// In the file, squares are in chess notation so it stays readable:
//   { "n": 12, "date": "2027-01-14", "rule": "closed", "size": 6, "off": [],
//     "clues": { "1": "c3", "9": "e5" }, "solution": "c3 e4 …", "rating": 4 }
import { toNotation, fromNotation } from "../game.js";
import { daysBetween } from "../dates.js";

export function toEntry(n, date, puzzle) {
  const sq = ([x, y]) => toNotation(x, y, puzzle.size);
  return {
    n,
    date,
    rule: puzzle.rule,
    size: puzzle.size,
    ...(puzzle.shape ? { shape: puzzle.shape } : {}),
    off: puzzle.off.map(sq),
    clues: Object.fromEntries(Object.entries(puzzle.clues).map(([k, v]) => [k, sq(v)])),
    solution: puzzle.solution.map(sq).join(" "),
    rating: puzzle.rating,
  };
}

// An entry from the file, with its squares as [x, y] for the game.
export function fromEntry(entry) {
  const sq = s => fromNotation(s, entry.size);
  return {
    ...entry,
    off: entry.off.map(sq),
    clues: Object.fromEntries(Object.entries(entry.clues).map(([k, v]) => [Number(k), sq(v)])),
    solution: entry.solution.split(" ").map(sq),
  };
}

// The game's rules for a puzzle (see createGame in game.js).
export const rulesOf = puzzle => ({ off: puzzle.off, clues: puzzle.clues, closed: puzzle.rule === "closed" });

// Today's puzzle. Before the first date (a clock set wrong) it's #1; after the last, the list
// starts again from #1 until an app update brings more, and `repeat` says so.
export function puzzleFor(list, today) {
  const day = daysBetween(list[0].date, today);
  const index = day < 0 ? 0 : day % list.length;
  return { puzzle: fromEntry(list[index]), repeat: day >= list.length };
}

// Loaded on demand, so it doesn't slow down starting the app; the service worker caches it.
export async function loadPuzzles() {
  const { default: list } = await import("./puzzles.json");
  return list;
}
