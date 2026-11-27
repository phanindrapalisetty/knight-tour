import { readFileSync, existsSync } from "node:fs";

// "v0.3.0" for a tag, "release/v0.3.0" for a branch. Anything else isn't a release.
const ref = process.env.GITHUB_REF_NAME ?? "";
const match = ref.match(/^(?:release\/)?v(\d+\.\d+\.\d+)$/);
if (!match) {
  console.log(`${ref || "(no ref)"} is not a release; skipping.`);
  process.exit(0);
}

const version = match[1];
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const errors = [];
if (pkg.version !== version) errors.push(`package.json has ${pkg.version}, expected ${version}`);
const notes = `release-notes/v${version}.md`;
if (!existsSync(notes)) errors.push(`${notes} is missing`);
else if (!readFileSync(notes, "utf8").trim()) errors.push(`${notes} is empty`);

// The daily puzzle list must last well past this release, so a new list ships in time.
const MIN_DAYS_LEFT = 60;
const puzzles = JSON.parse(readFileSync("src/daily/puzzles.json", "utf8"));
const daysLeft = Math.round((Date.parse(puzzles.at(-1).date) - Date.now()) / 86_400_000);
if (daysLeft < MIN_DAYS_LEFT) {
  errors.push(`the daily puzzles run out on ${puzzles.at(-1).date}, in ${daysLeft} days; add more with npm run daily:puzzles -- --days ${puzzles.length + 365}`);
}

for (const e of errors) console.error(`::error::${e}`);   // shows as a red annotation in GitHub
process.exit(errors.length ? 1 : 0);
