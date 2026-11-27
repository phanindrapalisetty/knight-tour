import { describe, it, expect } from "vitest";
import {
  createGame, startPuzzle, move, undo, fromMoves, getLegalMoves, getTotal, getStatus, isLegalMove,
  clueAt, fromNotation, toNotation, OFF,
} from "../src/game.js";

// A known open tour of the 5×5 board: TOUR_5[n - 1] is the square of move n.
const GRID_5 = [
  [1, 14, 9, 20, 3],
  [24, 19, 2, 15, 10],
  [13, 8, 25, 4, 21],
  [18, 23, 6, 11, 16],
  [7, 12, 17, 22, 5],
];
const TOUR_5 = GRID_5.flatMap((row, y) => row.map((n, x) => ({ n, sq: [x, y] })))
  .sort((a, b) => a.n - b.n).map(c => c.sq);

const play = (game, squares) => squares.reduce((g, sq) => move(g, ...sq), game);

describe("puzzle rules", () => {
  it("keeps the Knight's Tour unchanged when there are no rules", () => {
    const game = createGame(5);
    expect(game.rules).toEqual({ off: [], clues: {}, closed: false });
    expect(getTotal(game)).toBe(25);
  });

  it("never lets the knight onto squares that aren't played", () => {
    const rules = { off: [[2, 1]], clues: { 1: [0, 0] }, closed: false };
    const game = startPuzzle(5, rules);
    expect(game.board[1][2]).toBe(OFF);
    expect(getTotal(game)).toBe(24);
    expect(isLegalMove(game, 2, 1)).toBe(false);
    expect(getLegalMoves(game)).toEqual([[1, 2]]);
  });

  it("starts a puzzle with the knight on clue 1", () => {
    const game = startPuzzle(5, { off: [], clues: { 1: [0, 0] }, closed: false });
    expect(game.knight).toEqual([0, 0]);
    expect(getStatus(game)).toBe("playing");
  });

  it("allows only the clue's square on a clued move", () => {
    const rules = { off: [], clues: { 1: TOUR_5[0], 3: TOUR_5[2] }, closed: false };
    const game = play(startPuzzle(5, rules), [TOUR_5[1]]);
    expect(getLegalMoves(game)).toEqual([TOUR_5[2]]);
  });

  it("keeps clued squares closed until their move", () => {
    // Move 2 may go to b6-like squares, but not to the square clued for move 3.
    const start = [2, 2];
    const rules = { off: [], clues: { 1: start, 3: [0, 1] }, closed: false };
    const game = startPuzzle(5, rules);
    expect(isLegalMove(game, 0, 1)).toBe(false);
    expect(getLegalMoves(game)).toHaveLength(7);
    expect(clueAt(game, 0, 1)).toBe(3);
    expect(clueAt(game, 1, 1)).toBeNull();
  });

  it("on a closed tour, the last move must land a knight's move from the start", () => {
    const open = { off: [], clues: { 1: TOUR_5[0] }, closed: false };
    const closed = { ...open, closed: true };
    // The 5×5 tour ends on c3, which isn't a knight's move from a5.
    expect(getStatus(play(startPuzzle(5, open), TOUR_5.slice(1)))).toBe("won");
    const almost = play(startPuzzle(5, closed), TOUR_5.slice(1, -1));
    expect(isLegalMove(almost, ...TOUR_5.at(-1))).toBe(false);
    expect(getStatus(almost)).toBe("stuck");
  });

  it("wins once every played square is visited", () => {
    const last = TOUR_5.at(-1);
    const rules = { off: [last], clues: { 1: TOUR_5[0] }, closed: false };
    const game = play(startPuzzle(5, rules), TOUR_5.slice(1, -1));
    expect(getStatus(game)).toBe("won");
  });

  it("undo stops at the fixed start", () => {
    const rules = { off: [], clues: { 1: TOUR_5[0] }, closed: false };
    const first = startPuzzle(5, rules);
    expect(undo(play(first, [TOUR_5[1]]))).toEqual(first);
    expect(undo(first)).toEqual(first);
  });

  it("rebuilds a puzzle game from saved moves, and rejects moves that break its rules", () => {
    const rules = { off: [[4, 4]], clues: { 1: TOUR_5[0], 3: TOUR_5[2] }, closed: false };
    const game = play(startPuzzle(5, rules), TOUR_5.slice(1, 4));
    expect(fromMoves(game.moves, 5, rules)).toEqual(game);
    expect(fromMoves([[1, 2]], 5, rules)).toBeNull();               // not the start clue
    expect(fromMoves([...TOUR_5.slice(0, 2), [0, 2]], 5, rules)).toBeNull();   // a knight move, but move 3's clue is elsewhere
    expect(fromMoves([...TOUR_5.slice(0, 4), [4, 4]], 5, rules)).toBeNull();   // onto an unplayed square
  });

  it("does not mutate the previous game", () => {
    const rules = { off: [], clues: { 1: TOUR_5[0] }, closed: false };
    const first = startPuzzle(5, rules);
    move(first, ...TOUR_5[1]);
    expect(first.moves).toHaveLength(1);
  });

  it("converts chess notation back to coordinates", () => {
    for (const size of [5, 8]) {
      for (const [x, y] of [[0, 0], [size - 1, size - 1], [2, 3]]) {
        expect(fromNotation(toNotation(x, y, size), size)).toEqual([x, y]);
      }
    }
    expect(fromNotation("a8", 8)).toEqual([0, 0]);
    for (const bad of ["", "z1", "a9", "a0", "f1", 3]) expect(fromNotation(bad, 5)).toBeNull();
  });
});
