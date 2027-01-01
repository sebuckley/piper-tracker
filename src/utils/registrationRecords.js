import { DEFAULT_CURRENCY } from "./currency.js";

export async function writeNewFamily(transaction, { userRef, groupRef, user, firstName, lastName, familyName, encryptionKey, createdAt }) {
  const existing = await transaction.get(userRef);
  if (existing.exists()) throw new Error("This account is already registered. Sign in instead.");
  const fullName = `${firstName} ${lastName}`.trim();
  const member = { uid: user.uid, email: user.email, role: "owner", name: fullName, avatarUrl: null };
  transaction.set(groupRef, { name: familyName, members: [member], encryptionKey });
  transaction.set(userRef, {
    uid: user.uid, email: user.email, firstName, lastName, name: fullName,
    avatarUrl: "", createdAt, currency: DEFAULT_CURRENCY,
    role: "owner", Admin: "user", familyGroupId: groupRef.id, betaTester: true
  });
}
