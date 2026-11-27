// Checks the shipped puzzle list, src/daily/puzzles.json, built by scripts/daily-puzzles.mjs.
import { describe, it, expect } from "vitest";
import list from "../src/daily/puzzles.json";
import { solve } from "../src/daily/solver.js";
import { generatePuzzle, rate } from "../src/daily/generate.js";
import { specFor, WEEK, LAUNCH_DATE } from "../src/daily/schedule.js";
import { toEntry, fromEntry, rulesOf } from "../src/daily/puzzles.js";
import { RULES } from "../src/daily/rules.js";
import { addDays, weekdayOf } from "../src/dates.js";

describe("daily puzzle list", () => {
  it("has one puzzle per day from the launch date, numbered from 1", () => {
    expect(list.length).toBeGreaterThanOrEqual(365);
    list.forEach((entry, i) => {
      expect(entry.n).toBe(i + 1);
      expect(entry.date).toBe(addDays(LAUNCH_DATE, i));
    });
  });

  it("follows the weekday table", () => {
    for (const entry of list) {
      const week = WEEK[weekdayOf(entry.date)];
      expect(week.rules, entry.date).toContain(entry.rule);
      expect(week.sizes, entry.date).toContain(entry.size);
      expect(entry.rating, entry.date).toBeGreaterThanOrEqual(week.rating[0]);
      expect(entry.rating, entry.date).toBeLessThanOrEqual(week.rating[1]);
      expect(RULES[entry.rule], entry.date).toBeTruthy();
    }
  });

  it("gives every puzzle exactly one solution, the stored one, with the stored rating", () => {
    for (const entry of list) {
      const p = fromEntry(entry);
      const result = solve({ size: p.size, ...rulesOf(p) }, { limit: 2 });
      expect(result.complete, entry.date).toBe(true);
      expect(result.count, entry.date).toBe(1);
      expect(result.solutions[0], entry.date).toEqual(p.solution);
      expect(rate(result.guesses), entry.date).toBe(entry.rating);
      expect(p.clues[1], entry.date).toEqual(p.solution[0]);
      if (entry.rule === "start-finish") expect(p.clues[p.solution.length], entry.date).toEqual(p.solution.at(-1));
      if (entry.rule === "closed") expect(p.solution.length % 2, entry.date).toBe(0);
    }
  });

  // Published puzzles must never change. If this fails, the generator (or something it uses)
  // changed in a way that would alter dates already in the list: put it back, or give the new
  // behaviour to new dates only.
  it("still matches the generator for its first week", () => {
    for (const entry of list.slice(0, 7)) {
      expect(toEntry(entry.n, entry.date, generatePuzzle(specFor(entry.date), entry.date))).toEqual(entry);
    }
  });
});
