import { test } from "node:test";
import assert from "node:assert/strict";
import { initializeApp as initializeAdmin, deleteApp as deleteAdmin } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from "firebase/auth";

test("local Worker D1 enforces authorization and conditional tracker writes", async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:18080" ||
      process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:19099") {
    throw new Error("Run only against the isolated emulators.");
  }
  const projectId = "demo-piper-invitation";
  const uid = `d1-runtime-${process.pid}`;
  const familyId = `d1-family-${process.pid}`;
  const childId = `d1-child-${process.pid}`;
  const admin = initializeAdmin({ projectId }, uid);
  const db = getFirestore(admin);
  const account = getAdminAuth(admin);
  const client = initializeApp({ projectId, apiKey: "emulator-test-key" }, uid);
  const auth = getAuth(client);
  connectAuthEmulator(auth, "http://127.0.0.1:19099", { disableWarnings: true });
  const profile = db.collection("users").doc(uid);
  const owner = db.collection("trackerOwners").doc(childId);
  try {
    await account.createUser({ uid, email: `${uid}@example.test`, password: "example-password-123" });
    await profile.set({ familyGroupId: familyId, role: "owner", Admin: "user" });
    await owner.set({ familyGroupId: familyId });
    const token = await (await signInWithEmailAndPassword(auth, `${uid}@example.test`, "example-password-123")).user.getIdToken();
    const url = `http://127.0.0.1:18788/api/state/${childId}`;
    const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
    const body = JSON.stringify({ payload: { iv: Array(12).fill(1), cipher: Array(16).fill(2) } });
    assert.equal((await fetch(url)).status, 401);
    const missing = await fetch(url, { headers });
    assert.equal(missing.headers.get("X-Tracker-Storage"), "d1");
    assert.deepEqual(await missing.json(), {});
    assert.equal((await fetch(url, { method: "PUT", headers, body })).status, 428);
    const created = await fetch(url, { method: "PUT", headers: { ...headers, "If-None-Match": "*" }, body });
    assert.equal(created.status, 200);
    const version = created.headers.get("X-Tracker-Revision");
    assert.ok(version);
    const writes = await Promise.all([1, 2].map(value => fetch(url, {
      method: "PUT", headers: { ...headers, "If-Match": version },
      body: JSON.stringify({ payload: { iv: Array(12).fill(1), cipher: Array(16).fill(value) } })
    })));
    assert.deepEqual(writes.map(response => response.status).sort(), [200, 409]);
    const saved = await fetch(url, { headers });
    const newest = saved.headers.get("X-Tracker-Revision");
    assert.notEqual(newest, version);
    await profile.update({ role: "viewer" });
    assert.equal((await fetch(url, { method: "DELETE", headers: { ...headers, "If-Match": newest } })).status, 403);
    await profile.update({ role: "owner", familyGroupId: "other-family" });
    assert.equal((await fetch(url, { headers })).status, 403);
    await profile.update({ familyGroupId: familyId });
    assert.equal((await fetch(url, { method: "DELETE", headers: { ...headers, "If-Match": newest } })).status, 200);
  } finally {
    await owner.delete();
    await profile.delete();
    await account.deleteUser(uid);
    await deleteApp(client);
    await deleteAdmin(admin);
  }
});
