import { test } from "node:test";
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { repairLegacyChild } from "../scripts/repairLegacyChild.mjs";

test("legacy child repair is atomic and refuses changed or conflicting records", async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:18080") {
    throw new Error("Run only against the isolated Firestore emulator.");
  }
  const suffix = `${process.pid}-${Date.now()}`;
  const app = initializeApp({ projectId: "demo-piper-invitation" }, suffix);
  const db = getFirestore(app);
  const familyId = `family-${suffix}`;
  const oldChildId = `old-${suffix}`;
  const trackerChildId = `tracker-${suffix}`;
  const ownerUid = `owner-${suffix}`;
  const family = db.collection("familyGroups").doc(familyId);
  const original = family.collection("children").doc(oldChildId);
  const target = family.collection("children").doc(trackerChildId);
  const owner = db.collection("trackerOwners").doc(trackerChildId);
  const profile = db.collection("users").doc(ownerUid);
  const details = { familyId, oldChildId, trackerChildId, ownerUid };
  try {
    await family.create({ test: true });
    await profile.create({ familyGroupId: familyId, role: "owner" });
    await original.create({ id: trackerChildId, name: "test", extra: { preserved: true } });
    const initial = await original.get();
    await owner.create({ familyGroupId: "other-family" });
    await assert.rejects(repairLegacyChild(db, { ...details, expectedUpdateTime: initial.updateTime }), /different family/);
    assert.equal((await original.get()).exists, true);
    assert.equal((await target.get()).exists, false);
    await owner.delete();
    await original.update({ changed: true });
    await assert.rejects(repairLegacyChild(db, { ...details, expectedUpdateTime: initial.updateTime }), /changed/);
    const current = await original.get();
    const subdoc = original.collection("nested").doc("test");
    await subdoc.create({ test: true });
    await assert.rejects(repairLegacyChild(db, { ...details, expectedUpdateTime: current.updateTime }), /subcollections/);
    await subdoc.delete();
    await profile.set({ familyGroupId: familyId, Admin: "Super_admin" });
    await assert.rejects(repairLegacyChild(db, { ...details, expectedUpdateTime: current.updateTime }), /owner or family/);
    await family.update({ members: [{ uid: ownerUid, role: "owner" }] });
    await repairLegacyChild(db, { ...details, expectedUpdateTime: current.updateTime, initializeOwnerRole: true });
    assert.equal((await original.get()).exists, false);
    assert.deepEqual((await target.get()).data(), current.data());
    assert.equal((await owner.get()).data().familyGroupId, familyId);
    assert.equal((await profile.get()).data().role, "owner");
    assert.equal((await profile.get()).data().Admin, "Super_admin");
    await assert.rejects(repairLegacyChild(db, { ...details, expectedUpdateTime: current.updateTime }), /changed/);
  } finally {
    await original.delete();
    await target.delete();
    await owner.delete();
    await profile.delete();
    await family.delete();
    await deleteApp(app);
  }
});
