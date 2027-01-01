import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { assertFails, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

test("maintenance rules deny client reads and writes at every document depth", async () => {
  const environment = await initializeTestEnvironment({
    projectId: `demo-piper-maintenance-${process.pid}`,
    firestore: { rules: await readFile(new URL("../firestore.maintenance.rules", import.meta.url), "utf8") }
  });
  try {
    await environment.withSecurityRulesDisabled(async context => {
      const db = context.firestore();
      await setDoc(doc(db, "users", "owner"), { familyGroupId: "family" });
      await setDoc(doc(db, "familyGroups", "family", "children", "child"), { firstName: "Test" });
    });
    for (const context of [environment.authenticatedContext("owner"), environment.unauthenticatedContext()]) {
      const db = context.firestore();
      for (const path of [["users", "owner"], ["familyGroups", "family", "children", "child"]]) {
        const ref = doc(db, ...path);
        await assertFails(getDoc(ref));
        await assertFails(setDoc(ref, { value: "new" }));
        await assertFails(updateDoc(ref, { value: "new" }));
        await assertFails(deleteDoc(ref));
      }
      await assertFails(setDoc(doc(db, "unlisted", "new"), { value: "new" }));
    }
  } finally {
    await environment.clearFirestore();
    await environment.cleanup();
  }
});
