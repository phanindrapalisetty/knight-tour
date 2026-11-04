// Capacitor wraps the built web app (dist/) as the Android (and later iOS) app.
// The display name comes from app.config.js, like everything else.
// TypeScript (6.x; 7 dropped the API Capacitor uses) is only here so the CLI can read this file.
import type { CapacitorConfig } from "@capacitor/cli";
import app from "./app.config.js";

const config: CapacitorConfig = {
  appId: "com.bundlspaces.knightzigg",   // permanent once published on Google Play; never change
  appName: app.name,
  webDir: "dist",
  plugins: {
    SystemBars: {
      // The page already uses viewport-fit=cover and env(safe-area-inset-*) padding, so the
      // app draws edge to edge; saying so up front avoids a layout jump on launch.
      initialViewportFitValueHint: "cover",
    },
    SplashScreen: {
      // Hidden by the app once saved settings are loaded and the right theme is drawn,
      // so there's no flash of the wrong light/dark mode.
      launchAutoHide: false,
      backgroundColor: app.backgroundColor,
    },
  },
};

export default config;
