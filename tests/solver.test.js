import { describe, it, expect } from "vitest";
import { solve } from "../src/daily/solver.js";
import { randomSource } from "../src/daily/random.js";
import { fromMoves, getStatus } from "../src/game.js";

const GRID_5 = [
  [1, 14, 9, 20, 3],
  [24, 19, 2, 15, 10],
  [13, 8, 25, 4, 21],
  [18, 23, 6, 11, 16],
  [7, 12, 17, 22, 5],
];
const TOUR_5 = GRID_5.flatMap((row, y) => row.map((n, x) => ({ n, sq: [x, y] })))
  .sort((a, b) => a.n - b.n).map(c => c.sq);

const puzzle = (size, clues, { off = [], closed = false } = {}) => ({ size, off, clues, closed });
const allClues = tour => Object.fromEntries(tour.map((sq, i) => [i + 1, sq]));
const isWon = (p, solution) => getStatus(fromMoves(solution, p.size, p)) === "won";

describe("solver", () => {
  it("finds the one solution when every number is given", () => {
    const result = solve(puzzle(5, allClues(TOUR_5)));
    expect(result).toMatchObject({ count: 1, complete: true });
    expect(result.solutions[0]).toEqual(TOUR_5);
  });

  it("counts all 304 open tours from a corner of the 5×5 board", () => {
    const result = solve(puzzle(5, { 1: [0, 0] }), { limit: Infinity });
    expect(result).toMatchObject({ count: 304, complete: true });
  });

  it("stops counting at the limit", () => {
    const result = solve(puzzle(5, { 1: [0, 0] }));
    expect(result.count).toBe(2);
    expect(result.solutions).toHaveLength(2);
  });

  it("every solution it returns follows the game's rules", () => {
    const p = puzzle(5, { 1: [0, 0], 9: TOUR_5[8], 20: TOUR_5[19] });
    const { solutions } = solve(p, { limit: 20 });
    expect(solutions.length).toBeGreaterThan(0);
    for (const s of solutions) {
      expect(isWon(p, s)).toBe(true);
      expect(s[8]).toEqual(TOUR_5[8]);
      expect(s[19]).toEqual(TOUR_5[19]);
    }
  });

  it("finds no closed tour on a board with an odd number of squares", () => {
    expect(solve(puzzle(5, { 1: [0, 0] }, { closed: true }))).toMatchObject({ count: 0, complete: true });
  });

  it("finds closed tours on 6×6", () => {
    const p = puzzle(6, { 1: [0, 0] }, { closed: true });
    const { solutions } = solve(p, { limit: 1 });
    expect(solutions).toHaveLength(1);
    expect(isWon(p, solutions[0])).toBe(true);
  });

  it("keeps off the squares that aren't played", () => {
    const p = puzzle(5, { 1: TOUR_5[0] }, { off: [TOUR_5.at(-1)] });
    const { solutions } = solve(p, { limit: 5 });
    expect(solutions.length).toBeGreaterThan(0);
    for (const s of solutions) {
      expect(s).toHaveLength(24);
      expect(isWon(p, s)).toBe(true);
    }
  });

  it("reports clues that contradict each other as unsolvable", () => {
    // Move 2 can't be two squares away in a straight line from move 1.
    expect(solve(puzzle(5, { 1: [0, 0], 2: [0, 2] })).count).toBe(0);
  });

  it("gives up when it runs out of budget, and says so", () => {
    const result = solve(puzzle(8, { 1: [0, 0] }), { limit: Infinity, budget: 1000 });
    expect(result.complete).toBe(false);
    expect(result.nodes).toBeLessThanOrEqual(1001);
  });

  it("needs no guesses when every number is given, and some when few are", () => {
    expect(solve(puzzle(5, allClues(TOUR_5))).guesses).toBe(0);
    expect(solve(puzzle(5, { 1: [0, 0] })).guesses).toBeGreaterThan(0);
  });

  it("finds a random tour that is the same for the same seed", () => {
    const p = puzzle(6, { 1: [2, 2] });
    const a = solve(p, { limit: 1, random: randomSource("seed-a") }).solutions[0];
    const again = solve(p, { limit: 1, random: randomSource("seed-a") }).solutions[0];
    const seeds = ["seed-b", "seed-c", "seed-d", "seed-e"];
    const others = seeds.map(s => JSON.stringify(solve(p, { limit: 1, random: randomSource(s) }).solutions[0]));
    expect(again).toEqual(a);
    expect(isWon(p, a)).toBe(true);
    expect(others.some(o => o !== JSON.stringify(a))).toBe(true);
  });
});

describe("random source", () => {
  it("repeats for the same seed and stays in [0, 1)", () => {
    const a = randomSource("2027-01-14");
    const b = randomSource("2027-01-14");
    const values = Array.from({ length: 100 }, () => a());
    expect(Array.from({ length: 100 }, () => b())).toEqual(values);
    expect(values.every(v => v >= 0 && v < 1)).toBe(true);
    expect(randomSource("2027-01-15")()).not.toBe(values[0]);
  });
});
