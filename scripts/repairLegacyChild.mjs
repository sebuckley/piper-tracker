export async function repairLegacyChild(db, { familyId, oldChildId, trackerChildId, ownerUid, expectedUpdateTime, initializeOwnerRole = false }) {
  const validId = value => typeof value === "string" && /^[A-Za-z0-9_-]+$/.test(value);
  if (![familyId, oldChildId, trackerChildId, ownerUid].every(validId) ||
      oldChildId === trackerChildId || !expectedUpdateTime) {
    throw new Error("Invalid reviewed child repair details.");
  }
  const family = db.collection("familyGroups").doc(familyId);
  const original = family.collection("children").doc(oldChildId);
  const target = family.collection("children").doc(trackerChildId);
  const owner = db.collection("trackerOwners").doc(trackerChildId);
  const profile = db.collection("users").doc(ownerUid);
  if ((await original.listCollections()).length) {
    throw new Error("The original child has subcollections; manual migration is required.");
  }
  await db.runTransaction(async tx => {
    const [oldDoc, newDoc, ownerDoc, profileDoc, familyDoc] = await Promise.all([
      tx.get(original), tx.get(target), tx.get(owner), tx.get(profile), tx.get(family)
    ]);
    if (!oldDoc.exists || !oldDoc.updateTime.isEqual(expectedUpdateTime) ||
        oldDoc.data().id !== trackerChildId) {
      throw new Error("The original child changed or does not reference the reviewed tracker.");
    }
    if (newDoc.exists) throw new Error("The target child document already exists.");
    if (ownerDoc.exists && ownerDoc.data().familyGroupId !== familyId) {
      throw new Error("The tracker already belongs to a different family.");
    }
    if (!familyDoc.exists || !profileDoc.exists || profileDoc.data().familyGroupId !== familyId) {
      throw new Error("The reviewed owner or family is no longer valid.");
    }
    const role = profileDoc.data().role;
    if (role !== "owner") {
      const members = familyDoc.data().members;
      if (!initializeOwnerRole || role !== undefined || !Array.isArray(members) ||
          members.length !== 1 || members[0].uid !== ownerUid || members[0].role !== "owner") {
        throw new Error("The reviewed owner or family is no longer valid.");
      }
      tx.update(profile, { role: "owner" });
    }
    tx.create(target, oldDoc.data());
    if (!ownerDoc.exists) tx.create(owner, { familyGroupId: familyId, migratedAt: Date.now() });
    tx.delete(original);
  });
}
