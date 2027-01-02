import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

let server;
let createRewardsSlice;
let state;

before(async () => {
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true },
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: "mock-reward-firestore",
      enforce: "pre",
      transform(code, id) {
        const path = id.replaceAll("\\", "/");
        if (!path.endsWith("/src/store/slices/rewardsSlice.js")) return;
        return code
          .replace('from "firebase/firestore"', 'from "virtual:reward-firestore"')
          .replace('from "../../hooks/firebaseConfig"', 'from "virtual:reward-config"');
      },
      resolveId(source) {
        if (source === "virtual:reward-firestore") return "\0reward-firestore";
        if (source === "virtual:reward-config") return "\0reward-config";
      },
      load(id) {
        if (id === "\0reward-config") return "export const db = {};";
        if (id === "\0reward-firestore") {
          return `
            export const collection = (...args) => args;
            export const doc = (...args) => args;
            export const onSnapshot = () => () => {};
            export const getDoc = async () => ({
              exists: () => Boolean(globalThis.__rewardChildSetting),
              data: () => globalThis.__rewardChildSetting
            });
            export const runTransaction = async (_db, callback) => {
              if (globalThis.__rewardTransactionError) {
                throw globalThis.__rewardTransactionError;
              }
              const record = globalThis.__rewardTransactionRecord;
              const operations = [];
              const transaction = {
                get: async () => ({
                  exists: () => Boolean(record),
                  data: () => record
                }),
                set: (ref, value) => operations.push({ type: "set", ref, value }),
                delete: (ref) => operations.push({ type: "delete", ref })
              };
              const result = await callback(transaction);
              globalThis.__rewardTransactionOperations = operations;
              globalThis.__rewardTransactionRecord = operations.find(
                operation => operation.type === "set" &&
                  operation.value?.status !== "declined"
              )?.value || null;
              return result;
            };
          `;
        }
      },
    }],
  });
  ({ createRewardsSlice } = await server.ssrLoadModule(
    "/src/store/slices/rewardsSlice.js"
  ));
});

after(async () => {
  await server.close();
  delete globalThis.__rewardTransactionRecord;
  delete globalThis.__rewardTransactionOperations;
  delete globalThis.__rewardChildSetting;
  delete globalThis.__rewardTransactionError;
});

beforeEach(() => {
  globalThis.__rewardTransactionRecord = null;
  globalThis.__rewardTransactionOperations = [];
  globalThis.__rewardChildSetting = null;
  globalThis.__rewardTransactionError = null;
  const base = {
    activeChild: "child-1",
    familyGroupId: "family-1",
    children: [{ id: "child-1", allowRewardRequests: true }],
    user: { email: "child@example.test" },
    userProfile: { uid: "child-1", email: "child@example.test" },
    deviceId: "device-1",
    rewards: [{
      id: "reward-1",
      name: "Trip",
      category: "Treat",
      emoji: "🎁",
      cost: 5,
      repeatable: true,
      redeemed: false,
    }],
    rewardRequests: [],
    rewardRequestHistory: [],
    rewardLogs: [],
    rewardRequestError: null,
    rewardRequestInFlight: null,
    starBalance: 5,
    bankAccounts: {},
    saveToKV: async () => true,
    addCredit: () => {},
    isViewer: () => true,
  };
  const get = () => state;
  const set = (update) => {
    state = { ...state, ...(typeof update === "function" ? update(state) : update) };
  };
  state = { ...createRewardsSlice(set, get), ...base };
});

test("insufficient Stars and pending reservations prevent reward requests", async () => {
  state.starBalance = 4;
  assert.equal(await state.requestReward("reward-1"), false);
  assert.match(state.rewardRequestError, /1 more Stars/);

  state.starBalance = 5;
  state.rewardRequests = [{ id: "reward-1", rewardId: "reward-1", cost: 5 }];
  assert.equal(await state.requestReward("reward-1"), false);
  assert.match(state.rewardRequestError, /already waiting/);
});

test("exact Stars balance can request once and rapid repeats are blocked", async () => {
  assert.equal(await state.requestReward("reward-1"), true);
  assert.equal(
    globalThis.__rewardTransactionOperations.some(
      (operation) => operation.type === "set"
    ),
    true
  );
  globalThis.__rewardTransactionRecord = {
    rewardId: "reward-1",
    cost: 5,
  };
  assert.equal(await state.requestReward("reward-1"), false);
  assert.match(state.rewardRequestError, /already/);
});

test("per-child request pause is enforced by the request action", async () => {
  state.children = [{ id: "child-1", allowRewardRequests: false }];
  assert.equal(await state.requestReward("reward-1"), false);
  assert.match(state.rewardRequestError, /paused/);
});

test("rejection preserves history and optional reason", async () => {
  globalThis.__rewardTransactionRecord = {
    rewardId: "reward-1",
    name: "Trip",
    emoji: "🎁",
    cost: 5,
  };
  state.isViewer = () => false;
  assert.equal(
    await state.denyRewardRequest("reward-1", "Please save 2 more Stars first."),
    true
  );
  const saved = globalThis.__rewardTransactionOperations.find(
    operation =>
      operation.type === "set" &&
      operation.value.status === "declined"
  );
  assert.equal(saved.value.reason, "Please save 2 more Stars first.");
  assert.equal(saved.value.status, "declined");
});

test("children cannot redeem or deny rewards directly", async () => {
  assert.equal(state.redeemReward("reward-1").ok, false);
  assert.equal(await state.denyRewardRequest("reward-1"), false);
  assert.equal(state.starBalance, 5);
});

test("parent approval honours Stars reserved by other pending requests", () => {
  state.isViewer = () => false;
  state.rewardRequests = [
    { id: "reward-1", rewardId: "reward-1", cost: 5 },
    { id: "reward-2", rewardId: "reward-2", cost: 5 },
  ];
  assert.equal(
    state.redeemReward("reward-1").ok,
    false
  );
  assert.equal(state.starBalance, 5);

  state.rewardRequests = [
    { id: "reward-1", rewardId: "reward-1", cost: 5 },
  ];
  assert.equal(state.redeemReward("reward-1").ok, true);
  assert.equal(state.starBalance, 0);
});

test("stale child UI refreshes to paused after server rejection", async () => {
  globalThis.__rewardChildSetting = { allowRewardRequests: false };
  const error = new Error("permission denied");
  error.code = "permission-denied";
  globalThis.__rewardTransactionError = error;
  state.children = [{ id: "child-1", allowRewardRequests: true }];

  assert.equal(await state.requestReward("reward-1"), false);
  assert.equal(state.children[0].allowRewardRequests, false);
  assert.match(state.rewardRequestError, /paused by your parent/);
});
