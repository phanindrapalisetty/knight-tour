// Board shapes for the "Odd shape" rule: the squares cut away from a full board, by board size.
// Each must still have a knight's path through every remaining square; the generator checks.

const square = (x0, y0, w, h) =>
  Array.from({ length: w * h }, (_, i) => [x0 + (i % w), y0 + Math.floor(i / w)]);

const corners = (size, n) => [
  ...square(0, 0, n, n), ...square(size - n, 0, n, n),
  ...square(0, size - n, n, n), ...square(size - n, size - n, n, n),
];

// Each corner loses a small triangle: the corner square and its two neighbours.
const diamond = size => [[0, 0], [1, 0], [0, 1]].flatMap(([x, y]) => [
  [x, y], [size - 1 - x, y], [x, size - 1 - y], [size - 1 - x, size - 1 - y],
]);

const centre = (size, n) => square((size - n) / 2, (size - n) / 2, n, n);

export const SHAPES = {
  6: { "cut corners": corners(6, 1) },
  7: { "cut corners": corners(7, 1), "hollow centre": centre(7, 1), diamond: diamond(7) },
  8: { "cut corners": corners(8, 1), ring: centre(8, 2), cross: corners(8, 2), frame: centre(8, 4), diamond: diamond(8) },
};
