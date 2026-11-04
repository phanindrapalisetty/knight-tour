// Creates a test-run file for one release from a versioned checklist, keeping only the checks
// that apply to that version (Since ≤ version < Removed in). See docs/testing/.
//
//   npm run checklist -- android v0.6.1     → docs/testing/runs/v0.6.1-android.md
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const parseVersion = v => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v?.trim() ?? "");
  if (!m) throw new Error(`Not a version: "${v}" (expected vX.Y.Z)`);
  return m.slice(1).map(Number);
};

export function compareVersions(a, b) {
  const [x, y] = [parseVersion(a), parseVersion(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

export function appliesTo(check, version) {
  if (compareVersions(check.since, version) > 0) return false;
  return !check.removedIn || compareVersions(version, check.removedIn) < 0;
}

// Reads every "| ID | Check | Expected | Since | Removed in |" row, with the "## " section above it.
export function parseChecklist(markdown) {
  const checks = [];
  let section = "";
  for (const line of markdown.split("\n")) {
    if (line.startsWith("## ")) section = line.slice(3).trim();
    const cells = line.split("|").slice(1, -1).map(c => c.trim());
    if (cells.length !== 5 || !/^[A-Z]+-\d+$/.test(cells[0])) continue;
    const [id, check, expected, since, removedIn] = cells;
    parseVersion(since);
    if (removedIn) parseVersion(removedIn);
    checks.push({ section, id, check, expected, since, removedIn });
  }
  const ids = checks.map(c => c.id);
  const duplicate = ids.find((id, i) => ids.indexOf(id) !== i);
  if (duplicate) throw new Error(`Duplicate check ID: ${duplicate}`);
  return checks;
}

export function renderRun(checks, { platform, version, date }) {
  const lines = [
    `# ${platform} test run: ${version}`,
    "",
    `- **Date:** ${date}`,
    "- **Tester:**",
    "- **Device and Android version:**",
    "- **Build:** (e.g. debug APK from CI run #…, or Android Studio)",
    "",
    "Tick each check that passes. For a failure, leave it unticked and write what happened under it.",
  ];
  let section = null;
  for (const c of checks) {
    if (c.section !== section) lines.push("", `## ${(section = c.section)}`, "");
    lines.push(`- [ ] **${c.id}** ${c.check}. *Expected:* ${c.expected}`);
  }
  lines.push("", "## Notes", "", "", `${checks.length} checks.`, "");
  return lines.join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [platform, version] = process.argv.slice(2);
  if (!platform || !version) {
    console.error("Usage: npm run checklist -- <platform> <vX.Y.Z>   (e.g. android v0.6.1)");
    process.exit(1);
  }
  try {
    const source = `docs/testing/${platform}-checklist.md`;
    const target = `docs/testing/runs/${version}-${platform}.md`;
    if (!existsSync(source)) throw new Error(`No checklist at ${source}`);
    if (existsSync(target)) throw new Error(`${target} already exists; not overwriting recorded results`);
    const checks = parseChecklist(readFileSync(source, "utf8")).filter(c => appliesTo(c, version));
    mkdirSync("docs/testing/runs", { recursive: true });
    const date = new Date().toISOString().slice(0, 10);
    writeFileSync(target, renderRun(checks, { platform: platform[0].toUpperCase() + platform.slice(1), version, date }));
    console.log(`Wrote ${target} with ${checks.length} checks for ${version}.`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
