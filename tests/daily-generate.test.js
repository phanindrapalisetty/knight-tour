import { describe, it, expect } from "vitest";
import { generatePuzzle, rate } from "../src/daily/generate.js";
import { solve } from "../src/daily/solver.js";
import { specFor, WEEK, LAUNCH_DATE } from "../src/daily/schedule.js";
import { toEntry, fromEntry, rulesOf, puzzleFor } from "../src/daily/puzzles.js";
import { fromMoves, getStatus, getTotal, createGame } from "../src/game.js";
import { addDays, weekdayOf } from "../src/dates.js";

// Quick settings for each rule, so these tests stay fast; the real ones are in schedule.js.
const SPECS = [
  { rule: "numbers", size: 5, rating: [1, 1], minClues: 0.2 },
  { rule: "blocked", size: 6, blocked: 3, rating: [1, 2], minClues: 0.15 },
  { rule: "start-finish", size: 6, rating: [1, 3], minClues: 0.12 },
  { rule: "shape", size: 7, rating: [1, 3], minClues: 0.12 },
  { rule: "marked", size: 8, marked: [30, 34], rating: [1, 3], minClues: 0.1 },
  { rule: "closed", size: 6, rating: [1, 4], minClues: 0.1 },
];

describe("daily puzzle generator", () => {
  for (const spec of SPECS) {
    it(`builds a ${spec.rule} puzzle with exactly one solution, in its rating band`, () => {
      const p = generatePuzzle(spec, `test-${spec.rule}`);
      expect(p).not.toBeNull();
      const rules = rulesOf(p);
      const check = solve({ size: p.size, ...rules }, { limit: 2 });
      expect(check).toMatchObject({ count: 1, complete: true });
      expect(check.solutions[0]).toEqual(p.solution);
      expect(p.rating).toBe(rate(check.guesses));
      expect(p.rating).toBeGreaterThanOrEqual(spec.rating[0]);
      expect(p.rating).toBeLessThanOrEqual(spec.rating[1]);
      expect(p.clues[1]).toEqual(p.solution[0]);
      expect(Object.keys(p.clues).length).toBeGreaterThanOrEqual(Math.round(p.solution.length * spec.minClues));
      // The game accepts the solution as a win.
      expect(getStatus(fromMoves(p.solution, p.size, rules))).toBe("won");
    });
  }

  it("follows each rule's board", () => {
    const byRule = Object.fromEntries(SPECS.map(s => [s.rule, generatePuzzle(s, `test-${s.rule}`)]));
    expect(byRule.numbers.off).toEqual([]);
    expect(byRule.blocked.off).toHaveLength(3);
    expect(byRule["start-finish"].clues[36]).toEqual(byRule["start-finish"].solution.at(-1));
    expect(byRule.shape.shape).toBeTruthy();
    expect(64 - byRule.marked.off.length).toBeGreaterThanOrEqual(30);
    const closed = byRule.closed;
    const [a, b] = [closed.solution[0], closed.solution.at(-1)];
    expect([Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])].sort()).toEqual([1, 2]);
  });

  it("gives the same puzzle for the same seed", () => {
    expect(generatePuzzle(SPECS[0], "same")).toEqual(generatePuzzle(SPECS[0], "same"));
    expect(generatePuzzle(SPECS[0], "same")).not.toEqual(generatePuzzle(SPECS[0], "other"));
  });

  it("rates by how often the solver guesses", () => {
    expect([0, 9, 10, 99, 100, 1000, 10000, 99999, 100000].map(rate)).toEqual([1, 1, 2, 2, 3, 4, 5, 5, 6]);
  });
});

describe("daily schedule", () => {
  it("has a row for every weekday, getting harder towards Sunday", () => {
    expect(WEEK).toHaveLength(7);
    for (let i = 1; i < 7; i++) expect(WEEK[i].rating[1]).toBeGreaterThanOrEqual(WEEK[i - 1].rating[1]);
  });

  it("picks the rule and size from the date's weekday, the same every time", () => {
    for (let d = 0; d < 14; d++) {
      const date = addDays(LAUNCH_DATE, d);
      const spec = specFor(date);
      const week = WEEK[weekdayOf(date)];
      expect(week.rules).toContain(spec.rule);
      expect(week.sizes).toContain(spec.size);
      expect(specFor(date)).toEqual(spec);
    }
  });
});

describe("puzzle list", () => {
  const puzzle = generatePuzzle(SPECS[3], "test-shape");
  const list = [0, 1, 2].map(i => toEntry(i + 1, addDays("2027-01-04", i), puzzle));

  it("round-trips an entry through the file format", () => {
    const back = fromEntry(list[0]);
    expect(back).toMatchObject({ rule: puzzle.rule, size: puzzle.size, off: puzzle.off, clues: puzzle.clues, solution: puzzle.solution });
    expect(getTotal(createGame(back.size, rulesOf(back)))).toBe(puzzle.solution.length);
    expect(JSON.parse(JSON.stringify(list[0]))).toEqual(list[0]);
  });

  it("looks up today's puzzle by date", () => {
    expect(puzzleFor(list, "2027-01-05")).toMatchObject({ puzzle: { n: 2 }, repeat: false });
    expect(puzzleFor(list, "2026-12-01")).toMatchObject({ puzzle: { n: 1 }, repeat: false });
    expect(puzzleFor(list, "2027-01-07")).toMatchObject({ puzzle: { n: 1 }, repeat: true });
    expect(puzzleFor(list, "2027-01-09")).toMatchObject({ puzzle: { n: 3 }, repeat: true });
  });
});
