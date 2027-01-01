import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";
import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { captureRoute, validateScreenshot } from "../src/utils/feedback.js";
import { isSuperAdminUser } from "../src/utils/adminAccess.js";

let server;
let FeedbackWidget;
let FeedbackAdmin;
let useAppStore;

before(async () => {
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true },
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: "mock-feedback-worker-fetch",
      enforce: "pre",
      transform(code, id) {
        const path = id.replaceAll("\\", "/");
        if (!path.endsWith("/src/components/feedback/FeedbackWidget.jsx") &&
            !path.endsWith("/src/components/feedback/FeedbackAdmin.jsx")) return;
        return code.replace(
          'from "../../utils/workerFetch"',
          'from "virtual:feedback-worker-fetch"'
        );
      },
      resolveId(source) {
        if (source === "virtual:feedback-worker-fetch") return "\0feedback-worker-fetch";
      },
      load(id) {
        if (id === "\0feedback-worker-fetch") {
          return "export const workerFetch = (...args) => globalThis.__feedbackWorkerFetch(...args);";
        }
      },
    }],
  });
  ({
    default: FeedbackWidget,
  } = await server.ssrLoadModule("/src/components/feedback/FeedbackWidget.jsx"));
  ({ default: FeedbackAdmin } = await server.ssrLoadModule("/src/components/feedback/FeedbackAdmin.jsx"));
  ({ useAppStore } = await server.ssrLoadModule("/src/store/useAppStore.js"));
});

after(async () => {
  await server.close();
  delete globalThis.__feedbackWorkerFetch;
});

function Harness() {
  const navigate = useNavigate();
  return React.createElement(
    React.Fragment,
    null,
    React.createElement(FeedbackWidget),
    React.createElement(
      "button",
      { id: "change-route", onClick: () => navigate("/sports") },
      "Change route"
    )
  );
}

async function renderFeedback(route = "/calendar") {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  useAppStore.setState({
    user: { uid: "tester-1" },
    userProfile: { betaTester: true },
    adminProfile: { uid: "tester-1", isSuperAdmin: false },
  });
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(
      React.createElement(
        MemoryRouter,
        { initialEntries: [route] },
        React.createElement(Harness)
      )
    );
  });
  const root = renderer.root;
  await act(async () => {
    root.findByProps({ "aria-label": "Open feedback form" }).props.onClick();
  });
  return renderer;
}

test("feedback is mounted globally outside individual pages", async () => {
  const app = await readFile(new URL("../src/App.jsx", import.meta.url), "utf8");
  assert.match(app, /<FeedbackWidget \/>/);
  assert.ok(app.indexOf("<FeedbackWidget />") > app.indexOf("<Routes>"));
  assert.doesNotMatch(app, /path="\/marketplace"/);
});

test("floating feedback is limited to testers and administrators", async () => {
  useAppStore.setState({
    user: { uid: "regular-1" },
    userProfile: { betaTester: false },
    adminProfile: { uid: "regular-1", isSuperAdmin: false },
  });
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/calendar"] },
        React.createElement(FeedbackWidget)
      )
    );
  });
  assert.equal(
    renderer.root.findAllByProps({ "aria-label": "Open feedback form" }).length,
    0
  );

  await act(async () => {
    useAppStore.setState({ userProfile: { betaTester: true } });
  });
  assert.equal(
    renderer.root.findAllByProps({ "aria-label": "Open feedback form" }).length,
    1
  );
  await act(async () => renderer.unmount());
});

test("super admin access is tied to the authenticated user", () => {
  assert.equal(
    isSuperAdminUser(
      { uid: "admin-1" },
      { uid: "admin-1", isSuperAdmin: true }
    ),
    true
  );
  assert.equal(
    isSuperAdminUser(
      { uid: "owner-1" },
      { uid: "owner-1", isSuperAdmin: false }
    ),
    false
  );
  assert.equal(
    isSuperAdminUser(
      { uid: "owner-1" },
      { uid: "admin-1", isSuperAdmin: true }
    ),
    false
  );
});

test("opening feedback freezes the initiating route", async () => {
  const renderer = await renderFeedback("/calendar");
  assert.match(
    renderer.root.findByProps({ id: "feedback-title" }).parent.findByType("strong").children.join(""),
    /\/calendar/
  );
  await act(async () => {
    renderer.root.findByProps({ id: "change-route" }).props.onClick();
  });
  assert.match(
    renderer.root.findByProps({ id: "feedback-title" }).parent.findByType("strong").children.join(""),
    /\/calendar/
  );
  assert.equal(captureRoute("/sports"), "/sports");
  await act(async () => renderer.unmount());
});

