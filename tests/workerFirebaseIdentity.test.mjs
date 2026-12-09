import { test } from "node:test";
import assert from "node:assert/strict";
import { authenticateFirebase, readTrackerOwner } from "../worker/firebaseIdentity.js";

const env = { FIREBASE_PROJECT_ID: "test-project", FIREBASE_WEB_API_KEY: "test-key" };
const request = new Request("https://worker.example/api/templates", {
  headers: { Authorization: "Bearer token" }
});

test("identity is obtained from Firebase, not client-supplied user IDs", async () => {
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, options });
    if (url.startsWith("https://identitytoolkit.googleapis.com/")) {
      assert.deepEqual(JSON.parse(options.body), { idToken: "token" });
      return Response.json({ users: [{ localId: "verified-user" }] });
    }
    assert.match(url, /\/documents\/users\/verified-user$/);
    assert.equal(options.headers.Authorization, "Bearer token");
    return Response.json({ fields: {
      familyGroupId: { stringValue: "family-a" }, role: { stringValue: "owner" },
      Admin: { stringValue: "Super_admin" }
    } });
  };
  const principal = await authenticateFirebase(request, env, fetcher);
  assert.deepEqual(principal, {
    uid: "verified-user", familyId: "family-a", role: "owner", admin: "Super_admin", token: "token", firestorePort: null
  });
  assert.equal(calls.length, 2);
  const familyId = await readTrackerOwner(principal, "child-a", env, async (url, options) => {
    assert.match(url, /\/documents\/trackerOwners\/child-a$/);
    assert.equal(options.headers.Authorization, "Bearer token");
    return Response.json({ fields: { familyGroupId: { stringValue: "family-a" } } });
  });
  assert.equal(familyId, "family-a");
});

test("invalid identity, missing ownership and unavailable services fail closed", async () => {
  await assert.rejects(authenticateFirebase(new Request("https://worker.example"), env), error => error.status === 401);
  await assert.rejects(authenticateFirebase(request, {}, async () => {}), error => error.status === 503);
  await assert.rejects(authenticateFirebase(request, env, async () => new Response("", { status: 400 })), error => error.status === 401);
  await assert.rejects(authenticateFirebase(request, env, async () => Response.json({ users: [{ localId: "u", disabled: true }] })), error => error.status === 401);
  await assert.rejects(authenticateFirebase(request, env, async () => { throw new Error("offline"); }), error => error.status === 503);
  await assert.rejects(readTrackerOwner({ token: "token" }, "child", env,
    async () => new Response("", { status: 403 })), error => error.status === 403);
  await assert.rejects(readTrackerOwner({ token: "token" }, "child", env,
    async () => new Response("", { status: 404 })), error => error.status === 403);
  await assert.rejects(readTrackerOwner({ token: "token" }, "child", env,
    async () => Response.json({ fields: {} })), error => error.status === 403);
  await assert.rejects(authenticateFirebase(request, {
    ...env, FIREBASE_EMULATOR_MODE: "true", FIREBASE_PROJECT_ID: "demo-test"
  }, async () => { throw new Error("Should not be called"); }), error => error.status === 503);
});
