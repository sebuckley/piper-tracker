import { randomBytes, randomUUID } from "node:crypto";
import { hashInvitationKey } from "./invitations.js";

export class RegistrationError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export function validateRegistration(data) {
  if (!data || typeof data !== "object" || data.testingAcknowledged !== true) {
    throw new RegistrationError("invalid-argument", "Please confirm the testing acknowledgment.");
  }
  const { invitationKey, firstName, lastName, familyName, email, password } = data;
  if (typeof invitationKey !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(invitationKey)) {
    throw new RegistrationError("invalid-argument", "Enter a valid invitation key.");
  }
  if (![firstName, lastName, familyName].every(value => typeof value === "string" && value.trim().length > 0 && value.trim().length <= 100) ||
      typeof email !== "string" || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new RegistrationError("invalid-argument", "Enter valid names, email and a password of at least 8 characters.");
  }
  return {
    invitationHash: hashInvitationKey(invitationKey),
    firstName: firstName.trim(), lastName: lastName.trim(), familyName: familyName.trim(),
    email: email.trim().toLowerCase(), password
  };
}

export async function registerInvitedFamily({ db, auth, data, now = Date.now() }) {
  const input = validateRegistration(data);
  const invitationRef = db.collection("registrationInvitations").doc(input.invitationHash);
  const uid = randomUUID();
  const groupRef = db.collection("familyGroups").doc();
  const userRef = db.collection("users").doc(uid);
  await db.runTransaction(async tx => {
    const snapshot = await tx.get(invitationRef);
    const invitation = snapshot.data();
    if (!snapshot.exists || invitation.status !== "available" ||
        !Number.isSafeInteger(invitation.expiresAt) || invitation.expiresAt <= now) {
      throw new RegistrationError("failed-precondition", "This invitation is invalid, expired or already used.");
    }
    tx.update(invitationRef, { status: "reserved", reservedAt: now, reservedUid: uid });
  });

  try {
    const user = await auth.createUser({ uid, email: input.email, password: input.password });
    const fullName = `${input.firstName} ${input.lastName}`;
    const encryptionKey = randomBytes(32).toString("base64");
    await db.runTransaction(async tx => {
      const invitation = await tx.get(invitationRef);
      if (!invitation.exists || invitation.data().status !== "reserved" || invitation.data().reservedUid !== uid) {
        throw new Error("Invitation reservation changed during registration.");
      }
      tx.create(groupRef, {
        name: input.familyName,
        members: [{ uid, email: user.email, role: "owner", name: fullName, avatarUrl: null }],
        encryptionKey
      });
      tx.create(userRef, {
        uid, email: user.email, firstName: input.firstName, lastName: input.lastName,
        name: fullName, avatarUrl: "", createdAt: now, currency: "GBP",
        role: "owner", Admin: "user", familyGroupId: groupRef.id
      });
      tx.update(invitationRef, { status: "used", usedAt: Date.now(), userId: uid, familyGroupId: groupRef.id });
    });
  } catch (error) {
    console.error("[registration] Provisioning failed; reservation requires administrative review", { uid, code: error.code || "unknown" });
    throw new RegistrationError("internal", "Registration could not be completed. Contact the person who invited you.");
  }
  return { registered: true };
}
