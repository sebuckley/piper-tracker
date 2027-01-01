import { test } from "node:test";
import assert from "node:assert/strict";
import { writeNewFamily } from "../src/utils/registrationRecords.js";
import { createServer } from "vite";

const userRef = { id: "user-1" };
const groupRef = { id: "family-1" };
const input = {
  userRef, groupRef, user: { uid: "user-1", email: "test@example.test" },
  firstName: "Alex", lastName: "Example", familyName: "Example family",
  encryptionKey: "test-key", createdAt: 123
};

test("registration creates a matching family and owner profile in the same transaction", async () => {
  const writes = [];
  await writeNewFamily({
    get: async ref => { assert.equal(ref, userRef); return { exists: () => false }; },
    set: (ref, value) => writes.push({ ref, value })
  }, input);
  assert.equal(writes.length, 2);
  assert.equal(writes[0].ref, groupRef);
  assert.equal(writes[0].value.encryptionKey, "test-key");
  assert.equal(writes[0].value.members[0].uid, "user-1");
  assert.equal(writes[0].value.members[0].role, "owner");
  assert.equal(writes[1].ref, userRef);
  assert.equal(writes[1].value.familyGroupId, groupRef.id);
  assert.equal(writes[1].value.role, "owner");
  assert.equal(writes[1].value.Admin, "user");
  assert.equal(writes[1].value.firstName, "Alex");
});

test("registration never overwrites an existing user", async () => {
  const writes = [];
  await assert.rejects(writeNewFamily({
    get: async () => ({ exists: () => true }),
    set: (...args) => writes.push(args)
  }, input), /already registered/);
  assert.deepEqual(writes, []);
});

test("registration is blocked when the emulator flag is absent", async () => {
  const previous = process.env.VITE_FIREBASE_EMULATORS;
  delete process.env.VITE_FIREBASE_EMULATORS;
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const { registerLocalFamily } = await server.ssrLoadModule("/src/utils/registration.js");
    await assert.rejects(registerLocalFamily(input), /only with the local Firebase emulators/);
  } finally {
    if (previous !== undefined) process.env.VITE_FIREBASE_EMULATORS = previous;
    await server.close();
  }
});
