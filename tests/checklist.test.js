import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { compareVersions, appliesTo, parseChecklist, renderRun } from "../scripts/checklist.mjs";

const TABLE = `
## Area one

| ID | Check | Expected | Since | Removed in |
|---|---|---|---|---|
| A-01 | Old check | Old result | v0.6.0 | v0.7.0 |
| A-02 | Current check | Works | v0.6.0 | |

## Area two

| ID | Check | Expected | Since | Removed in |
|---|---|---|---|---|
| B-01 | New check | New result | v0.7.0 | |
`;

describe("checklist", () => {
  it("compares versions numerically, not as text", () => {
    expect(compareVersions("v0.10.0", "v0.9.0")).toBeGreaterThan(0);
    expect(compareVersions("v0.6.1", "0.6.1")).toBe(0);
    expect(compareVersions("v1.0.0", "v0.99.99")).toBeGreaterThan(0);
  });

  it("applies a check from Since up to, but not including, Removed in", () => {
    const c = { since: "v0.6.0", removedIn: "v0.7.0" };
    expect(appliesTo(c, "v0.5.9")).toBe(false);
    expect(appliesTo(c, "v0.6.0")).toBe(true);
    expect(appliesTo(c, "v0.6.9")).toBe(true);
    expect(appliesTo(c, "v0.7.0")).toBe(false);
    expect(appliesTo({ since: "v0.6.0", removedIn: "" }, "v9.0.0")).toBe(true);
  });

  it("reads rows with their section", () => {
    const checks = parseChecklist(TABLE);
    expect(checks.map(c => c.id)).toEqual(["A-01", "A-02", "B-01"]);
    expect(checks[2]).toMatchObject({ section: "Area two", since: "v0.7.0", removedIn: "" });
  });

  it("picks the right checks for each version", () => {
    const checks = parseChecklist(TABLE);
    const ids = v => checks.filter(c => appliesTo(c, v)).map(c => c.id);
    expect(ids("v0.6.1")).toEqual(["A-01", "A-02"]);
    expect(ids("v0.7.0")).toEqual(["A-02", "B-01"]);
  });

  it("rejects duplicate IDs and bad versions", () => {
    expect(() => parseChecklist(TABLE + "| A-02 | Again | x | v0.6.0 | |\n")).toThrow("Duplicate check ID: A-02");
    expect(() => parseChecklist("| A-09 | x | y | soon | |\n")).toThrow("Not a version");
  });

  it("renders a run file grouped by section", () => {
    const checks = parseChecklist(TABLE).filter(c => appliesTo(c, "v0.7.0"));
    const out = renderRun(checks, { platform: "Android", version: "v0.7.0", date: "2026-11-04" });
    expect(out).toContain("# Android test run: v0.7.0");
    expect(out).toContain("## Area one\n\n- [ ] **A-02** Current check. *Expected:* Works");
    expect(out).toContain("## Area two");
    expect(out).not.toContain("A-01");
    expect(out).toContain("2 checks.");
  });

  it("keeps the real Android checklist valid", () => {
    const checks = parseChecklist(readFileSync("docs/testing/android-checklist.md", "utf8"));
    expect(checks.length).toBeGreaterThan(20);
    expect(checks.every(c => /^v\d+\.\d+\.\d+$/.test(c.since))).toBe(true);
  });
});
