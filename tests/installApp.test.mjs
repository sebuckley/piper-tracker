import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";

let server;
let InstallAppPrompt;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  ({ default: InstallAppPrompt } =
    await server.ssrLoadModule("/src/components/InstallAppPrompt.jsx"));
});

test("install instructions detect common device types", async () => {
  const { detectInstallPlatform } = await import("../src/utils/installPlatform.js");
  const originalNavigator = globalThis.navigator;
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { userAgent: "iPhone" }
  });
  assert.equal(detectInstallPlatform(), "ios");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { userAgent: "Android Chrome" }
  });
  assert.equal(detectInstallPlatform(), "android");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { userAgent: "Windows Chrome" }
  });
  assert.equal(detectInstallPlatform(), "desktop");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: originalNavigator
  });
});

after(async () => {
  await server.close();
});

test("PWA manifest and service worker use the GitHub Pages scope", async () => {
  const manifest = JSON.parse(
    await readFile(new URL("../public/manifest.webmanifest", import.meta.url), "utf8")
  );
  const worker = await readFile(
    new URL("../public/service-worker.js", import.meta.url),
    "utf8"
  );
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.deepEqual(manifest.icons.map(icon => icon.sizes), ["192x192", "512x512"]);
  assert.match(worker, /request\.method !== "GET"/);
  assert.match(worker, /url\.origin !== self\.location\.origin/);
  assert.match(html, /manifest\.webmanifest/);
  assert.match(html, /apple-touch-icon/);
});

test("dashboard install prompt renders a non-blocking install entry point", async () => {
  const React = (await import("react")).default;
  const { renderToStaticMarkup } = await import("react-dom/server");
  const previousWindow = globalThis.window;
  globalThis.window = undefined;
  try {
    const html = renderToStaticMarkup(React.createElement(InstallAppPrompt));
    assert.match(html, /Install Piper Tracker/);
    assert.match(html, /Show me how/);
    assert.match(html, /Not now/);
  } finally {
    globalThis.window = previousWindow;
  }
});
