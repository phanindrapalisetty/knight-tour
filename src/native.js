// Android/iOS-only behavior. Everything here is a no-op on the web, so the PWA is unaffected.
import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { App } from "@capacitor/app";
import { SplashScreen } from "@capacitor/splash-screen";
import { Share } from "@capacitor/share";
import { Filesystem, Directory } from "@capacitor/filesystem";

export const isNative = Capacitor.isNativePlatform();

// Android's back button/gesture. `onBack` returns false when there's nowhere left to go back to.
export function onBackButton(onBack) {
  if (!isNative) return;
  App.addListener("backButton", () => {
    if (!onBack()) App.exitApp();
  });
}

// Status bar icons: dark icons on light themes, light icons on dark themes.
export function syncSystemBars(mode) {
  if (!isNative) return;
  SystemBars.setStyle({ style: mode === "dark" ? SystemBarsStyle.Dark : SystemBarsStyle.Light })
    .catch(err => console.error("Failed to style system bars", err));
}

// The splash screen stays up until the app has drawn itself with the saved theme.
export function hideSplash() {
  if (isNative) SplashScreen.hide().catch(() => {});
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// Opens the system share sheet with an image. The file goes to the app's cache folder,
// which the OS can clear whenever it likes.
export async function shareImageNative(blob, fileName, text) {
  const { uri } = await Filesystem.writeFile({
    path: fileName,
    data: await blobToBase64(blob),
    directory: Directory.Cache,
  });
  await Share.share({ files: [uri], text });
}

export function shareTextNative(text) {
  return Share.share({ text });
}
