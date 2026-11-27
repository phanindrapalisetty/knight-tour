// Counts the solutions of a daily puzzle: a knight's path visiting every played square once,
// landing on each clue on its move, and on a closed tour ending a knight's move from the start.
// Used by the puzzle script (scripts/daily-puzzles.mjs) and the tests; the app doesn't load it.
//
// puzzle: { size, off: [[x, y]], clues: { n: [x, y] }, closed }; clue 1 (the start) is required.
// Returns { count, solutions, nodes, guesses, complete }:
//   count     solutions found, stopping at `limit`
//   solutions each a list of [x, y], in move order
//   nodes     squares tried, the search's total effort
//   guesses   times the search had two or more ways forward; 0 means pure deduction solves it
//   complete  false when the search ran out of `budget` before it could be sure of `count`
//
// The search works on typed arrays it changes in place: it's the hot loop of the puzzle script.
// They're created per call and never leave this function.

const KNIGHT_MOVES = [[2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2], [1, -2], [2, -1]];

function neighbourLists(size, playable) {
  return Array.from({ length: size * size }, (_, i) => {
    if (!playable[i]) return [];
    const [x, y] = [i % size, Math.floor(i / size)];
    return KNIGHT_MOVES
      .map(([dx, dy]) => [x + dx, y + dy])
      .filter(([nx, ny]) => nx >= 0 && nx < size && ny >= 0 && ny < size && playable[ny * size + nx])
      .map(([nx, ny]) => ny * size + nx);
  });
}

// Fewest knight moves from `from` to every played square, ignoring which are visited.
function distancesFrom(from, nbrs) {
  const dist = new Int16Array(nbrs.length).fill(-1);
  dist[from] = 0;
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    for (const j of nbrs[queue[head]]) {
      if (dist[j] === -1) {
        dist[j] = dist[queue[head]] + 1;
        queue.push(j);
      }
    }
  }
  return dist;
}

const noSolution = () => ({ count: 0, solutions: [], nodes: 0, guesses: 0, complete: true });

// Reads the puzzle into index form, or returns null when its clues can't all hold.
function prepare({ size, off, clues, closed }) {
  const cells = size * size;
  const playable = new Uint8Array(cells).fill(1);
  for (const [x, y] of off) playable[y * size + x] = 0;
  const total = cells - off.length;
  const clueSq = new Int16Array(total + 2).fill(-1);
  const clueNum = new Int16Array(cells);
  for (const [key, [x, y]] of Object.entries(clues)) {
    const n = Number(key);
    const sq = y * size + x;
    if (!Number.isInteger(n) || n < 1 || n > total || !playable[sq] || clueNum[sq]) return null;
    clueSq[n] = sq;
    clueNum[sq] = n;
  }
  if (clueSq[1] === -1) throw new Error("A puzzle needs clue 1, the starting square");
  const nbrs = neighbourLists(size, playable);
  const adj = new Uint8Array(cells * cells);
  nbrs.forEach((list, i) => list.forEach(j => { adj[i * cells + j] = 1; }));
  const start = clueSq[1];
  if (closed) clueSq[total + 1] = start;   // a closed tour "returns" to the start as move N + 1
  // nextClue[n]: the first clued move at or after n (0 if none), for distance checks.
  const nextClue = new Int16Array(total + 3);
  for (let n = total + 1; n >= 1; n--) nextClue[n] = clueSq[n] !== -1 ? n : nextClue[n + 1];
  const dist = new Map();
  for (let n = 1; n <= total + 1; n++) {
    if (clueSq[n] !== -1 && !dist.has(clueSq[n])) dist.set(clueSq[n], distancesFrom(clueSq[n], nbrs));
  }
  return { size, cells, total, closed, playable, clueSq, clueNum, nbrs, adj, start, nextClue, dist, end: clueSq[total] };
}

