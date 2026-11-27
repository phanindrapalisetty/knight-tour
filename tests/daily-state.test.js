import { describe, it, expect } from "vitest";
import {
  emptyDaily, parseDaily, withCurrent, recordDailyResult, openDaily, DAILY_VERSION,
} from "../src/daily/state.js";
import { fromEntry } from "../src/daily/puzzles.js";
import { move, getStatus } from "../src/game.js";
import list from "../src/daily/puzzles.json";

const puzzle = fromEntry(list[0]);
const today = puzzle.date;

const result = (changes = {}) => ({
  date: today, n: 1, rule: "numbers", score: 36, total: 36, won: true, time: 100, undos: 0, ...changes,
});

describe("daily saved data", () => {
  it("opens today's puzzle fresh, with the knight on clue 1", () => {
    const s = openDaily(emptyDaily(), puzzle, today);
    expect(s).toMatchObject({ date: today, elapsed: 0, undos: 0, counted: false, puzzle });
    expect(s.game.knight).toEqual(puzzle.clues[1]);
    expect(getStatus(s.game)).toBe("playing");
  });

  it("resumes today's puzzle from the saved moves", () => {
    const first = openDaily(emptyDaily(), puzzle, today);
    const played = { ...first, game: move(first.game, ...puzzle.solution[1]), elapsed: 12, undos: 1 };
    const record = parseDaily(JSON.stringify(withCurrent(emptyDaily(), played)));
    const again = openDaily(record, puzzle, today);
    expect(again.game.moves).toEqual(played.game.moves);
    expect(again).toMatchObject({ elapsed: 12, undos: 1 });
  });

  it("closes out a save from an earlier day instead of resuming it", () => {
    const first = openDaily(emptyDaily(), puzzle, "2026-12-06");
    const played = { ...first, game: move(first.game, ...puzzle.solution[1]), elapsed: 12 };
    const s = openDaily(withCurrent(emptyDaily(), played), puzzle, today);
    expect(s.game.moves).toHaveLength(1);
    expect(s.elapsed).toBe(0);
  });

  it("starts fresh when saved moves don't fit the puzzle", () => {
    const record = { ...emptyDaily(), current: { date: today, n: 1, moves: [[0, 0], [0, 1]], elapsed: 5, undos: 0, counted: false } };
    expect(openDaily(record, puzzle, today).game.moves).toEqual([puzzle.clues[1]]);
  });

  it("records a result once per day, and keeps the best of replays", () => {
    let record = recordDailyResult(emptyDaily(), result({ won: false, score: 20 }), false);
    expect(record).toMatchObject({ played: 1, solved: 0, cleanSolves: 0 });
    record = recordDailyResult(record, result({ undos: 2, time: 300 }), true);
    expect(record).toMatchObject({ played: 1, solved: 1, cleanSolves: 0, bestTimes: { numbers: 300 } });
    record = recordDailyResult(record, result({ time: 200 }), true);
    expect(record).toMatchObject({ played: 1, solved: 1, cleanSolves: 1, bestTimes: { numbers: 200 } });
    expect(record.results[today]).toMatchObject({ won: true, time: 200, undos: 0 });
    // A worse replay doesn't replace the day's result.
    record = recordDailyResult(record, result({ won: false, score: 3 }), true);
    expect(record.results[today]).toMatchObject({ won: true, time: 200 });
  });

  it("keeps two weeks of daily results", () => {
    let record = emptyDaily();
    for (let d = 1; d <= 20; d++) {
      record = recordDailyResult(record, result({ date: `2027-01-${String(d).padStart(2, "0")}`, n: d }), false);
    }
    expect(Object.keys(record.results)).toHaveLength(14);
    expect(record.results["2027-01-20"]).toBeTruthy();
    expect(record.played).toBe(20);
  });

  it("round-trips through storage and survives bad data", () => {
    const record = recordDailyResult(emptyDaily(), result(), false);
    expect(parseDaily(JSON.stringify(record))).toEqual(record);
    for (const bad of [null, "", "{}", "[]", JSON.stringify({ ...record, version: 99 }), JSON.stringify({ ...record, played: -1 })]) {
      expect(parseDaily(bad)).toEqual(emptyDaily());
    }
    // A bad game in progress or a bad result is dropped without losing the rest.
    const messy = { ...record, current: { date: "yesterday" }, results: { ...record.results, nope: {} } };
    expect(parseDaily(JSON.stringify(messy))).toEqual({ ...record, current: null });
    expect(DAILY_VERSION).toBe(1);
  });

  it("remembers that today's solution was shown", () => {
    const first = openDaily(emptyDaily(), puzzle, today);
    expect(first.revealed).toBe(false);
    const shown = { ...first, game: move(first.game, ...puzzle.solution[1]), revealed: true };
    const record = parseDaily(JSON.stringify(withCurrent(emptyDaily(), shown)));
    expect(openDaily(record, puzzle, today)).toMatchObject({ revealed: true });
    // Saves from before this field existed still load, as not revealed.
    const { revealed, ...old } = record.current;
    expect(openDaily({ ...record, current: old }, puzzle, today).revealed).toBe(false);
  });

  it("records a shown solution as played, not solved, even after getting stuck", () => {
    let record = recordDailyResult(emptyDaily(), result({ won: false, score: 20 }), false);
    record = recordDailyResult(record, result({ won: false, score: 20, revealed: true }), true);
    expect(record).toMatchObject({ played: 1, solved: 0 });
    expect(record.results[today]).toMatchObject({ won: false, revealed: true });
    expect(parseDaily(JSON.stringify(record))).toEqual(record);
  });
});

