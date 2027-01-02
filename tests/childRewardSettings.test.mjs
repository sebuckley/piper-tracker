import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";

let server;
let createChildrenSlice;
let state;

before(async () => {
  globalThis.__childSettingListeners = [];
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true },
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: "mock-child-settings-firestore",
      enforce: "pre",
      transform(code, id) {
        const path = id.replaceAll("\\", "/");
        if (!path.endsWith("/src/store/slices/childSlice.js")) return;
        return code
          .replace('from "firebase/firestore"', 'from "virtual:child-firestore"')
          .replace('from "../../hooks/firebaseConfig"', 'from "virtual:child-config"');
      },
      resolveId(source) {
        if (source === "virtual:child-firestore") return "\0child-firestore";
        if (source === "virtual:child-config") return "\0child-config";
      },
      load(id) {
        if (id === "\0child-config") return "export const db = {};";
        if (id !== "\0child-firestore") return;
        return `
          export const collection = (...args) => args;
          export const doc = (...args) => args;
          export const getDocs = async () => ({ docs: [] });
          export const updateDoc = async () => {};
          export const setDoc = async () => {};
          export const deleteDoc = async () => {};
          export const onSnapshot = (_ref, next) => {
            let active = true;
            const listener = {
              next: (data) => active && next({
                exists: () => true,
                data: () => data
              }),
              unsubscribe: () => {
                active = false;
                listener.cleaned = true;
              },
              cleaned: false
            };
            globalThis.__childSettingListeners.push(listener);
            return listener.unsubscribe;
          };
        `;
      },
    }],
  });
  ({ createChildrenSlice } = await server.ssrLoadModule(
    "/src/store/slices/childSlice.js"
  ));
  const get = () => state;
  const set = (update) => {
    state = { ...state, ...(typeof update === "function" ? update(state) : update) };
  };
  state = {
    ...createChildrenSlice(set, get),
    familyGroupId: "family-1",
    activeChild: "child-1",
    children: [
      { id: "child-1", name: "First", allowRewardRequests: true, unsaved: "keep" },
      { id: "child-2", name: "Second", allowRewardRequests: true },
    ],
  };
});

after(async () => {
  await server.close();
  delete globalThis.__childSettingListeners;
});

test("all three parent locations use the shared reward request setting control", async () => {
  const locations = await Promise.all([
    readFile(new URL("../src/components/settings/ChildManagerCard.jsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/Rewards.jsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/settings/RewardSettings.jsx", import.meta.url), "utf8"),
  ]);
  for (const source of locations) {
    assert.match(source, /RewardRequestToggle/);
  }
});

test("active-child listener merges only reward settings and cleans up on switch", () => {
  const cleanupFirst = state.watchActiveChildSettings();
  assert.equal(globalThis.__childSettingListeners.length, 1);
  globalThis.__childSettingListeners[0].next({
    allowRewardRequests: false,
    name: "Remote replacement that must not overwrite local child state",
  });
  assert.equal(state.children[0].allowRewardRequests, false);
  assert.equal(state.children[0].name, "First");
  assert.equal(state.children[0].unsaved, "keep");

  state.activeChild = "child-2";
  const cleanupSecond = state.watchActiveChildSettings();
  assert.equal(globalThis.__childSettingListeners[0].cleaned, true);
  assert.equal(globalThis.__childSettingListeners.length, 2);
  globalThis.__childSettingListeners[1].next({
    allowRewardRequests: false,
  });
  assert.equal(state.children[1].allowRewardRequests, false);
  assert.equal(state.children[0].allowRewardRequests, false);

  cleanupFirst();
  assert.equal(globalThis.__childSettingListeners[0].cleaned, true);
  cleanupSecond();
  assert.equal(globalThis.__childSettingListeners[1].cleaned, true);
});

test("same setting listener is replaced rather than duplicated", () => {
  state.activeChild = "child-1";
  const first = state.watchActiveChildSettings();
  const before = globalThis.__childSettingListeners.length;
  const second = state.watchActiveChildSettings();
  assert.equal(globalThis.__childSettingListeners.length, before + 1);
  assert.equal(globalThis.__childSettingListeners.at(-2).cleaned, true);
  first();
  second();
});
