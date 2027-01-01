export const MAX_SCREENSHOT_BYTES = 3 * 1024 * 1024;

const SCREENSHOT_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export function validateScreenshot(file) {
  if (!file) return "";
  if (!SCREENSHOT_TYPES.has(file.type)) {
    return "Choose a PNG, JPEG or WebP screenshot.";
  }
  if (file.size > MAX_SCREENSHOT_BYTES) {
    return "Screenshots must be 3 MB or smaller.";
  }
  return "";
}

export function captureRoute(pathname) {
  return typeof pathname === "string" && pathname.startsWith("/")
    ? pathname.slice(0, 200)
    : "/";
}

export function requestFeedback() {
  window.dispatchEvent(new CustomEvent("piper-open-feedback"));
}
