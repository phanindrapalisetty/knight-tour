import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import app from "./app.config.js";

// Where the site is served from. "/" locally, in the native apps, and on the custom domain
// (app.config.js siteUrl). Set BASE_PATH only when serving under a sub-path, e.g. /knight-tour/
// on a GitHub Pages address without a custom domain. Must start and end with "/".
const base = process.env.BASE_PATH ?? "/";

function manifest() {
  return {
    id: base,   // stable identity for the installed app; keep it unchanged once people install
    name: app.name,
    short_name: app.shortName,
    description: app.description,
    start_url: base,
    scope: base,
    display: "standalone",
    background_color: app.backgroundColor,
    theme_color: app.themeColor,
    icons: [
      { src: `${base}icons/icon-192.png`, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: `${base}icons/icon-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: `${base}icons/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: `${base}icons/icon.svg`, sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
    // Shown in the richer install dialog on Android ("narrow") and desktop ("wide").
    screenshots: [
      { src: `${base}screenshots/home-narrow.png`, sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "Home: streak, daily puzzle and board sizes" },
      { src: `${base}screenshots/play-narrow.png`, sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "A Knight's Tour in progress" },
      { src: `${base}screenshots/play-wide.png`, sizes: "1280x800", type: "image/png", form_factor: "wide", label: "A Knight's Tour in progress" },
    ],
  };
}

// Fills %APP_NAME% and friends in the HTML pages, and serves / emits manifest.json from app.config.js.
function appConfig() {
  const vars = {
    "%APP_NAME%": app.name,
    "%APP_DESCRIPTION%": app.description,
    "%APP_THEME_COLOR%": app.themeColor,
    "%APP_SITE_URL%": app.siteUrl,
    "%APP_DEVELOPER%": app.developer,
    "%APP_CONTACT_EMAIL%": app.contactEmail,
  };
  return {
    name: "app-config",
    transformIndexHtml(html, { path }) {
      const out = Object.entries(vars).reduce((text, [key, value]) => text.replaceAll(key, value), html);
      const unknown = out.match(/%APP_[A-Z_]+%/);
      if (unknown) throw new Error(`${path}: ${unknown[0]} isn't defined in vite.config.js`);
      return out;
    },
    configureServer(server) {
      server.middlewares.use(`${base}manifest.json`, (_, res) => {
        res.setHeader("Content-Type", "application/manifest+json");
        res.end(JSON.stringify(manifest(), null, 2));
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "manifest.json", source: JSON.stringify(manifest(), null, 2) });
    },
  };
}

export default defineConfig({
  base,
  root: "src",
  publicDir: "../public",
  plugins: [
    appConfig(),
    // Generates the service worker that precaches the whole build (fonts included) for offline
    // play. The manifest stays ours (appConfig, from app.config.js); registration and the
    // update prompt live in src/pwa.js so the native apps can skip them.
    VitePWA({
      manifest: false,
      injectRegister: false,
      registerType: "prompt",
      filename: "sw.js",
      workbox: {
        globPatterns: ["**/*.{html,js,css,woff2,png,svg,json}"],
        globIgnores: ["screenshots/**"],   // only used by the install dialog
        cleanupOutdatedCaches: true,
        // Unknown addresses open the game, except the privacy page, which is its own page.
        navigateFallbackDenylist: [new RegExp(`^${base}privacy`)],
      },
    }),
  ],
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    target: "es2022",
    // Pages: the game, and the privacy policy at /privacy/ (linked from Google Play and the menu).
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL("src/index.html", import.meta.url)),
        privacy: fileURLToPath(new URL("src/privacy/index.html", import.meta.url)),
      },
    },
  },
  test: {
    root: ".",
    include: ["tests/**/*.test.js"],
  },
});
