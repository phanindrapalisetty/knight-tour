import { describe, it, expect } from "vitest";
import list from "../src/daily/puzzles.json";
import { fromEntry } from "../src/daily/puzzles.js";
import { openDaily, emptyDaily, recordDailyResult } from "../src/daily/state.js";
import { move, getStatus } from "../src/game.js";
import { emptyStreak } from "../src/streak.js";
import { emptyStats } from "../src/stats.js";
import { newSession } from "../src/session.js";
import { defaultSettings } from "../src/settings.js";
import { renderPlay } from "../src/screens/play.js";
import { renderResult } from "../src/screens/result.js";
import { renderHome } from "../src/screens/home.js";
import { shareData } from "../src/screens/share.js";

const byRule = rule => fromEntry(list.find(e => e.rule === rule));
const playTo = (session, count) =>
  ({ ...session, game: session.puzzle.solution.slice(1, count).reduce((g, sq) => move(g, ...sq), session.game) });

function stateFor(puzzle, { moves = 1, daily = emptyDaily() } = {}) {
  const session = playTo(openDaily(daily, puzzle, puzzle.date), moves);
  return {
    streak: emptyStreak(), stats: emptyStats(), session: newSession(), settings: defaultSettings(),
    daily, dailySession: session, dailyRepeat: false,
  };
}

describe("daily screens", () => {
  it("plays with the rule, clues and unplayed squares on the board", () => {
    const blocked = renderPlay(stateFor(byRule("blocked"), { moves: 3 }), null, "daily");
    expect(blocked).toContain("Daily #");
    expect(blocked).toContain("Blocked squares");
    expect(blocked.match(/class="stone"/g)).toHaveLength(3);
    expect(blocked).toMatch(/class="clue /);
    expect(blocked).toMatch(/aria-label="[a-h]\d, move 2"/);
    expect(renderPlay(stateFor(byRule("shape")), null, "daily")).toContain("cell-gap");
    expect(renderPlay(stateFor(byRule("marked")), null, "daily")).toContain("cell-dim");
    expect(renderPlay(stateFor(byRule("start-finish")), null, "daily")).toContain("clue-end");
    expect(renderPlay(stateFor(byRule("closed")), null, "daily")).toContain("cell-start");
  });

  it("always shows the clock, and can't undo past the start", () => {
    const html = renderPlay({ ...stateFor(byRule("numbers")), settings: { ...defaultSettings(), timed: false } }, null, "daily");
    expect(html).toContain('id="clock"');
    expect(html).toMatch(/data-action="undo" disabled/);
  });

  it("never shows the solution before it's been revealed", () => {
    const unsolved = stateFor(byRule("numbers"), { moves: 5 });
    expect(renderResult(unsolved, "daily")).toContain("Show solution");
    expect(renderResult(unsolved, "daily", { showSolution: true })).not.toContain("only solution");
  });

  it("names the puzzle in a solved result and its share message, without the solution", () => {
    const puzzle = byRule("closed");
    const state = stateFor(puzzle, { moves: puzzle.solution.length });
    expect(getStatus(state.dailySession.game)).toBe("won");
    const result = renderResult(state, "daily");
    expect(result).toContain("Solved");
    expect(result).not.toContain("Show solution");
    const d = shareData(state, new Date(), "daily");
    expect(d.text).toContain(`Daily #${puzzle.n} · Closed tour`);
    expect(d.text).toContain("without an undo");
    expect(d.chip).toBe(`Daily #${puzzle.n}`);
    for (const sq of puzzle.solution.slice(1, 4)) expect(d.text).not.toContain(String(sq));
  });

  it("shows today's puzzle on Home, and a solve once it's recorded", () => {
    const puzzle = byRule("numbers");
    const fresh = renderHome(stateFor(puzzle));
    expect(fresh).toContain(`Daily #${puzzle.n}`);
    expect(fresh).toContain(`Difficulty ${puzzle.rating} of 5`);
    expect(fresh).toMatch(/data-action="playDaily">Play/);
    const daily = recordDailyResult(emptyDaily(), {
      date: puzzle.date, n: puzzle.n, rule: puzzle.rule, score: 36, total: 36, won: true, time: 75, undos: 0,
    }, false);
    const solved = renderHome({ ...stateFor(puzzle, { moves: puzzle.solution.length }), daily });
    expect(solved).toContain("Solved in 1:15, no undos.");
    expect(solved).toContain("1 solved");
    expect(renderHome({ ...stateFor(puzzle), dailySession: null })).toContain("Loading today's puzzle");
  });

  it("offers the solution while playing, after a confirmation", () => {
    const state = stateFor(byRule("numbers"), { moves: 3 });
    const play = renderPlay(state, null, "daily");
    expect(play).toMatch(/data-action="askReveal"[^>]*>/);
    expect(play).not.toContain('data-action="revealSolution"');
    const asking = renderPlay(state, null, "daily", { confirmReveal: true });
    expect(asking).toContain("ends today's puzzle");
    expect(asking).toContain('data-action="revealSolution"');
    expect(asking).toContain('data-action="cancelReveal"');
    // The Knight's Tour has no solution to show.
    expect(renderPlay(state, null, "tour")).not.toContain("askReveal");
  });

  it("asks before showing a stuck puzzle's solution", () => {
    const unsolved = stateFor(byRule("numbers"), { moves: 5 });
    expect(renderResult(unsolved, "daily")).toContain('data-action="askReveal"');
    expect(renderResult(unsolved, "daily", { confirmReveal: true })).toContain('data-action="revealSolution"');
  });

  it("once shown, the result shows the solution and can switch back to the player's board", () => {
    const puzzle = byRule("numbers");
    const base = stateFor(puzzle, { moves: 5 });
    const state = { ...base, dailySession: { ...base.dailySession, revealed: true } };
    const shown = renderResult(state, "daily", { showSolution: true });
    expect(shown).toContain("only solution");
    expect(shown.match(/class="num"/g)).toHaveLength(puzzle.solution.length);
    expect(shown).toContain('data-action="toggleSolution"');
    expect(shown).not.toContain("askReveal");
    const mine = renderResult(state, "daily", { showSolution: false });
    expect(mine).toContain("before showing the solution");
    expect(shareData(state, new Date(), "daily").text).toContain("Showed the solution after 5 of 36 squares");
    expect(renderHome(state)).toContain("You looked at the solution");
  });
});