export function solve(puzzle, { limit = 2, budget = 5_000_000, random = null } = {}) {
  const p = prepare(puzzle);
  if (!p) return noSolution();
  const { size, cells, total, closed, playable, clueSq, clueNum, nbrs, adj, start, nextClue, dist, end } = p;

  const visited = new Uint8Array(cells);
  const deg = Int8Array.from(nbrs, list => list.length);   // unvisited neighbours of each square
  const path = new Int16Array(total);
  const endMark = new Int32Array(cells);   // marks squares already counted as "must be the end"
  let markRound = 0;
  const solutions = [];
  let count = 0;
  let nodes = 0;
  let guesses = 0;
  let aborted = false;

  const enter = sq => { visited[sq] = 1; for (const j of nbrs[sq]) deg[j]--; };
  const leave = sq => { visited[sq] = 0; for (const j of nbrs[sq]) deg[j]++; };

  // A square that isn't the last needs a way in and a way out. After moving to `cur` (move k),
  // check the unvisited squares next to it and next to where the knight just was.
  function stillPossible(cur, prev, k) {
    const remaining = total - k;
    if (remaining === 0) return true;
    markRound++;
    let ends = 0;
    for (const around of prev === -1 ? [cur] : [prev, cur]) {
      for (const u of nbrs[around]) {
        if (visited[u] || endMark[u] === markRound) continue;
        const nearCur = adj[u * cells + cur];
        const ways = deg[u] + nearCur;
        if (ways === 0) return false;
        if (ways > 1 && deg[u] > 0) continue;
        // Only one way in: u has to be the last square.
        if (deg[u] === 0 && remaining > 1) return false;
        if (end !== -1 && u !== end) return false;
        if (clueNum[u] && clueNum[u] !== total) return false;
        if (closed && !adj[u * cells + start]) return false;
        endMark[u] = markRound;
        if (++ends > 1) return false;
      }
    }
    return true;
  }

  // Squares move `next` may use: the clue's square if it has one, otherwise an unclued free
  // neighbour from which the next clue (or, on a closed tour, the start) is still in reach.
  function candidates(cur, next) {
    const clued = clueSq[next];
    let list;
    if (clued !== -1) list = !visited[clued] && adj[cur * cells + clued] ? [clued] : [];
    else list = nbrs[cur].filter(j => !visited[j] && !clueNum[j]);
    const target = nextClue[next + 1];
    if (target) {
      const d = dist.get(clueSq[target]);
      list = list.filter(j => d[j] !== -1 && d[j] <= target - next);
    }
    if (random && list.length > 1) list = list.map(j => [j, random()]).sort((a, b) => a[1] - b[1]).map(([j]) => j);
    // Warnsdorff's order: squares with the fewest ways onward first, so tours are found fast.
    return list.length > 1 ? list.sort((a, b) => deg[a] - deg[b]) : list;
  }

  function search(k) {
    if (++nodes > budget) { aborted = true; return; }
    const cur = path[k - 1];
    if (k === total) {
      if (closed && total > 1 && !adj[cur * cells + start]) return;
      count++;
      if (solutions.length < Math.min(limit, 50)) solutions.push(Array.from(path));
      return;
    }
    const options = candidates(cur, k + 1);
    if (options.length > 1) guesses++;
    for (const sq of options) {
      enter(sq);
      path[k] = sq;
      if (stillPossible(sq, cur, k + 1)) search(k + 1);
      leave(sq);
      if (count >= limit || aborted) return;
    }
  }

  // Quick no's before searching: a played square with no neighbours can't be reached; squares
  // with one neighbour (other than the start) must each be the last, so there can't be two;
  // and knight moves alternate colours, so a closed tour needs an even number of squares.
  const played = [...playable.keys()].filter(i => playable[i]);
  const isolated = total > 1 && played.some(i => nbrs[i].length === 0);
  const deadEnds = played.filter(i => i !== start && nbrs[i].length === 1).length;
  if (isolated || deadEnds > 1 || (closed && total % 2 === 1)) return noSolution();

  enter(start);
  path[0] = start;
  if (stillPossible(start, -1, 1)) search(1);

  return {
    count,
    solutions: solutions.map(s => Array.from(s, i => [i % size, Math.floor(i / size)])),
    nodes,
    guesses,
    complete: !aborted,
  };
}
