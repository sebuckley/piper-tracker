import { randomBytes } from "node:crypto";
import { writeNewFamily } from "../src/utils/registrationRecords.js";

export async function provisionFamily({ auth, db, email, firstName, lastName, familyName }) {
  if (![email, firstName, lastName, familyName].every(value => typeof value === "string" && value.trim())) {
    throw new Error("Email, first name, last name and family name are required.");
  }
  const cleanEmail = email.trim().toLowerCase();
  const password = randomBytes(32).toString("base64url");
  const user = await auth.createUser({ email: cleanEmail, password });
  const userRef = db.collection("users").doc(user.uid);
  const groupRef = db.collection("familyGroups").doc();
  const encryptionKey = randomBytes(32).toString("base64");
  try {
    await db.runTransaction(transaction => writeNewFamily(transaction, {
      userRef, groupRef, user,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      familyName: familyName.trim(),
      encryptionKey,
      createdAt: Date.now()
    }));
  } catch (error) {
    throw new Error(`Account ${user.uid} was created, but family provisioning failed. Check Firebase before retrying; no account was deleted.`, { cause: error });
  }
  return { uid: user.uid, familyGroupId: groupRef.id };
}