test("screenshot preview and removal are explicit and optional", async () => {
  const renderer = await renderFeedback("/chores");
  const file = new File(
    [new Uint8Array([0x89, 0x50, 0x4e, 0x47])],
    "screen.png",
    { type: "image/png" }
  );
  const input = renderer.root.findByProps({ accept: "image/png,image/jpeg,image/webp" });
  await act(async () => {
    input.props.onChange({ target: { files: [file] } });
  });
  assert.equal(renderer.root.findByProps({ alt: "Screenshot preview" }).props.src.startsWith("blob:"), true);
  const remove = renderer.root.findAllByType("button")
    .find((button) => button.children.join("") === "Remove screenshot");
  await act(async () => remove.props.onClick());
  assert.equal(renderer.root.findAllByProps({ alt: "Screenshot preview" }).length, 0);
  await act(async () => renderer.unmount());
});

test("invalid and oversized screenshot files are rejected", () => {
  assert.match(
    validateScreenshot(new File(["text"], "screen.txt", { type: "text/plain" })),
    /PNG, JPEG or WebP/
  );
  assert.match(
    validateScreenshot(new File([new Uint8Array(3 * 1024 * 1024 + 1)], "screen.png", { type: "image/png" })),
    /3 MB/
  );
  assert.equal(validateScreenshot(null), "");
});

test("submission failure keeps the entered description", async () => {
  globalThis.__feedbackWorkerFetch = async () =>
    new Response(JSON.stringify({ error: "Temporary failure" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  const renderer = await renderFeedback("/bank");
  const description = renderer.root.findByProps({ id: "feedback-description" });
  await act(async () => {
    description.props.onChange({ target: { value: "Do not lose this feedback" } });
  });
  await act(async () => {
    await renderer.root.findByType("form").props.onSubmit({
      preventDefault() {},
    });
  });
  assert.equal(
    renderer.root.findByProps({ id: "feedback-description" }).props.value,
    "Do not lose this feedback"
  );
  assert.match(
    renderer.root.findByProps({ role: "alert" }).children.join(""),
    /Temporary failure/
  );
  await act(async () => renderer.unmount());
});

test("feedback administration is Super Admin-only and displays private submission details", async () => {
  globalThis.__feedbackWorkerFetch = async (url) => {
    assert.match(url, /\/api\/feedback/);
    return Response.json([{
      id: "feedback-1",
      category: "problem",
      description: "Calendar did not refresh.",
      route: "/calendar",
      appVersion: "1.2.3",
      submittedAt: 123,
      userId: "user-1",
      userEmail: "parent@example.test",
      contactPermission: true,
      hasScreenshot: true,
      screenshotName: "screen.png",
      status: "new",
      adminNotes: "",
    }]);
  };
  useAppStore.setState({
    user: { uid: "admin-1" },
    adminProfile: { uid: "admin-1", isSuperAdmin: true },
  });
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(FeedbackAdmin)
      )
    );
  });
  await act(async () => {});
  const text = JSON.stringify(renderer.toJSON());
  assert.match(text, /Calendar did not refresh/);
  assert.match(text, /\/calendar/);
  assert.match(text, /1\.2\.3/);
  assert.match(text, /View screenshot/);
  assert.match(text, /Internal notes/);

  await act(async () => {
    useAppStore.setState({
      user: { uid: "owner-1" },
      adminProfile: { uid: "owner-1", isSuperAdmin: false },
    });
    renderer.update(
      React.createElement(MemoryRouter, null, React.createElement(FeedbackAdmin))
    );
  });
  assert.match(
    JSON.stringify(renderer.toJSON()),
    /requires Super Admin access/
  );
  await act(async () => renderer.unmount());
});

test("regular users have a Settings feedback action", async () => {
  const { SettingsView } = await server.ssrLoadModule("/src/components/Settings.jsx");
  const requests = [];
  globalThis.window = new EventTarget();
  globalThis.window.addEventListener("piper-open-feedback", () => requests.push("feedback"));
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(SettingsView, { isSuperAdmin: false })
      )
    );
  });
  const button = renderer.root.findByProps({ "aria-label": "Open Send Feedback" });
  assert.ok(button);
  await act(async () => button.props.onClick());
  assert.deepEqual(requests, ["feedback"]);
  await act(async () => renderer.unmount());
});

test("production administration navigation is limited to Super Admin settings", async () => {
  const { SettingsView } = await server.ssrLoadModule("/src/components/Settings.jsx");
  const regular = React.createElement(SettingsView, { isSuperAdmin: false });
  const admin = React.createElement(SettingsView, { isSuperAdmin: true });
  let regularRenderer;
  let adminRenderer;
  await act(async () => {
    regularRenderer = TestRenderer.create(
      React.createElement(MemoryRouter, null, regular)
    );
    adminRenderer = TestRenderer.create(
      React.createElement(MemoryRouter, null, admin)
    );
  });
  assert.equal(
    regularRenderer.root.findAllByProps({ to: "/settings/admin" }).length,
    0
  );
  assert.equal(
    adminRenderer.root.findAllByProps({ href: "/settings/admin" }).length,
    1
  );
  await act(async () => {
    regularRenderer.unmount();
    adminRenderer.unmount();
  });
});
