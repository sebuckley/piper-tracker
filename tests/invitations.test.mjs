import { test } from "node:test";
import assert from "node:assert/strict";
import { createInvitation, hashInvitationKey, INVITATION_LIFETIME_MS } from "../scripts/invitations.mjs";

test("invitations use independent secret keys and store only their hashes for 30 days", async () => {
  const documents = new Map();
  const db = { collection: name => {
    assert.equal(name, "registrationInvitations");
    return { doc: id => ({ create: async data => {
      assert.equal(documents.has(id), false);
      documents.set(id, data);
    } }) };
  } };
  const first = await createInvitation(db, 1000);
  const second = await createInvitation(db, 1000);
  assert.notEqual(first.key, second.key);
  assert.match(first.key, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(first.expiresAt, 1000 + INVITATION_LIFETIME_MS);
  assert.deepEqual(documents.get(hashInvitationKey(first.key)), {
    status: "available", createdAt: 1000, expiresAt: first.expiresAt
  });
  assert.equal(JSON.stringify([...documents]).includes(first.key), false);
});

test("invalid invitation input or failed writes are reported", async () => {
  assert.throws(() => hashInvitationKey("bad-key"), /Invalid invitation key/);
  await assert.rejects(createInvitation({}, -1), /Invalid invitation creation time/);
  const db = { collection: () => ({ doc: () => ({ create: async () => { throw new Error("unavailable"); } }) }) };
  await assert.rejects(createInvitation(db, 0), /unavailable/);
});
