import { randomBytes, randomUUID, createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { applicationDefault, deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp as initializeClient, deleteApp as deleteClient } from "firebase/app";
import { getAuth as getClientAuth, signInWithEmailAndPassword } from "firebase/auth";
import { createServer } from "vite";

if (process.env.PIPER_LIVE_TEST_CONFIRM !== "piper-tracker" || !process.env.PIPER_TEST_SERVICE_KEY ||
    process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  throw new Error("This test requires explicit confirmation, a private service key, and no emulator variables.");
}
const projectId = "piper-tracker";
const uid = `piper-test-${randomUUID()}`;
const familyId = `piper-test-${randomUUID()}`;
const testEmail = `${uid}@example.test`;
const registeredEmail = `piper-test-${randomUUID()}@example.test`;
const password = `${randomBytes(24).toString("base64url")}aA1`;
const credential = await readFile(process.env.PIPER_TEST_SERVICE_KEY, "utf8");
const app = initializeApp({ projectId, credential: applicationDefault() }, uid);
const db = getFirestore(app);
const accounts = getAuth(app);
const client = initializeClient({ projectId, apiKey: "AIzaSyB1ki1pqoOsFCbyyw3oMvK9Ms9P0D_84UY" }, uid);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
const cleanupErrors = [];
const clean = async (label, action) => {
  try { await action(); } catch (error) {
    cleanupErrors.push(label);
    console.error(`Cleanup failed for ${label}: ${error.message}`);
  }
};

try {
  console.log(`Temporary test administrator UID: ${uid}`);
  await accounts.createUser({ uid, email: testEmail, password });
  await db.collection("users").doc(uid).create({
    uid, familyGroupId: familyId, role: "owner", Admin: "Super_admin", testRecord: true
  });
  const { registrationService } = await server.ssrLoadModule("/worker/registrationService.js");
  const env = {
    FIREBASE_PROJECT_ID: projectId,
    FIREBASE_WEB_API_KEY: "AIzaSyB1ki1pqoOsFCbyyw3oMvK9Ms9P0D_84UY",
    GOOGLE_SERVICE_ACCOUNT: credential,
    INVITATION_CREATION_ENABLED: "true",
    INVITED_REGISTRATION_ENABLED: "true"
  };
  const invitation = await registrationService(new Request("http://127.0.0.1/api/registration/invitations", {
    method: "POST"
  }), env, "invite", { uid });
  if (invitation.status !== 200 || typeof invitation.body.key !== "string") {
    throw new Error(`Invitation creation failed (HTTP ${invitation.status}).`);
  }
  const hash = createHash("sha256").update(invitation.body.key).digest("hex");
  const invitationRef = db.collection("registrationInvitations").doc(hash);
  const response = await registrationService(new Request("http://127.0.0.1/api/registration/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      invitationKey: invitation.body.key, firstName: "Test", lastName: "User",
      familyName: "Temporary Test", email: registeredEmail, password, testingAcknowledged: true
    })
  }), env, "register", null);
  if (response.status !== 200 || response.body.registered !== true) {
    throw new Error(`Invited registration failed (HTTP ${response.status}).`);
  }
  const invitationData = (await invitationRef.get()).data();
  if (invitationData?.status !== "used" || !invitationData.userId || !invitationData.familyGroupId) {
    throw new Error("Registration completion could not be verified.");
  }
  const profile = (await db.collection("users").doc(invitationData.userId).get()).data();
  const user = await accounts.getUser(invitationData.userId);
  if (profile?.Admin !== "user" || profile.role !== "owner" ||
      profile.familyGroupId !== invitationData.familyGroupId || user.email !== registeredEmail) {
    throw new Error("The new account or profile did not match the test.");
  }
  const signedIn = await signInWithEmailAndPassword(getClientAuth(client), registeredEmail, password);
  if (signedIn.user.uid !== invitationData.userId) throw new Error("The registered user could not be verified after login.");
  const reservation = await registrationService(new Request("http://127.0.0.1/api/registration/tracker-reservations", {
    method: "POST"
  }), env, "reserve", { uid: invitationData.userId });
  if (reservation.status !== 200 || reservation.body.familyGroupId !== invitationData.familyGroupId) {
    throw new Error(`Tracker reservation failed (HTTP ${reservation.status}).`);
  }
  const owner = (await db.collection("trackerOwners").doc(reservation.body.childId).get()).data();
  if (owner?.createdBy !== invitationData.userId || owner.familyGroupId !== invitationData.familyGroupId) {
    throw new Error("The tracker reservation could not be verified.");
  }
  console.log("Live Firebase invitation, registration, login and tracker reservation succeeded for a temporary test account.");
} finally {
  await clean("test invitations and registered accounts", async () => {
    const invitations = await db.collection("registrationInvitations").where("createdBy", "==", uid).get();
    for (const doc of invitations.docs) {
      const data = doc.data();
      const registeredUid = data.reservedUid;
      if (registeredUid) {
        let account;
        try { account = await accounts.getUser(registeredUid); }
        catch (error) { if (error.code !== "auth/user-not-found") throw error; }
        if (account && account.email !== registeredEmail) throw new Error("Registered account does not match the test; manual review required.");
        const profileRef = db.collection("users").doc(registeredUid);
        const profile = (await profileRef.get()).data();
        if (profile && (profile.email !== registeredEmail || profile.uid !== registeredUid ||
            profile.familyGroupId !== data.familyGroupId)) {
          throw new Error("Registered profile does not match the test; manual review required.");
        }
        const owners = await db.collection("trackerOwners").where("createdBy", "==", registeredUid).get();
        for (const owner of owners.docs) {
          if (owner.data().familyGroupId !== data.familyGroupId) {
            throw new Error("Tracker reservation does not match the test; manual review required.");
          }
          await owner.ref.delete();
        }
        if (profile) {
          await db.collection("familyGroups").doc(profile.familyGroupId).delete();
          await profileRef.delete();
        }
        if (account) await accounts.deleteUser(registeredUid);
      }
      await doc.ref.delete();
    }
  });
  await clean("temporary administrator profile", () => db.collection("users").doc(uid).delete());
  await clean("temporary administrator account", async () => {
    try { await accounts.deleteUser(uid); }
    catch (error) { if (error.code !== "auth/user-not-found") throw error; }
  });
  await clean("test Vite server", () => server.close());
  await clean("test Firebase client", () => deleteClient(client));
  await clean("test Firebase app", () => deleteApp(app));
  if (cleanupErrors.length) {
    console.error(`Manual cleanup required for test administrator UID ${uid}.`);
    process.exitCode = 1;
  } else {
    console.log("Temporary test records were cleaned up.");
  }
}
