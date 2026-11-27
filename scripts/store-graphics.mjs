// Renders the Google Play store graphics into store/google-play/ from the real app: a 1024×500
// feature graphic and 1080×1920 phone screenshots. Builds the web app, serves it, seeds saved
// data (a streak, stats and games) and photographs each screen. Run after visible UI changes.
// Playwright isn't a project dependency, so install it temporarily first:
//
//   npm install --no-save playwright && npx playwright install chromium
//   npm run store:graphics
//
// Set CHROMIUM=/path/to/chrome to use a Chrome you already have instead of Playwright's.
import { chromium } from "playwright";
import { build, preview } from "vite";
import { readFileSync, mkdirSync } from "node:fs";
import { start, move, getLegalMoves, getStatus } from "../src/game.js";
import app from "../app.config.js";

const OUT = "store/google-play";
const TODAY = "2026-11-05";   // a Thursday, so the week view shows Monday to Thursday done

// A knight's tour by Warnsdorff's rule (always jump to the square with the fewest onward moves).
function tour(size, x, y) {
  let game = start(x, y, size);
  while (getStatus(game) === "playing") {
    const [next] = getLegalMoves(game)
      .map(([nx, ny]) => ({ nx, ny, onward: getLegalMoves(move(game, nx, ny)).length }))
      .sort((a, b) => a.onward - b.onward);
    game = move(game, next.nx, next.ny);
  }
  if (getStatus(game) !== "won") throw new Error(`No ${size}×${size} tour from ${x},${y}`);
  return game.moves;
}

function days(count) {
  const end = Date.UTC(...TODAY.split("-").map((n, i) => Number(n) - (i === 1 ? 1 : 0)));
  return Array.from({ length: count }, (_, i) => new Date(end - (count - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

// Saved data in the formats src/storage.js reads (Capacitor Preferences → localStorage on the web).
function savedData({ theme, appearance, session }) {
  return {
    settings: { version: 1, theme, appearance, size: 8, timed: true },
    streak: { version: 2, current: 12, best: 21, lastPlayed: TODAY, days: days(12) },
    stats: {
      version: 2,
      sizes: {
        5: { bestScore: 25, bestTime: 41, gamesPlayed: 18, toursCompleted: 11 },
        6: { bestScore: 36, bestTime: 98, gamesPlayed: 15, toursCompleted: 6 },
        7: { bestScore: 49, bestTime: 203, gamesPlayed: 12, toursCompleted: 4 },
        8: { bestScore: 64, bestTime: 287, gamesPlayed: 31, toursCompleted: 5 },
      },
    },
    game: { version: 2, size: 8, hintsUsed: 0, ...session },
  };
}

const fullTour = tour(8, 0, 0);
const inProgress = { moves: tour(8, 2, 5).slice(0, 23), elapsed: 94, undos: 1, counted: false };
const lateGame = { moves: tour(8, 4, 3).slice(0, 41), elapsed: 186, undos: 3, counted: false };
const finished = { moves: fullTour, elapsed: 287, undos: 2, counted: true };

const SHOTS = [
  { file: "1-home.png", screen: "home", theme: "tournament", appearance: "light", session: inProgress },
  { file: "2-play.png", screen: "play", theme: "tournament", appearance: "light", session: inProgress },
  { file: "3-result.png", screen: "result", theme: "tournament", appearance: "light", session: finished },
  { file: "4-share.png", screen: "share", theme: "tournament", appearance: "light", session: finished },
  { file: "5-play-dark.png", screen: "play", theme: "walnut", appearance: "dark", session: lateGame },
  { file: "6-themes.png", screen: "menu", theme: "midnight", appearance: "dark", session: inProgress },
];

const fontData = path => readFileSync(`node_modules/${path}`).toString("base64");

// The icon's closed tour, large, on the icon's tile colour, beside the name.
function featureGraphic() {
  const svg = readFileSync("public/icons/icon.svg", "utf8");
  const tile = svg.match(/<rect width="512" height="512" fill="([^"]+)"/)[1];
  const defs = svg.match(/<defs>(.*)<\/defs>/)[1].replace(/<clipPath.*?<\/clipPath>/, "");
  const artwork = svg.match(/<g clip-path="url\(#cA\)"><rect[^>]*\/>(.*)<\/g><\/svg>/)[1];
  return `<!DOCTYPE html><html><head><style>
    @font-face { font-family: Display; src: url(data:font/woff2;base64,${fontData("@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2")}); font-weight: 200 800; }
    @font-face { font-family: Body; src: url(data:font/woff2;base64,${fontData("@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2")}); font-weight: 300 900; }
    body { margin: 0; width: 1024px; height: 500px; overflow: hidden; background: ${tile}; display: flex; align-items: center; }
    .text { flex: 1; padding-left: 84px; }
    h1 { margin: 0; font: 700 92px/1 Display; color: #E7EEE6; letter-spacing: -1px; }
    p { margin: 22px 0 0; font: 500 30px/1.3 Body; color: #9DAA9F; }
    p b { color: #7FC08E; font-weight: 700; }
    svg { width: 380px; height: 380px; margin-right: 76px; }
  </style></head><body>
    <div class="text"><h1>${app.name}</h1><p>Visit every square.<br><b>Exactly once.</b></p></div>
    <svg viewBox="56 56 400 400"><defs>${defs}</defs>${artwork}</svg>
  </body></html>`;
}

mkdirSync(OUT, { recursive: true });
await build({ logLevel: "warn" });
const server = await preview({ preview: { port: 4176, strictPort: true }, logLevel: "warn" });
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  await page.setContent(featureGraphic());
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${OUT}/feature-graphic.png` });
  await page.close();
  console.log(`Wrote ${OUT}/feature-graphic.png`);

  for (const shot of SHOTS) {
    // 432×768 at 2.5× is 1080×1920 (9:16), close to a typical phone's width.
    const context = await browser.newContext({
      viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5,
      reducedMotion: "reduce", serviceWorkers: "block",
    });
    const tab = await context.newPage();
    await tab.clock.setFixedTime(new Date(`${TODAY}T10:30:00`));
    const data = savedData(shot);
    await tab.addInitScript(entries => {
      for (const [key, value] of Object.entries(entries)) localStorage.setItem(`CapacitorStorage.${key}`, JSON.stringify(value));
    }, data);
    await tab.goto(`${url}#/${shot.screen}`);
    await tab.waitForFunction(() => document.querySelector("#app")?.children.length > 0);
    await tab.evaluate(() => document.fonts.ready);
    await tab.waitForTimeout(500);
    await tab.screenshot({ path: `${OUT}/${shot.file}` });
    await context.close();
    console.log(`Wrote ${OUT}/${shot.file}`);
  }
} finally {
  await browser.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
