import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

test("Stars guides recognition without changing records and reports sports awards once", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const React = (await import("react")).default;
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { MemoryRouter } = await import("react-router-dom");
    const { useAppStore } = await server.ssrLoadModule("/src/store/useAppStore.js");
    const { StarsHome, GiveStar, AllRecognition, RecognitionSummary, SportsRecognition } =
      await server.ssrLoadModule("/src/components/Stars.jsx");
    const { default: AddBehaviour } = await server.ssrLoadModule("/src/components/AddBehaviour.jsx");
    const { default: AddAchievement } = await server.ssrLoadModule("/src/components/AddAchievement.jsx");
    const { default: NavigationTabs } = await server.ssrLoadModule("/src/components/navigation/Tabs.jsx");
    const { SettingsView } = await server.ssrLoadModule("/src/components/Settings.jsx");
    const state = {
      effectiveRole: "owner",
      behaviourLogs: [
        { id: "b1", category: "Dance feedback", description: "Well done", stars: 2, date: "2025-01-03" },
        { id: "b2", category: "Personal feedback", description: "Kindness", stars: -1, date: "2025-01-01" }
      ],
      achievements: [{ id: "a1", title: "Certificate", description: "First place", name: "School", stars: 5, date: "2025-01-02" }],
      sportsFeedback: [{ id: "f1", sportId: "dance", starsAwarded: 2, date: "2025-01-03" }],
      sportsClasses: [{ id: "local", templateId: "dance", name: "Dance" }],
      rewardLogs: [{ id: "r1", cost: 3, date: "2025-01-04" }],
      starBalance: 3
    };
    const setState = updates => {
      Object.assign(useAppStore.getInitialState(), updates);
      useAppStore.setState(updates);
    };
    const render = (component, path = "/stars") => renderToStaticMarkup(
      React.createElement(MemoryRouter, { initialEntries: [path] }, component)
    );
    setState(state);

    const home = render(React.createElement(StarsHome));
    assert.match(home, /href="\/stars\/give"/);
    assert.match(home, /href="\/behaviour"/);
    assert.match(home, /href="\/achievement"/);
    assert.match(home, /href="\/stars\/sports\/history"/);
    const chooser = render(React.createElement(GiveStar), "/stars/give");
    assert.match(chooser, /href="\/behaviour\?add=1"/);
    assert.match(chooser, /href="\/achievement\?add=1"/);
    assert.match(chooser, /href="\/stars\/sports\/feedback"/);
    assert.match(render(React.createElement(AddBehaviour), "/behaviour?add=1"), /Award Stars/);
    assert.match(render(React.createElement(AddAchievement), "/achievement?add=1"), /Choose a template/);
    assert.doesNotMatch(render(React.createElement(AddBehaviour), "/behaviour"), /Award Stars/);
    setState({ behaviourLogs: [{ id: "current", category: "Helping", stars: 1, date: new Date().toISOString() }] });
    assert.match(render(React.createElement(AddBehaviour), "/behaviour"), /behaviour: Helping/);
    setState({ behaviourLogs: state.behaviourLogs });
    assert.match(render(React.createElement(SportsRecognition, { kind: "feedback" })), /href="\/sports\/dance\/feedback"/);
    assert.match(render(React.createElement(SportsRecognition, { kind: "history" })), /href="\/sports\/dance\/history"/);

    const all = render(React.createElement(AllRecognition));
    assert.match(all, /Behaviour: Dance feedback/);
    assert.match(all, /Behaviour: Personal feedback/);
    assert.match(all, /Achievement: Certificate/);
    assert.ok(all.indexOf("Dance feedback") < all.indexOf("Certificate"));
    assert.ok(all.indexOf("Certificate") < all.indexOf("Personal feedback"));
    assert.equal((all.match(/Dance feedback/g) || []).length, 1);
    assert.match(all, /Kindness/);
    assert.match(all, /Activity: School/);
    const summary = render(React.createElement(RecognitionSummary));
    assert.match(summary, /Behaviour \(net\)<\/strong><div>1 ⭐/);
    assert.match(summary, /Achievements<\/strong><div>5 ⭐/);
    assert.match(summary, /Redeemed<\/strong><div>-3 ⭐/);
    assert.match(summary, /Net change for period<\/strong><div>3 ⭐/);
    assert.match(summary, /Current balance<\/strong><div>3 ⭐/);
    assert.equal(useAppStore.getState().behaviourLogs.length, 2);

    const nav = render(React.createElement(NavigationTabs, { isViewer: false }), "/stars/all");
    assert.match(nav, /aria-current="page"[^>]*href="\/stars"/);
    assert.match(render(React.createElement(SettingsView, { isSuperAdmin: false })), /href="\/profile"/);

    setState({ effectiveRole: "viewer" });
    const viewer = render(React.createElement(StarsHome));
    assert.doesNotMatch(viewer, /href="\/stars\/give"/);
    assert.doesNotMatch(viewer, /href="\/stars\/sports\/feedback"/);
    assert.match(viewer, /href="\/stars\/sports\/history"/);
  } finally {
    await server.close();
  }
});
