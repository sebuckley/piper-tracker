import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

test("child setup offers an explicit choice and requires a selected child", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const React = (await import("react")).default;
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { MemoryRouter } = await import("react-router-dom");
    const { useAppStore } = await server.ssrLoadModule("/src/store/useAppStore");
    const { default: ChildManager } = await server.ssrLoadModule("/src/components/settings/ChildManager.jsx");
    const render = onboarding => renderToStaticMarkup(
      React.createElement(MemoryRouter, null, React.createElement(ChildManager, { onboarding, onContinue: () => {} }))
    );

    const initial = useAppStore.getInitialState();
    Object.assign(initial, { children: [], activeChild: null });
    const empty = render(true);
    assert.match(empty, /Welcome to Piper Tracker/);
    assert.match(empty, /disabled="">Continue to app/);
    assert.match(empty, /First name/);
    assert.match(empty, /Surname <span class="text-muted">\(optional\)/);
    assert.match(empty, /Used to personalise age-related activities and milestones/);
    assert.ok(empty.indexOf("Celebrate achievements") < empty.indexOf("First name"));

    Object.assign(initial, {
      children: [
        { id: "one", firstName: "Alex", lastName: "Example" },
        { id: "two", firstName: "Blair", lastName: "Example", preferredName: "Bee" }
      ],
      activeChild: "two"
    });
    const setup = render(true);
    assert.match(setup, /Choose who you(&#x27;|')d like to open the tracker for/);
    assert.match(setup, />Alex Example</);
    assert.match(setup, />Bee</);
    assert.match(setup, /<button class="btn btn-primary">Continue to app/);
    assert.doesNotMatch(setup, />Manage</);

    const settings = render(false);
    assert.match(settings, />Manage</);
    assert.doesNotMatch(settings, /Continue to app|onboarding-active-child/);
  } finally {
    await server.close();
  }
});
