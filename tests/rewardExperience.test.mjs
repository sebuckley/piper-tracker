import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import React from "react";
import TestRenderer, { act } from "react-test-renderer";

let server;
let Rewards;

before(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.__rewardExperienceState = {};
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true },
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: "mock-reward-experience-store",
      enforce: "pre",
      resolveId(source) {
        if (
          source === "../store/useAppStore" ||
          source === "../../store/useAppStore" ||
          source.endsWith("/store/useAppStore")
        ) {
          return "\0reward-experience-store";
        }
      },
      load(id) {
        if (id !== "\0reward-experience-store") return;
        return `
          export const useAppStore = Object.assign(
            (selector) => selector(globalThis.__rewardExperienceState),
            { getState: () => globalThis.__rewardExperienceState }
          );
        `;
      },
    }],
  });
  ({ default: Rewards } = await server.ssrLoadModule(
    "/src/components/Rewards.jsx"
  ));
});

after(async () => {
  await server.close();
  delete globalThis.__rewardExperienceState;
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

function textContent(node) {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(textContent).join("");
  return node?.children ? textContent(node.children) : "";
}

function setState(overrides = {}) {
  globalThis.__rewardExperienceState = {
    activeChild: "child-1",
    children: [{ id: "child-1", allowRewardRequests: true }],
    rewards: [{
      id: "reward-1",
      name: "Cinema trip",
      category: "Activity",
      emoji: "🎬",
      cost: 5,
      repeatable: true,
      redeemed: false,
    }],
    bankAccounts: {},
    userProfile: { currency: "GBP" },
    starBalance: 5,
    rewardRequests: [],
    rewardRequestHistory: [],
    rewardLogs: [],
    rewardRequestError: null,
    rewardRequestInFlight: null,
    isViewer: () => true,
    isEditor: () => false,
    getAvailableRewardStars: () => 5,
    redeemReward: () => ({ ok: true }),
    requestReward: async () => true,
    updateChild: async () => true,
    ...overrides,
  };
}

async function renderRewards(overrides = {}) {
  setState(overrides);
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(Rewards));
  });
  return renderer;
}

function buttons(renderer) {
  return renderer.root.findAllByType("button").map(
    (button) => textContent(button).trim()
  );
}

test("child sees insufficient Stars and paused request states", async () => {
  const insufficient = await renderRewards({
    starBalance: 4,
    getAvailableRewardStars: () => 4,
  });
  assert.ok(buttons(insufficient).includes("More Stars Needed"));
  assert.match(textContent(insufficient.toJSON()), /1 more ⭐ needed/);
  await act(async () => insufficient.unmount());

  const paused = await renderRewards({
    children: [{ id: "child-1", allowRewardRequests: false }],
  });
  assert.ok(buttons(paused).includes("Requests Paused"));
  assert.match(textContent(paused.toJSON()), /Reward requests are paused/);
  await act(async () => paused.unmount());
});

test("child sees pending and declined reward feedback", async () => {
  const pending = await renderRewards({
    rewardRequests: [{
      id: "reward-1",
      rewardId: "reward-1",
      name: "Cinema trip",
      cost: 5,
    }],
  });
  assert.ok(buttons(pending).includes("Waiting for Parent Approval"));
  await act(async () => pending.unmount());

  const declined = await renderRewards({
    rewardRequestHistory: [{
      id: "history-1",
      rewardId: "reward-1",
      name: "Cinema trip",
      emoji: "🎬",
      status: "declined",
      reason: "Finish this week's chores first.",
      reviewedAt: Date.now(),
    }],
  });
  const text = textContent(declined.toJSON());
  assert.match(text, /Request Declined/);
  assert.match(text, /Finish this week's chores first/);
  await act(async () => declined.unmount());
});

test("parent sees approval controls but child does not", async () => {
  const request = {
    id: "reward-1",
    rewardId: "reward-1",
    name: "Cinema trip",
    cost: 5,
    emoji: "🎬",
    requestedBy: "child@example.test",
  };
  const child = await renderRewards({ rewardRequests: [request] });
  assert.ok(!buttons(child).includes("Approve"));
  assert.ok(!buttons(child).includes("Deny"));
  assert.equal(
    child.root.findAllByProps({
      id: "allow-reward-requests-child-1",
    }).length,
    0
  );
  await act(async () => child.unmount());

  const parent = await renderRewards({
    isViewer: () => false,
    isEditor: () => true,
    rewardRequests: [request],
  });
  assert.ok(buttons(parent).includes("Approve"));
  assert.ok(buttons(parent).includes("Deny"));
  assert.equal(
    parent.root.findAllByProps({
      id: "allow-reward-requests-child-1",
    }).length,
    1
  );
  await act(async () => parent.unmount());
});
