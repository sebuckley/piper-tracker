import { createHash, randomBytes } from "node:crypto";

export const INVITATION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export function hashInvitationKey(key) {
  if (typeof key !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(key)) {
    throw new Error("Invalid invitation key.");
  }
  return createHash("sha256").update(key, "utf8").digest("hex");
}

export function newInvitation(now = Date.now()) {
  if (!Number.isSafeInteger(now) || now < 0 || !Number.isSafeInteger(now + INVITATION_LIFETIME_MS)) {
    throw new Error("Invalid invitation creation time.");
  }
  const key = randomBytes(32).toString("base64url");
  return { key, hash: hashInvitationKey(key), createdAt: now, expiresAt: now + INVITATION_LIFETIME_MS };
}

export async function createInvitation(db, now = Date.now()) {
  const { key, hash, createdAt, expiresAt } = newInvitation(now);
  await db.collection("registrationInvitations").doc(hash).create({ status: "available", createdAt, expiresAt });
  return { key, expiresAt };
}
