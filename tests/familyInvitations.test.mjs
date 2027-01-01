import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { initializeApp as initializeAdmin, deleteApp as deleteAdmin } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from "firebase/auth";

test("family invitations preserve existing families and grant only intended memberships", async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:18080" ||
      process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:19099") {
    throw new Error("Run only against the isolated emulators.");
  }
  const projectId = "demo-piper-invitation";
  const suffix = `${process.pid}-${Date.now()}`;
  const admin = initializeAdmin({ projectId }, `family-admin-${suffix}`);
  const db = getFirestore(admin);
  const accounts = getAdminAuth(admin);
  const client = initializeApp({ projectId, apiKey: "emulator-test-key" }, `family-client-${suffix}`);
  const auth = getAuth(client);
  connectAuthEmulator(auth, "http://127.0.0.1:19099", { disableWarnings: true });
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  const env = {
    FIREBASE_PROJECT_ID: projectId, FIREBASE_WEB_API_KEY: "emulator-test-key",
    FIREBASE_EMULATOR_MODE: "true", FIRESTORE_EMULATOR_PORT: "18080", FIREBASE_AUTH_EMULATOR_PORT: "19099"
  };
  const uid = `owner-${suffix}`;
  const familyId = `family-${suffix}`;
  const otherId = `other-${suffix}`;
  const password = "example-password-123";
  const uids = [uid];
  const refs = [db.doc(`users/${uid}`), db.doc(`familyGroups/${familyId}`), db.doc(`familyGroups/${otherId}`)];
  const email = name => `${name}-${suffix}@example.test`;
  try {
    await accounts.createUser({ uid, email: email("owner"), password, emailVerified: true });
    await db.doc(`users/${uid}`).set({ uid, email: email("owner"), familyGroupId: familyId, role: "owner", Admin: "user" });
    await db.doc(`familyGroups/${familyId}`).set({
      name: "Family", encryptionKey: "key", members: [{ uid, email: email("owner"), role: "owner" }]
    });
    await db.doc(`familyGroups/${otherId}`).set({ name: "Other", members: [] });
    const token = async address => (await signInWithEmailAndPassword(auth, address, password)).user.getIdToken();
    const ownerToken = await token(email("owner"));
    const { default: worker } = await server.ssrLoadModule("/worker/piper-worker.js");
    const send = (operation, body, bearer) => worker.fetch(new Request(`http://127.0.0.1:8787/api/family/${operation}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
      body: JSON.stringify(body)
    }), env);
    const invite = async (address, role = "editor", extra = {}) => {
      const response = await send("create-invitation", { email: address, role, ...extra }, ownerToken);
      assert.equal(response.status, 200);
      const result = await response.json();
      const hash = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(result.key))).toString("hex");
      refs.push(db.doc(`familyInvitations/${hash}`));
      return { ...result, hash };
    };

    assert.equal((await send("create-invitation", { email: email("x"), role: "editor" })).status, 401);
    const existingUid = `existing-${suffix}`;
    uids.push(existingUid);
    await accounts.createUser({ uid: existingUid, email: email("existing"), password, emailVerified: true });
    const existingToken = await token(email("existing"));
    assert.equal((await send("create-invitation", { email: email("x"), role: "editor" }, existingToken)).status, 403);
    const first = await invite(email("existing"), "editor", { relationship: "Grandparent", knownAs: " Nana " });
    assert.equal((await send("create-invitation", { email: email("bad"), role: "editor", relationship: "Overlord" }, ownerToken)).status, 400);
    const listing = await (await send("list-invitations", {}, ownerToken)).json();
    assert.ok(listing.invitations.some(item => item.id === first.hash));
    assert.equal((await send("accept-invitation", { key: first.key }, ownerToken)).status, 403);
    const results = await Promise.all([
      send("accept-invitation", { key: first.key }, existingToken),
      send("accept-invitation", { key: first.key }, existingToken)
    ]);
    assert.equal(results.filter(result => result.status === 200).length, 1);
    refs.push(db.doc(`users/${existingUid}`));
    assert.equal((await db.doc(`users/${existingUid}`).get()).data().familyGroupId, familyId);
    assert.equal((await db.doc(`familyGroups/${familyId}`).get()).data().members.filter(m => m.uid === existingUid).length, 1);
    const joined = (await db.doc(`familyGroups/${familyId}`).get()).data().members.find(m => m.uid === existingUid);
    assert.equal(joined.relationshipRole, "Grandparent");
    assert.equal(joined.knownAs, "Nana");
    assert.equal((await send("update-my-relationship", { relationship: "Aunt", knownAs: "Auntie Sarah" }, existingToken)).status, 200);
    const updatedMember = (await db.doc(`familyGroups/${familyId}`).get()).data().members.find(m => m.uid === existingUid);
    assert.deepEqual([updatedMember.role, updatedMember.relationshipRole, updatedMember.knownAs], ["editor", "Aunt", "Auntie Sarah"]);
    assert.equal((await send("update-my-relationship", { relationship: "Overlord" }, existingToken)).status, 400);
    assert.equal((await send("update-my-relationship", { relationship: "Dad" })).status, 401);
    assert.equal((await send("accept-invitation", { key: first.key }, existingToken)).status, 200);

    const otherUid = `other-user-${suffix}`;
    uids.push(otherUid);
    refs.push(db.doc(`users/${otherUid}`));
    await accounts.createUser({ uid: otherUid, email: email("other"), password, emailVerified: true });
    await db.doc(`users/${otherUid}`).set({ uid: otherUid, familyGroupId: otherId, role: "owner" });
    const otherToken = await token(email("other"));
    const conflict = await invite(email("other"));
    assert.equal((await send("accept-invitation", { key: conflict.key }, otherToken)).status, 409);
    assert.equal((await db.doc(`users/${otherUid}`).get()).data().familyGroupId, otherId);

    const revoked = await invite(email("revoked"));
    assert.equal((await send("revoke-invitation", { id: revoked.hash }, ownerToken)).status, 200);
    assert.equal((await send("register", { key: revoked.key, email: email("revoked"), firstName: "A", lastName: "B", password })).status, 400);
    const expired = await invite(email("expired"));
    await db.doc(`familyInvitations/${expired.hash}`).update({ expiresAt: Date.now() - 1 });
    assert.equal((await send("register", { key: expired.key, email: email("expired"), firstName: "A", lastName: "B", password })).status, 400);

    const beforeFamilies = (await db.collection("familyGroups").get()).size;
    const fresh = await invite(email("new"), "viewer");
    const signup = await send("register", { key: fresh.key, email: email("new"), firstName: "New", lastName: "Member", password });
    assert.equal(signup.status, 200);
    const reserved = (await db.doc(`familyInvitations/${fresh.hash}`).get()).data();
    uids.push(reserved.reservedUid);
    refs.push(db.doc(`users/${reserved.reservedUid}`));
    assert.equal((await db.doc(`users/${reserved.reservedUid}`).get()).exists, false);
    assert.equal((await send("accept-invitation", { key: fresh.key }, await token(email("new")))).status, 403);
    await accounts.updateUser(reserved.reservedUid, { emailVerified: true });
    const newToken = await token(email("new"));
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      if (String(url).endsWith("/documents:commit") &&
          JSON.parse(options.body).writes.some(write => write.update?.name.endsWith(`/users/${reserved.reservedUid}`))) {
        return new Response("", { status: 503 });
      }
      return originalFetch(url, options);
    };
    try {
      assert.equal((await send("accept-invitation", { key: fresh.key }, newToken)).status, 503);
    } finally {
      globalThis.fetch = originalFetch;
    }
    assert.equal((await db.doc(`users/${reserved.reservedUid}`).get()).exists, false);
    assert.equal((await db.doc(`familyInvitations/${fresh.hash}`).get()).data().status, "reserved");
    assert.equal((await send("accept-invitation", { key: fresh.key }, newToken)).status, 200);
    assert.equal((await db.doc(`users/${reserved.reservedUid}`).get()).data().role, "viewer");
    assert.equal((await db.collection("familyGroups").get()).size, beforeFamilies);

    assert.equal((await send("change-member", { uid, role: "remove" }, ownerToken)).status, 409);
    assert.equal((await send("change-member", { uid: existingUid, role: "viewer" }, ownerToken)).status, 200);
    assert.equal((await db.doc(`users/${existingUid}`).get()).data().role, "viewer");
    assert.equal((await send("change-member", { uid: existingUid, role: "remove" }, ownerToken)).status, 200);
    assert.equal((await db.doc(`users/${existingUid}`).get()).data().familyGroupId, null);
    assert.equal((await db.doc(`familyGroups/${familyId}`).get()).data().members.some(m => m.uid === existingUid), false);
    assert.equal((await send("accept-invitation", { key: first.key }, existingToken)).status, 409);
  } finally {
    for (const ref of refs) await ref.delete();
    for (const id of uids) await accounts.deleteUser(id);
    await server.close();
    await deleteApp(client);
    await deleteAdmin(admin);
  }
});
