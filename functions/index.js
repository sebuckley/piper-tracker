import { initializeApp } from "firebase-admin/app";
import process from "node:process";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { registerInvitedFamily, RegistrationError } from "./registration.js";
import { newInvitation } from "./invitations.js";
import { randomUUID } from "node:crypto";

initializeApp();

export const reserveChildTracker = onCall({ region: "europe-west2", maxInstances: 5 }, async request => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to add a child.");
  const db = getFirestore();
  const profileRef = db.collection("users").doc(request.auth.uid);
  const childId = randomUUID();
  const ownerRef = db.collection("trackerOwners").doc(childId);
  try {
    const familyId = await db.runTransaction(async tx => {
      const profile = await tx.get(profileRef);
      const data = profile.data();
      if (!profile.exists || typeof data.familyGroupId !== "string" ||
          !data.familyGroupId || !["owner", "editor"].includes(data.role)) {
        throw new HttpsError("permission-denied", "Only a family owner or editor can add a child.");
      }
      tx.create(ownerRef, { familyGroupId: data.familyGroupId, createdBy: request.auth.uid, createdAt: Date.now() });
      return data.familyGroupId;
    });
    return { childId, familyGroupId: familyId };
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    console.error("[tracker] Reservation failed", { code: error.code || "unknown" });
    throw new HttpsError("internal", "Could not reserve a tracker. Please try again.");
  }
});

export const createRegistrationInvitation = onCall({ region: "europe-west2", maxInstances: 5 }, async request => {
  if (process.env.INVITATION_CREATION_ENABLED !== "true") {
    throw new HttpsError("failed-precondition", "Invitation creation is not available yet.");
  }
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Sign in to generate invitations.");
  }
  const db = getFirestore();
  const { key, hash, createdAt, expiresAt } = newInvitation();
  const profileRef = db.collection("users").doc(request.auth.uid);
  const invitationRef = db.collection("registrationInvitations").doc(hash);
  try {
    await db.runTransaction(async tx => {
      const profile = await tx.get(profileRef);
      if (!profile.exists || profile.data().Admin !== "Super_admin") {
        throw new HttpsError("permission-denied", "Only a super admin can generate invitations.");
      }
      tx.create(invitationRef, { status: "available", createdAt, expiresAt, createdBy: request.auth.uid });
    });
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    console.error("[invitation] Creation failed", { code: error.code || "unknown" });
    throw new HttpsError("internal", "Invitation creation failed. Please try again.");
  }
  return { key, expiresAt };
});

export const registerInvitedFamilyAccount = onCall({ region: "europe-west2", maxInstances: 5 }, async request => {
  if (process.env.INVITED_REGISTRATION_ENABLED !== "true") {
    throw new HttpsError("failed-precondition", "Registration is not available yet.");
  }
  try {
    return await registerInvitedFamily({ db: getFirestore(), auth: getAuth(), data: request.data });
  } catch (error) {
    if (error instanceof RegistrationError) throw new HttpsError(error.code, error.message);
    console.error("[registration] Unexpected error", { code: error.code || "unknown" });
    throw new HttpsError("internal", "Registration could not be completed. Please try again later.");
  }
});
