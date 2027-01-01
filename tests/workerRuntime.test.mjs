import { test } from "node:test";
import assert from "node:assert/strict";
import { initializeApp as initializeAdmin, deleteApp as deleteAdmin } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from "firebase/auth";

test("local Cloudflare Worker enforces real Firebase emulator identities", async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:18080" ||
      process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:19099") {
    throw new Error("Run only against the isolated emulators.");
  }
  const projectId = "demo-piper-invitation";
  const uid = `runtime-${process.pid}`;
  const familyId = `runtime-family-${process.pid}`;
  const childId = `runtime-child-${process.pid}`;
  const admin = initializeAdmin({ projectId }, uid);
  const db = getFirestore(admin);
  const account = getAdminAuth(admin);
  const client = initializeApp({ projectId, apiKey: "emulator-test-key" }, uid);
  const auth = getAuth(client);
  connectAuthEmulator(auth, "http://127.0.0.1:19099", { disableWarnings: true });
  const profile = db.collection("users").doc(uid);
  const owner = db.collection("trackerOwners").doc(childId);
  let token;
  try {
    await account.createUser({ uid, email: `${uid}@example.test`, password: "example-password-123" });
    await profile.set({ familyGroupId: familyId, role: "owner", Admin: "user" });
    await owner.set({ familyGroupId: familyId });
    token = await (await signInWithEmailAndPassword(auth, `${uid}@example.test`, "example-password-123")).user.getIdToken();
    const url = `http://127.0.0.1:18787/api/state/${childId}`;
    const headers = { Authorization: `Bearer ${token}` };
    assert.equal((await fetch(url)).status, 401);
    assert.equal((await fetch(url, { method: "PUT", headers, body: "saved" })).status, 200);
    assert.equal(await (await fetch(url, { headers })).text(), "saved");
    await profile.update({ role: "viewer" });
    assert.equal((await fetch(url, { method: "PUT", headers, body: "overwrite" })).status, 403);
    assert.equal(await (await fetch(url, { headers })).text(), "saved");
    await profile.update({ role: "owner", familyGroupId: "another-family" });
    assert.equal((await fetch(url, { headers })).status, 403);
    await profile.update({ familyGroupId: familyId });
    assert.equal((await fetch("http://127.0.0.1:18787/api/admin/storage", { headers })).status, 403);
    assert.equal((await fetch(url, { method: "DELETE", headers })).status, 200);
  } finally {
    await owner.delete();
    await profile.delete();
    await account.deleteUser(uid);
    await deleteApp(client);
    await deleteAdmin(admin);
  }
});
