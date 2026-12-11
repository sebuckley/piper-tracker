import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

test("mobile navigation starts closed and respects the user's role", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const React = (await import("react")).default;
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { MemoryRouter } = await import("react-router-dom");
    const { default: Header } = await server.ssrLoadModule("/src/components/Header.jsx");
    const { useAppStore } = await server.ssrLoadModule("/src/store/useAppStore.js");
    const render = role => {
      useAppStore.setState({ effectiveRole: role });
      return renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Header)));
    };

    const owner = render("owner");
    assert.match(owner, /aria-label="Menu"[^>]*aria-expanded="false"[^>]*aria-controls="mobile-navigation"/);
    assert.match(owner, /id="mobile-navigation"[^>]*hidden=""/);
    assert.match(owner, /href="\/settings"/);
    assert.match(owner, /href="\/stars"/);
    assert.match(owner, /href="\/calendar"/);
    assert.doesNotMatch(owner, /href="\/profile"/);
    assert.doesNotMatch(owner, /href="\/behaviour"/);
    assert.match(owner, />Logout<\/button>/);

    const viewer = render("viewer");
    assert.match(viewer, /href="\/stars"/);
    assert.match(viewer, /href="\/calendar"/);
    assert.doesNotMatch(viewer, /href="\/settings"/);
    assert.doesNotMatch(viewer, /href="\/profile"/);
  } finally {
    await server.close();
  }
});
