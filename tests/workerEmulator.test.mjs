import { test } from "node:test";
import assert from "node:assert/strict";
import { initializeApp as initializeAdmin, deleteApp as deleteAdmin } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { createServer } from "vite";
import { prepareTrackerOwnership, applyTrackerOwnership } from "../scripts/trackerOwnership.mjs";

test("Worker verifies emulator identities, family isolation, and trusted ownership migration", async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:18080" ||
      process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:19099") {
    throw new Error("Run with isolated Firebase emulators on ports 18080 and 19099.");
  }
  const projectId = "demo-piper-invitation";
  const admin = initializeAdmin({ projectId }, `worker-admin-${process.pid}`);
  const db = getFirestore(admin);
  const adminAuth = getAdminAuth(admin);
  const client = initializeApp({ projectId, apiKey: "emulator-test-key" }, `worker-client-${process.pid}`);
  const auth = getAuth(client);
  connectAuthEmulator(auth, "http://127.0.0.1:19099", { disableWarnings: true });
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  const uid = `worker-test-${process.pid}`;
  const family = `worker-family-${process.pid}`;
  const child = `worker-child-${process.pid}`;
  const refs = [
    db.collection("users").doc(uid),
    db.collection("familyGroups").doc(family),
    db.collection("familyGroups").doc(family).collection("children").doc(child),
    db.collection("trackerOwners").doc(child)
  ];
  try {
    await adminAuth.createUser({ uid, email: `${uid}@example.test`, password: "example-password-123" });
    await refs[0].set({ familyGroupId: family, role: "owner", Admin: "user" });
    await refs[1].set({ name: "test" });
    await refs[2].set({ firstName: "test" });
    const manifest = { projectId, stateKeys: [`state:${child}`], mappings: [{ childId: child, familyGroupId: family }] };
    const mappings = await prepareTrackerOwnership(db, manifest, projectId);
    await applyTrackerOwnership(db, mappings);
    await applyTrackerOwnership(db, mappings);
    await assert.rejects(prepareTrackerOwnership(db, { ...manifest, stateKeys: [] }, projectId), /unlisted/);
    await assert.rejects(prepareTrackerOwnership(db, {
      ...manifest, mappings: [{ childId: child, familyGroupId: "other" }]
    }, projectId), /does not match/);
    const { default: worker } = await server.ssrLoadModule("/worker/piper-worker.js");
    const values = new Map([[`state:${child}`, "saved"]]);
    const env = {
      FIREBASE_PROJECT_ID: projectId, FIREBASE_WEB_API_KEY: "emulator-test-key", FIREBASE_EMULATOR_MODE: "true",
      FIRESTORE_EMULATOR_PORT: "18080", FIREBASE_AUTH_EMULATOR_PORT: "19099",
      TRACKER_DATA: { get: async key => values.get(key) ?? null }
    };
    const credential = await signInWithEmailAndPassword(auth, `${uid}@example.test`, "example-password-123");
    const token = await credential.user.getIdToken();
    const request = new Request(`http://127.0.0.1:8787/api/state/${child}`, { headers: { Authorization: `Bearer ${token}` } });
    const response = await worker.fetch(request, env);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "saved");
    await refs[0].update({ familyGroupId: "other" });
    assert.equal((await worker.fetch(request, env)).status, 403);
    await refs[0].update({ familyGroupId: family });
    await refs[3].update({ familyGroupId: "other" });
    await assert.rejects(applyTrackerOwnership(db, mappings), /Conflicting/);
  } finally {
    await adminAuth.deleteUser(uid);
    for (const ref of refs.reverse()) await ref.delete();
    await server.close();
    await deleteApp(client);
    await deleteAdmin(admin);
  }
});
