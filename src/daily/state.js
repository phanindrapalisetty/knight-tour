// The daily puzzle's saved data: today's game in progress, and the results of past days.
// Stored under the "daily" key; the puzzle itself always comes from the list, never the save.
import { startPuzzle, fromMoves } from "../game.js";
import { rulesOf } from "./puzzles.js";
import { RULES } from "./rules.js";
import { DATE_RE, daysBetween } from "../dates.js";

export const DAILY_VERSION = 1;
const KEEP_DAYS = 14;   // results kept for the week view

export function emptyDaily() {
  return { version: DAILY_VERSION, current: null, results: {}, played: 0, solved: 0, cleanSolves: 0, bestTimes: {} };
}

const isCount = n => Number.isInteger(n) && n >= 0;
const isSquare = sq => Array.isArray(sq) && sq.length === 2 && sq.every(Number.isInteger);

// Optional flags were added after v0.8.0's first saves; missing means false.
const isFlag = v => v === undefined || typeof v === "boolean";

function validCurrent(c) {
  return DATE_RE.test(c?.date) && Number.isInteger(c.n) && c.n >= 1
    && Array.isArray(c.moves) && c.moves.every(isSquare)
    && isCount(c.elapsed) && isCount(c.undos) && typeof c.counted === "boolean" && isFlag(c.revealed);
}

function validResult(r) {
  return Number.isInteger(r?.n) && r.n >= 1 && r.rule in RULES && isCount(r.score) && isCount(r.total)
    && typeof r.won === "boolean" && (r.time === null || isCount(r.time)) && isCount(r.undos) && isFlag(r.revealed);
}

// Accepts whatever was in storage and returns valid daily data. A bad game in progress or a bad
// day's result is dropped on its own; anything else wrong starts over.
export function parseDaily(raw) {
  try {
    const data = JSON.parse(raw);
    const counts = [data?.played, data?.solved, data?.cleanSolves];
    if (data?.version !== DAILY_VERSION || !counts.every(isCount)) return emptyDaily();
    if (typeof data.results !== "object" || typeof data.bestTimes !== "object") return emptyDaily();
    const results = Object.entries(data.results ?? {}).filter(([date, r]) => DATE_RE.test(date) && validResult(r));
    const bestTimes = Object.entries(data.bestTimes ?? {}).filter(([rule, t]) => rule in RULES && isCount(t));
    return {
      ...emptyDaily(),
      played: data.played,
      solved: data.solved,
      cleanSolves: data.cleanSolves,
      current: validCurrent(data.current) ? data.current : null,
      results: Object.fromEntries(results),
      bestTimes: Object.fromEntries(bestTimes),
    };
  } catch {
    return emptyDaily();
  }
}

// Today's game, ready to play: resumed from the save when it's today's, fresh otherwise
// (a save from an earlier day is closed out, not resumed). `revealed` means the player looked
// at the solution, which ends the puzzle for that day.
export function openDaily(record, puzzle, today) {
  const rules = rulesOf(puzzle);
  const fresh = {
    date: today, puzzle, game: startPuzzle(puzzle.size, rules), elapsed: 0, undos: 0, hintsUsed: 0, counted: false, revealed: false,
  };
  const saved = record.current;
  if (!saved || saved.date !== today || saved.n !== puzzle.n || saved.moves.length === 0) return fresh;
  const game = fromMoves(saved.moves, puzzle.size, rules);
  if (!game) return fresh;
  return { ...fresh, game, elapsed: saved.elapsed, undos: saved.undos, counted: saved.counted, revealed: saved.revealed === true };
}

// Puts the game in progress into the saved data.
export function withCurrent(record, session) {
  const { date, puzzle, game, elapsed, undos, counted, revealed } = session;
  return { ...record, current: { date, n: puzzle.n, moves: game.moves, elapsed, undos, counted, revealed } };
}

const better = (next, prior) => !prior
  || (next.won && !prior.won)
  || (!next.won && !prior.won && next.score > prior.score)
  || (next.won && prior.won && (next.time ?? Infinity) < (prior.time ?? Infinity));

// Adds a finished daily game: solved, stuck, or ended by showing the solution (`revealed`).
// A day is played once; replaying it after undo or restart can still turn it into a solve or a
// better time, until the solution is shown.
export function recordDailyResult(record, result, alreadyCounted) {
  const { date, rule, won, time, undos } = result;
  const prior = record.results[date];
  const firstSolve = won && !prior?.won;
  const firstClean = won && undos === 0 && !(prior?.won && prior.undos === 0);
  const kept = Object.entries(record.results).filter(([d]) => daysBetween(d, date) < KEEP_DAYS);
  const best = record.bestTimes[rule];
  return {
    ...record,
    played: record.played + (alreadyCounted ? 0 : 1),
    solved: record.solved + (firstSolve ? 1 : 0),
    cleanSolves: record.cleanSolves + (firstClean ? 1 : 0),
    results: {
      ...Object.fromEntries(kept),
      [date]: better(result, prior) || (result.revealed && !prior?.won) ? result : prior,
    },
    bestTimes: won && time !== null && (best === undefined || time < best)
      ? { ...record.bestTimes, [rule]: time }
      : record.bestTimes,
  };
}
