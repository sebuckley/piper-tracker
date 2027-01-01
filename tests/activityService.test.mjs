import { test } from "node:test";
import assert from "node:assert/strict";
import { activityService } from "../worker/activityService.js";

const principal = {
  uid: "user-1",
  familyId: "family-1",
  role: "owner",
  admin: "user",
};

test("heartbeat records activity for the authenticated user", async () => {
  const originalFetch = globalThis.fetch;
  const writes = [];
  globalThis.fetch = async (url, options = {}) => {
    const target = String(url);
    if (target.includes(":beginTransaction")) return Response.json({ transaction: "tx" });
    if (target.includes(":batchGet")) {
      return Response.json([{
        found: {
          name: JSON.parse(options.body).documents[0],
          fields: { uid: { stringValue: "user-1" } }
        }
      }]);
    }
    if (target.includes(":commit")) {
      writes.push(JSON.parse(options.body));
      return Response.json({});
    }
    if (target.includes(":rollback")) return Response.json({});
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const response = await activityService(
      new Request("https://worker.test/api/activity/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId: "device-1", appVersion: "1.2.3" }),
      }),
      {
        FIREBASE_EMULATOR_MODE: "true",
        FIREBASE_PROJECT_ID: "demo-piper-activity",
      },
      principal,
      "/api/activity/heartbeat"
    );
    assert.equal(response.status, 200);
    assert.equal((await response.json()).ok, true);
    assert.equal(writes.length, 1);
    const fields = writes[0].writes[0].update.fields;
    assert.equal(fields.lastActiveDeviceId.stringValue, "device-1");
    assert.equal(fields.lastActiveAppVersion.stringValue, "1.2.3");
    assert.ok(Number(fields.lastActiveAt.integerValue) > 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("heartbeat rejects invalid client metadata", async () => {
  const response = await activityService(
    new Request("https://worker.test/api/activity/heartbeat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId: "", appVersion: "" }),
    }),
    {
      FIREBASE_EMULATOR_MODE: "true",
      FIREBASE_PROJECT_ID: "demo-piper-activity",
    },
    principal,
    "/api/activity/heartbeat"
  );
  assert.equal(response.status, 400);
});

test("super admin user list exposes only activity-safe profile fields", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes(":beginTransaction")) {
      return Response.json({ transaction: "tx" });
    }
    if (String(url).includes(":runQuery")) {
      return Response.json([{
        document: {
          name: "projects/demo-piper-activity/databases/(default)/documents/users/user-1",
          fields: {
            email: { stringValue: "person@example.test" },
            name: { stringValue: "Person" },
            familyGroupId: { stringValue: "family-1" },
            role: { stringValue: "owner" },
            betaTester: { booleanValue: true },
            lastActiveAt: { integerValue: "1000" },
            lastActiveDeviceId: { stringValue: "device-1" },
            lastActiveAppVersion: { stringValue: "1.2.3" },
            encryptionKey: { stringValue: "must-not-be-returned" },
          },
        },
      }]);
    }
    if (String(url).includes(":commit")) return Response.json({});
    if (String(url).includes(":rollback")) return Response.json({});
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const response = await activityService(
      new Request("https://worker.test/api/admin/users"),
      {
        FIREBASE_EMULATOR_MODE: "true",
        FIREBASE_PROJECT_ID: "demo-piper-activity",
      },
      { ...principal, admin: "Super_admin" },
      "/api/admin/users"
    );
    assert.equal(response.status, 200);
    const users = await response.json();
    assert.equal(users[0].lastActiveAt, 1000);
    assert.equal(users[0].betaTester, true);
    assert.equal("encryptionKey" in users[0], false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
