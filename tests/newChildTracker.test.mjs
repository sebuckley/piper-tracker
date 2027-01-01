import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { mockWorkerClient } from "./workerTestSupport.mjs";

test("new child tracker is encrypted, isolated and loadable", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  const previousFetch = globalThis.fetch;
  try {
    const { default: worker } = await server.ssrLoadModule("/worker/piper-worker.js");
    const { initializeNewChildTracker } = await server.ssrLoadModule("/src/utils/newChildTracker.js");
    const { createSyncSlice } = await server.ssrLoadModule("/src/store/slices/syncSlice.js");
    const { decryptPayload } = await server.ssrLoadModule("/src/utils/crypto.js");
    const records = new Map([["state:other", "existing data"]]);
    const env = { TRACKER_DATA: {
      get: async key => records.get(key) ?? null,
      put: async (key, value) => records.set(key, value)
    } };
    globalThis.fetch = await mockWorkerClient(server, worker, env);
    const key = crypto.getRandomValues(new Uint8Array(32));
    const input = {
      apiBase: "http://127.0.0.1:8787", childId: "new-child", familyGroupId: "family",
      encryptionKey: key, userId: "user", deviceId: "device"
    };
    await initializeNewChildTracker(input);
    const saved = JSON.parse(records.get("state:new-child"));
    assert.equal(saved.meta.childId, "new-child");
    assert.equal(saved.meta.familyGroupId, "family");
    assert.equal(saved.sportsClasses, undefined);
    assert.deepEqual(await decryptPayload(saved.payload, key), {
      sportsClasses: [], behaviourLogs: [], achievements: [],
      rewards: [{
        id: "pocket-money", name: "Pocket Money", category: "Pocket Money",
        emoji: "💷", cost: 5, amount: 1, type: "pocketMoney", repeatable: true
      }],
      routines: [], starBalance: 0, rewardLogs: [], sportsFeedback: [], bankAccounts: {}
    });
    assert.equal(records.get("state:other"), "existing data");
    const state = { activeChild: "new-child", encryptionKey: key };
    Object.assign(state, createSyncSlice(values => Object.assign(state, values), () => state));
    assert.equal(await state.loadFromKV("new-child"), true);
    assert.equal(state.loadedTrackerChildId, "new-child");
    assert.equal(state.starBalance, 0);
    assert.deepEqual(state.bankAccounts, {});
    await assert.rejects(initializeNewChildTracker(input), /already exists/);
    assert.deepEqual(JSON.parse(records.get("state:new-child")), saved);
  } finally {
    globalThis.fetch = previousFetch;
    await server.close();
  }
});

test("new child tracker creation reports failed checks and writes", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  const previousFetch = globalThis.fetch;
  try {
    const { initializeNewChildTracker } = await server.ssrLoadModule("/src/utils/newChildTracker.js");
    const { auth } = await server.ssrLoadModule("/src/hooks/firebaseConfig.js");
    auth.currentUser = { uid: "user", getIdToken: async () => "test-token" };
    const input = {
      apiBase: "http://127.0.0.1:8787", childId: "child", familyGroupId: "family",
      encryptionKey: crypto.getRandomValues(new Uint8Array(32))
    };
    let calls = 0;
    globalThis.fetch = async () => { calls++; return new Response("error", { status: 503 }); };
    await assert.rejects(initializeNewChildTracker(input), /check.*503/);
    assert.equal(calls, 1);
    globalThis.fetch = async (_url, options) => options?.method === "PUT"
      ? new Response("error", { status: 503 })
      : new Response("{}");
    await assert.rejects(initializeNewChildTracker(input), /create.*503/);
    globalThis.fetch = async () => { throw new TypeError("fetch failed"); };
    await assert.rejects(initializeNewChildTracker(input), /fetch failed/);
  } finally {
    globalThis.fetch = previousFetch;
    await server.close();
  }
});
