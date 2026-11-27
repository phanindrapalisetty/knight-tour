// The rule of the day: its name, the reminder shown while playing, and how its unplayed squares
// are drawn ("stone" on the square, "gap" with no square, "dim" for a faded square).
export const RULES = {
  numbers: { name: "Numbers", reminder: "Land on each number on that move.", off: null },
  blocked: { name: "Blocked squares", reminder: "Stones can't be visited.", off: "stone" },
  "start-finish": { name: "Start and finish", reminder: "Finish on the flagged square.", off: null },
  closed: { name: "Closed tour", reminder: "End a knight's move from the start.", off: null },
  shape: { name: "Odd shape", reminder: "Visit every square of this board.", off: "gap" },
  marked: { name: "Marked squares only", reminder: "Visit only the marked squares.", off: "dim" },
};
