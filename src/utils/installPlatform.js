export function detectInstallPlatform() {
  if (typeof navigator === "undefined") return "desktop";
  const agent = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(agent)) return "ios";
  if (/android/.test(agent)) return "android";
  return "desktop";
}
