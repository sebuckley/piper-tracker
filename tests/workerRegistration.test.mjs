import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { initializeApp as initializeAdmin, deleteApp as deleteAdmin } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from "firebase/auth";

test("Worker invitations and tracker reservations use trusted Firebase transactions", async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:18080" ||
      process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:19099") {
    throw new Error("Run only against the isolated emulators.");
  }
  const projectId = "demo-piper-invitation";
  const suffix = `${process.pid}-${Date.now()}`;
  const admin = initializeAdmin({ projectId }, `registration-admin-${suffix}`);
  const db = getFirestore(admin);
  const accounts = getAdminAuth(admin);
  const client = initializeApp({ projectId, apiKey: "emulator-test-key" }, `registration-client-${suffix}`);
  const auth = getAuth(client);
  connectAuthEmulator(auth, "http://127.0.0.1:19099", { disableWarnings: true });
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  const uid = `admin-${suffix}`;
  const familyId = `family-${suffix}`;
  const profile = db.collection("users").doc(uid);
  const env = {
    FIREBASE_PROJECT_ID: projectId, FIREBASE_WEB_API_KEY: "emulator-test-key",
    FIREBASE_EMULATOR_MODE: "true", FIRESTORE_EMULATOR_PORT: "18080",
    FIREBASE_AUTH_EMULATOR_PORT: "19099", INVITATION_CREATION_ENABLED: "true",
    INVITED_REGISTRATION_ENABLED: "true"
  };
  const cleanup = [];
  try {
    await accounts.createUser({ uid, email: `${uid}@example.test`, password: "example-password-123" });
    await profile.set({ familyGroupId: familyId, role: "owner", Admin: "Super_admin" });
    const token = await (await signInWithEmailAndPassword(auth, `${uid}@example.test`, "example-password-123")).user.getIdToken();
    const { default: worker } = await server.ssrLoadModule("/worker/piper-worker.js");
    const send = (path, body, bearer = token, override = env) => {
      const request = new Request(`${process.env.WORKER_REGISTRATION_URL || "http://127.0.0.1:8787"}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
      });
      return process.env.WORKER_REGISTRATION_URL ? fetch(request) : worker.fetch(request, override);
    };
    const invitePath = "/api/registration/invitations";
    const registerPath = "/api/registration/register";
    const reservePath = "/api/registration/tracker-reservations";
    assert.equal((await send(invitePath, undefined, null)).status, 401);
    assert.equal((await send(invitePath, undefined, "forged")).status, 401);
    if (!process.env.WORKER_REGISTRATION_URL) {
      assert.equal((await send(invitePath, undefined, token, { ...env, INVITATION_CREATION_ENABLED: "false" })).status, 503);
    }
    await profile.update({ Admin: "user" });
    assert.equal((await send(invitePath)).status, 403);
    await profile.update({ Admin: "Super_admin" });
    const invitationResponse = await send(invitePath);
    assert.equal(invitationResponse.status, 200);
    const invitation = await invitationResponse.json();
    assert.match(invitation.key, /^[A-Za-z0-9_-]{43}$/);
    assert.ok(invitation.expiresAt >= Date.now() + 29 * 86400000);
    const hash = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(invitation.key))).toString("hex");
    const invitationRef = db.collection("registrationInvitations").doc(hash);
    cleanup.push(invitationRef);
    assert.equal((await invitationRef.get()).data().status, "available");

    await profile.update({ role: "viewer" });
    assert.equal((await send(reservePath)).status, 403);
    await profile.update({ role: "editor" });
    const reservationResponse = await send(reservePath);
    assert.equal(reservationResponse.status, 200);
    const reservation = await reservationResponse.json();
    assert.equal(reservation.familyGroupId, familyId);
    const ownerRef = db.collection("trackerOwners").doc(reservation.childId);
    cleanup.push(ownerRef);
    assert.equal((await ownerRef.get()).data().createdBy, uid);

    const input = {
      invitationKey: invitation.key, firstName: "Test", lastName: "User", familyName: "Test",
      email: `test-${suffix}@example.test`, password: "example-password-123", testingAcknowledged: true
    };
    if (!process.env.WORKER_REGISTRATION_URL) {
      assert.equal((await send(registerPath, input, null, { ...env, INVITED_REGISTRATION_ENABLED: "false" })).status, 503);
    }
    assert.equal((await send(registerPath, { ...input, testingAcknowledged: false }, null)).status, 400);
    assert.equal((await send(registerPath, { ...input, firstName: "x".repeat(9000) }, null)).status, 413);
    assert.equal((await send(registerPath, { ...input, invitationKey: "b".repeat(43) }, null)).status, 400);
    const responses = await Promise.all([send(registerPath, input, null), send(registerPath, input, null)]);
    assert.equal(responses.filter(response => response.status === 200).length, 1);
    const record = (await invitationRef.get()).data();
    assert.equal(record.status, "used");
    cleanup.push(db.collection("users").doc(record.userId), db.collection("familyGroups").doc(record.familyGroupId));
    const registered = (await db.collection("users").doc(record.userId).get()).data();
    assert.equal(registered.Admin, "user");
    assert.equal(registered.role, "owner");
    assert.equal((await accounts.getUser(record.userId)).email, input.email);
    const tester = await signInWithEmailAndPassword(auth, input.email, input.password);
    const testerToken = await tester.user.getIdToken();
    const testerReservation = await send(reservePath, undefined, testerToken);
    assert.equal(testerReservation.status, 200);
    const testerTracker = await testerReservation.json();
    assert.equal(testerTracker.familyGroupId, record.familyGroupId);
    const testerOwner = db.collection("trackerOwners").doc(testerTracker.childId);
    cleanup.push(testerOwner);
    assert.equal((await testerOwner.get()).data().createdBy, record.userId);
    assert.equal((await send(registerPath, input, null)).status, 400);
    await accounts.deleteUser(record.userId);

    const expiredKey = "a".repeat(43);
    const expiredHash = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(expiredKey))).toString("hex");
    const expired = db.collection("registrationInvitations").doc(expiredHash);
    cleanup.push(expired);
    await expired.set({ status: "available", expiresAt: Date.now() - 1 });
    assert.equal((await send(registerPath, { ...input, invitationKey: expiredKey }, null)).status, 400);
    assert.equal((await expired.get()).data().status, "available");

    const failedInvitation = await (await send(invitePath)).json();
    const failedHash = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(failedInvitation.key))).toString("hex");
    const failedRef = db.collection("registrationInvitations").doc(failedHash);
    cleanup.push(failedRef);
    assert.equal((await send(registerPath, { ...input, invitationKey: failedInvitation.key, email: `${uid}@example.test` }, null)).status, 500);
    assert.equal((await failedRef.get()).data().status, "reserved");
    assert.equal((await send(registerPath, { ...input, invitationKey: failedInvitation.key }, null)).status, 400);

    if (!process.env.WORKER_REGISTRATION_URL) {
      const partialInvitation = await (await send(invitePath)).json();
      const partialHash = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(partialInvitation.key))).toString("hex");
      const partialRef = db.collection("registrationInvitations").doc(partialHash);
      cleanup.push(partialRef);
      const originalFetch = globalThis.fetch;
      globalThis.fetch = async (url, options) => {
        if (String(url).endsWith("/documents:commit")) {
          const writes = JSON.parse(options.body).writes;
          if (writes.some(write => write.update?.name.includes("/documents/users/"))) {
            return new Response("", { status: 503 });
          }
        }
        return originalFetch(url, options);
      };
      try {
        assert.equal((await send(registerPath, {
          ...input, invitationKey: partialInvitation.key, email: `partial-${suffix}@example.test`
        }, null)).status, 500);
      } finally {
        globalThis.fetch = originalFetch;
      }
      const partial = (await partialRef.get()).data();
      assert.equal(partial.status, "reserved");
      assert.equal((await accounts.getUser(partial.reservedUid)).email, `partial-${suffix}@example.test`);
      assert.equal((await db.collection("users").doc(partial.reservedUid).get()).exists, false);
      await accounts.deleteUser(partial.reservedUid);
    }
  } finally {
    for (const ref of cleanup) await ref.delete();
    await profile.delete();
    await accounts.deleteUser(uid);
    await server.close();
    await deleteApp(client);
    await deleteAdmin(admin);
  }
});
