import { test } from "node:test";
import assert from "node:assert/strict";
import { provisionFamily } from "../scripts/provisionFamilyCore.mjs";

function fakeServices({ existingProfile = false, failWrite = false } = {}) {
  const writes = [];
  const authCalls = [];
  const userRef = { id: "uid-1" };
  const groupRef = { id: "family-1" };
  const auth = {
    createUser: async options => {
      authCalls.push(options);
      return { uid: "uid-1", email: options.email };
    }
  };
  const db = {
    collection: name => ({ doc: () => name === "users" ? userRef : groupRef }),
    runTransaction: async callback => {
      if (failWrite) throw new Error("Firestore unavailable");
      await callback({
        get: async () => ({ exists: () => existingProfile }),
        set: (ref, value) => writes.push({ ref, value })
      });
    }
  };
  return { auth, db, authCalls, writes };
}

test("manual provisioning creates a user and atomic family records without admin privileges", async () => {
  const services = fakeServices();
  const result = await provisionFamily({
    ...services, email: " TEST@example.test ", firstName: " Alex ",
    lastName: " Example ", familyName: " Example family "
  });
  assert.deepEqual(result, { uid: "uid-1", familyGroupId: "family-1" });
  assert.equal(services.authCalls[0].email, "test@example.test");
  assert.ok(services.authCalls[0].password.length >= 32);
  assert.equal(services.writes.length, 2);
  assert.equal(services.writes[0].value.members[0].role, "owner");
  assert.equal(Buffer.from(services.writes[0].value.encryptionKey, "base64").length, 32);
  assert.equal(services.writes[1].value.role, "owner");
  assert.equal(services.writes[1].value.Admin, "user");
  assert.equal(services.writes[1].value.familyGroupId, "family-1");
});

test("manual provisioning reports incomplete writes without overwriting existing profiles", async () => {
  for (const options of [{ existingProfile: true }, { failWrite: true }]) {
    const services = fakeServices(options);
    await assert.rejects(provisionFamily({
      ...services, email: "test@example.test", firstName: "Alex",
      lastName: "Example", familyName: "Example"
    }), /Account uid-1 was created, but family provisioning failed/);
    assert.equal(services.writes.length, 0);
  }
});

test("manual provisioning validates required data before creating an account", async () => {
  const services = fakeServices();
  await assert.rejects(provisionFamily({ ...services, email: "", firstName: "Alex", lastName: "Example", familyName: "Family" }), /required/);
  assert.equal(services.authCalls.length, 0);
});
