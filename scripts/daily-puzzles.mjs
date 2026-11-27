// Builds the daily puzzle list, src/daily/puzzles.json: one checked, rated puzzle per date from
// LAUNCH_DATE (src/daily/schedule.js), following the weekday table there. Commit the result.
//
//   npm run daily:puzzles                 # add puzzles until the list covers 365 days
//   npm run daily:puzzles -- --days 730   # … or this many days from the launch date
//   npm run daily:puzzles -- --rebuild    # start over; refused after the launch date
//
// Existing dates are never changed (players compare and share them): the script only appends.
// The same seed per date means a rebuild before launch gives the same list every time.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { generatePuzzle } from "../src/daily/generate.js";
import { specFor, LAUNCH_DATE } from "../src/daily/schedule.js";
import { toEntry } from "../src/daily/puzzles.js";
import { addDays, daysBetween, toDateKey } from "../src/dates.js";

const FILE = "src/daily/puzzles.json";

function option(name, fallback) {
  const i = process.argv.indexOf(name);
  return i === -1 ? fallback : process.argv[i + 1];
}

const days = Number(option("--days", 365));
const rebuild = process.argv.includes("--rebuild");
if (!Number.isInteger(days) || days < 1) {
  console.error("--days needs a whole number of days, e.g. --days 365");
  process.exit(1);
}
if (rebuild && daysBetween(LAUNCH_DATE, toDateKey()) > 0) {
  console.error(`Daily #1 (${LAUNCH_DATE}) has been out since before today, so players may have seen these puzzles. Not rebuilding.`);
  process.exit(1);
}

const existing = !rebuild && existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : [];
if (existing.length && existing[0].date !== LAUNCH_DATE) {
  console.error(`${FILE} starts on ${existing[0].date}, but LAUNCH_DATE is ${LAUNCH_DATE}. Rebuild before launch, or put LAUNCH_DATE back.`);
  process.exit(1);
}

const list = [...existing];
const started = Date.now();
for (let n = existing.length + 1; n <= days; n++) {
  const date = addDays(LAUNCH_DATE, n - 1);
  const spec = specFor(date);
  const puzzle = generatePuzzle(spec, date);
  if (!puzzle) {
    console.error(`No ${spec.rule} ${spec.size}×${spec.size} puzzle rated ${spec.rating.join("–")} found for ${date}. Widen its row in WEEK.`);
    process.exit(1);
  }
  list.push(toEntry(n, date, puzzle));
  if (n % 50 === 0 || n === days) console.log(`${n}/${days}  ${date}  ${((Date.now() - started) / 1000).toFixed(0)}s`);
}

// One puzzle per line, so a diff shows exactly which dates were added.
writeFileSync(FILE, `[\n${list.map(e => JSON.stringify(e)).join(",\n")}\n]\n`);
console.log(`${FILE}: ${list.length} puzzles, ${list[0].date} to ${list.at(-1).date} (${list.length - existing.length} new)`);
