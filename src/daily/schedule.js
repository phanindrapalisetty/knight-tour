// Which puzzle each date gets: the rule, board and difficulty for its weekday. Read by the
// puzzle script when it builds the list, and by the tests that check the shipped list.
import { randomSource, pick } from "./random.js";
import { weekdayOf } from "../dates.js";

// Daily #1. Puzzles are built from this date on; set it to the release date of the first
// version with daily puzzles, then rebuild the list (npm run daily:puzzles -- --rebuild). After
// that day the list can only grow: once players have seen a date, its puzzle must never change.
export const LAUNCH_DATE = "2026-12-07";

// Monday (easy) to Sunday (hard). Ratings run 1–5 (see RATING_STEPS in generate.js); minClues is
// the share of squares always shown as clues, so even hard puzzles have something to go on.
export const WEEK = [
  { rules: ["numbers"], sizes: [5, 6], rating: [1, 1], minClues: 0.2 },
  { rules: ["blocked"], sizes: [6], blocked: 3, rating: [2, 2], minClues: 0.15 },
  { rules: ["start-finish"], sizes: [6, 7], rating: [2, 3], minClues: 0.12 },
  { rules: ["shape"], sizes: [7, 8], rating: [3, 3], minClues: 0.12 },
  { rules: ["marked"], sizes: [8], marked: [30, 40], rating: [3, 4], minClues: 0.1 },
  { rules: ["closed"], sizes: [6], rating: [4, 4], minClues: 0.1 },
  { rules: ["closed", "numbers"], sizes: [8], rating: [5, 5], minClues: 0.1 },
];

// The generator's settings for a date: its weekday's row, with the rule and size picked by a
// random source seeded from the date, so the choice is the same every time.
export function specFor(date) {
  const { rules, sizes, ...week } = WEEK[weekdayOf(date)];
  const random = randomSource(`spec-${date}`);
  return { ...week, rule: pick(rules, random), size: pick(sizes, random) };
}
