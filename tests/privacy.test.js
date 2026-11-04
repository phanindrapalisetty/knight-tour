import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import app from "../app.config.js";

describe("privacy policy", () => {
  it("has a public contact email in app.config.js", () => {
    expect(app.contactEmail).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  });

  it("names the developer and links back to the game", () => {
    const html = readFileSync("src/privacy/index.html", "utf8");
    expect(app.developer).toBeTruthy();
    expect(html).toContain("%APP_DEVELOPER%");
    expect(html).toContain("mailto:%APP_CONTACT_EMAIL%");
    expect(html).toMatch(/Last updated \d{1,2} \w+ \d{4}/);
  });
});
