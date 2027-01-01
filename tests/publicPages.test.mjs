import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

test("landing and login expose navigation without live registration", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const React = (await import("react")).default;
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { MemoryRouter } = await import("react-router-dom");
    const { default: Landing } = await server.ssrLoadModule("/src/components/Landing.jsx");
    const { default: Login } = await server.ssrLoadModule("/src/components/Login.jsx");
    const render = element => renderToStaticMarkup(React.createElement(MemoryRouter, null, element));
    const landing = render(React.createElement(Landing));
    assert.match(landing, /Little steps/);
    assert.match(landing, /achievements/i);
    assert.match(landing, /routines/i);
    assert.match(landing, /rewards/i);
    assert.match(landing, /href="#\/login"|href="\/login"/);
    assert.doesNotMatch(landing, /Register a test family/);
    const login = render(React.createElement(Login));
    assert.match(login, /Forgot your password/);
    assert.match(login, /autoComplete="current-password"/);
    assert.doesNotMatch(login, /Register a test family/);
  } finally {
    await server.close();
  }
});

test("test registration explains feedback expectations and requires acknowledgment", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const React = (await import("react")).default;
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { default: Register } = await server.ssrLoadModule("/src/components/Register.jsx");
    const markup = renderToStaticMarkup(React.createElement(Register, { onBack: () => {}, onRegistered: () => {} }));
    assert.match(markup, /still being developed/);
    assert.match(markup, /feedback can be given in conversation/);
    assert.match(markup, /I understand this is a test/);
    assert.match(markup, /type="checkbox"[^>]*required=""/);
    assert.match(markup, /Local test only/);
    const invitedMarkup = renderToStaticMarkup(React.createElement(Register, {
      invited: true, onBack: () => {}, onRegistered: () => {}
    }));
    assert.match(invitedMarkup, /Invitation key/);
    assert.match(invitedMarkup, /feedback can be given in conversation/);
    assert.match(invitedMarkup, /type="checkbox"[^>]*required=""/);
    assert.doesNotMatch(invitedMarkup, /Local test only/);
  } finally {
    await server.close();
  }
});

test("invitation generator is displayed only for the current super admin", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const React = (await import("react")).default;
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { InvitationGeneratorView } = await server.ssrLoadModule("/src/components/settings/InvitationGenerator.jsx");
    const render = (user, adminProfile) => renderToStaticMarkup(React.createElement(InvitationGeneratorView, { user, adminProfile }));
    const superAdmin = { uid: "admin", isSuperAdmin: true };
    assert.match(render({ uid: "admin" }, superAdmin), /Generate invitation key/);
    assert.match(render({ uid: "admin" }, superAdmin), /30 days/);
    assert.equal(render({ uid: "other" }, superAdmin), "");
    assert.equal(render({ uid: "other" }, { uid: "other", isSuperAdmin: false }), "");
    assert.equal(render(null, superAdmin), "");
  } finally {
    await server.close();
  }
});

test("settings exposes tester invitations only to the current super admin", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const React = (await import("react")).default;
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { MemoryRouter } = await import("react-router-dom");
    const { SettingsView } = await server.ssrLoadModule("/src/components/Settings.jsx");
    const render = isSuperAdmin => renderToStaticMarkup(
      React.createElement(MemoryRouter, null, React.createElement(SettingsView, { isSuperAdmin }))
    );
    assert.match(render(true), /href="\/settings\/tester-invitations"/);
    assert.doesNotMatch(render(false), /Tester invitations/);
  } finally {
    await server.close();
  }
});
