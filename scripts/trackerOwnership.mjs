const idPattern = /^[A-Za-z0-9_-]+$/;

export async function prepareTrackerOwnership(db, manifest, projectId) {
  if (!manifest || manifest.projectId !== projectId || !Array.isArray(manifest.stateKeys) ||
      !Array.isArray(manifest.mappings) || manifest.mappings.length > 200) {
    throw new Error("Invalid manifest or project; at most 200 mappings are supported.");
  }
  const keys = new Set();
  for (const key of manifest.stateKeys) {
    if (typeof key !== "string" || !/^state:[A-Za-z0-9_-]+$/.test(key) || keys.has(key.slice(6))) {
      throw new Error("The state key inventory contains an invalid or duplicate key.");
    }
    keys.add(key.slice(6));
  }
  const mappings = new Map();
  for (const entry of manifest.mappings) {
    if (!entry || typeof entry.childId !== "string" || typeof entry.familyGroupId !== "string" ||
        !idPattern.test(entry.childId) || !idPattern.test(entry.familyGroupId) ||
        mappings.has(entry.childId) || !keys.has(entry.childId)) {
      throw new Error("Invalid, duplicate, or unlisted child mapping.");
    }
    mappings.set(entry.childId, entry.familyGroupId);
  }
  if (keys.size !== mappings.size) throw new Error("Every inventoried state key must have exactly one mapping.");

  const families = await db.collection("familyGroups").get();
  const discovered = new Map();
  for (const family of families.docs) {
    const children = await family.ref.collection("children").get();
    for (const child of children.docs) {
      if (discovered.has(child.id)) throw new Error(`Duplicate child ID across families: ${child.id}`);
      discovered.set(child.id, family.id);
    }
  }
  for (const [childId, familyId] of mappings) {
    if (discovered.get(childId) !== familyId) throw new Error(`Child does not match the reviewed family: ${childId}`);
  }
  return [...mappings].map(([childId, familyGroupId]) => ({ childId, familyGroupId }));
}

export async function applyTrackerOwnership(db, mappings) {
  await db.runTransaction(async tx => {
    const records = [];
    for (const { childId, familyGroupId } of mappings) {
      const ownerRef = db.collection("trackerOwners").doc(childId);
      const childRef = db.collection("familyGroups").doc(familyGroupId).collection("children").doc(childId);
      const [owner, child] = await Promise.all([tx.get(ownerRef), tx.get(childRef)]);
      if (!child.exists) throw new Error(`Child no longer exists: ${childId}`);
      if (owner.exists && owner.data().familyGroupId !== familyGroupId) {
        throw new Error(`Conflicting tracker ownership: ${childId}`);
      }
      records.push({ owner, ownerRef, familyGroupId });
    }
    for (const { owner, ownerRef, familyGroupId } of records) {
      if (!owner.exists) tx.create(ownerRef, { familyGroupId, migratedAt: Date.now() });
    }
  });
}
