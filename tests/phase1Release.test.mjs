import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";

let server;
let useAppStore;

const dateKey = () => {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  ({ useAppStore } = await server.ssrLoadModule("/src/store/useAppStore.js"));
});

after(async () => {
  await server.close();
});

beforeEach(() => {
  useAppStore.setState({
    activeChild: "child-1",
    effectiveRole: "owner",
    user: { uid: "owner-1", email: "owner@example.test" },
    deviceId: "device-1",
    chores: [],
    choreRecords: [],
    starBalance: 0,
    bankAccounts: {
      "account-1": {
        id: "account-1",
        name: "Current",
        type: "current",
        currency: "GBP",
        balance: 20,
        transactions: [],
        goals: [],
      },
    },
    saveToKV: async () => true,
  });
});

test("approved star chores award once while money chores only calculate earnings", () => {
  const starChore = useAppStore.getState().createChore({
    title: "Tidy room",
    frequency: "once",
    dueDate: dateKey(),
    approvalRequired: true,
    rewardType: "stars",
    rewardAmount: 2,
  });
  const moneyChore = useAppStore.getState().createChore({
    title: "Empty dishwasher",
    frequency: "once",
    dueDate: dateKey(),
    approvalRequired: false,
    rewardType: "money",
    rewardAmount: 1.5,
  });

  assert.equal(useAppStore.getState().completeChore(starChore.chore.id).record.status, "pending");
  assert.equal(useAppStore.getState().starBalance, 0);
  assert.equal(useAppStore.getState().approveChore(starChore.chore.id).ok, true);
  assert.equal(useAppStore.getState().starBalance, 2);
  assert.equal(useAppStore.getState().approveChore(starChore.chore.id).ok, false);
  assert.equal(useAppStore.getState().starBalance, 2);

  useAppStore.getState().completeChore(moneyChore.chore.id);
  const earnings = useAppStore.getState().getChoreEarnings();
  assert.equal(earnings.totalEarned, 1.5);
  assert.equal(earnings.totalPaid, 0);
  assert.equal(useAppStore.getState().bankAccounts["account-1"].balance, 20);
});

test("savings allocation and release preserve the real account balance", () => {
  const created = useAppStore.getState().createSavingsGoal("account-1", {
    name: "Bike",
    targetAmount: 50,
  });
  assert.equal(created.ok, true);
  assert.equal(useAppStore.getState().allocateToGoal("account-1", created.goal.id, 8).ok, true);
  assert.equal(useAppStore.getState().bankAccounts["account-1"].balance, 20);
  assert.equal(useAppStore.getState().bankAccounts["account-1"].goals[0].savedAmount, 8);
  assert.equal(useAppStore.getState().releaseFromGoal("account-1", created.goal.id, 3).ok, true);
  assert.equal(useAppStore.getState().bankAccounts["account-1"].balance, 20);
  assert.equal(useAppStore.getState().bankAccounts["account-1"].goals[0].savedAmount, 5);
});

test("marketplace source is preserved but not initialized or routed", async () => {
  const app = await readFile(new URL("../src/App.jsx", import.meta.url), "utf8");
  const store = await readFile(new URL("../src/store/useAppStore.js", import.meta.url), "utf8");

  assert.doesNotMatch(app, /createMarketplaceSlice|components\/marketplace|path="\/marketplace"/);
  assert.doesNotMatch(store, /createMarketplaceSlice/);
  assert.doesNotReject(readFile(new URL("../src/components/marketplace/Marketplace.jsx", import.meta.url)));
});
