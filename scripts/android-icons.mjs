// Renders the Android launcher icons and splash images from public/icons/icon.svg.
// Run after changing the logo or the app's background colors. Playwright isn't a project
// dependency (it's large and only needed here), so install it temporarily first:
//
//   npm install --no-save playwright && npx playwright install chromium
//   npm run android:icons
//
// Set CHROMIUM=/path/to/chrome to use a Chrome you already have instead of Playwright's.
import { chromium } from "playwright";
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import app from "../app.config.js";

const RES = "android/app/src/main/res";
const svg = readFileSync("public/icons/icon.svg", "utf8");

// The icon's parts: background colour, checker squares, tour line and end dot.
const tileColor = svg.match(/<rect width="512" height="512" fill="([^"]+)"/)[1];
const defs = svg.match(/<defs>(.*)<\/defs>/)[1].replace(/<clipPath.*?<\/clipPath>/, "");
const artwork = svg.match(/<g clip-path="url\(#cA\)"><rect[^>]*\/>(.*)<\/g><\/svg>/)[1];

// Adaptive icon foreground: transparent, the tour scaled down so its corners (the tour spans
// 96–416, so its diagonal is ~450 units) stay inside a circle mask on a 108dp canvas.
const foreground = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-94 -94 700 700"><defs>${defs}</defs>${artwork}</svg>`;
// Legacy icons for Android 7 and older launchers: the rounded tile, and a circle.
const legacy = svg;
const round = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>${defs}<clipPath id="c"><circle cx="256" cy="256" r="256"/></clipPath></defs><g clip-path="url(#c)"><rect width="512" height="512" fill="${tileColor}"/><g transform="translate(256 256) scale(0.86) translate(-256 -256)">${artwork}</g></g></svg>`;

const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

async function render(markup, width, height, file, background = "transparent") {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<html><body style="margin:0;background:${background}">${markup}</body></html>`);
  await page.screenshot({ path: file, omitBackground: background === "transparent" });
  await page.close();
}

const sized = (markup, w, h = w) => markup.replace("<svg ", `<svg width="${w}" height="${h}" style="display:block" `);

for (const [density, scale] of Object.entries(DENSITIES)) {
  const dir = `${RES}/mipmap-${density}`;
  await render(sized(foreground, 108 * scale), 108 * scale, 108 * scale, `${dir}/ic_launcher_foreground.png`);
  await render(sized(legacy, 48 * scale), 48 * scale, 48 * scale, `${dir}/ic_launcher.png`);
  await render(sized(round, 48 * scale), 48 * scale, 48 * scale, `${dir}/ic_launcher_round.png`);
}

// Splash images (Android 11 and older show these full screen): the icon centred on the app's
// background colour, at each existing file's size. Android 12+ uses the adaptive icon instead.
const splashDirs = readdirSync(RES).filter(d => d.startsWith("drawable") && existsSync(`${RES}/${d}/splash.png`));
for (const dir of splashDirs) {
  const file = `${RES}/${dir}/splash.png`;
  const [w, h] = ["pixelWidth", "pixelHeight"].map(k =>
    Number(execFileSync("sips", ["-g", k, file], { encoding: "utf8" }).trim().split(/\s+/).pop()));
  const icon = Math.round(Math.min(w, h) * 0.28);
  await render(`<div style="width:${w}px;height:${h}px;display:grid;place-items:center">${sized(legacy, icon)}</div>`,
    w, h, file, app.backgroundColor);
}

// Adaptive icon background colour, and the Android 12+ splash background (light and dark).
writeFileSync(`${RES}/values/ic_launcher_background.xml`,
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${tileColor}</color>\n</resources>\n`);
const splashColor = color => `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="splash_background">${color}</color>\n</resources>\n`;
writeFileSync(`${RES}/values/splash_background.xml`, splashColor(app.backgroundColor));
mkdirSync(`${RES}/values-night`, { recursive: true });
writeFileSync(`${RES}/values-night/splash_background.xml`, splashColor(app.backgroundColorDark));

await browser.close();
console.log(`Icons for ${Object.keys(DENSITIES).length} densities and ${splashDirs.length} splash images written to ${RES}`);
