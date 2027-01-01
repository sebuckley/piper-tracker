import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { initializeApp as initializeAdmin, deleteApp as deleteAdmin } from "firebase-admin/app";
import { getAuth as adminAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { createInvitation, hashInvitationKey } from "../scripts/invitations.mjs";
import { registerInvitedFamily } from "../functions/registration.js";

const projectId = "demo-piper-invitation";
let app, db, auth, clientApp, clientAuth, registerCallable, createCallable, reserveCallable;
const cleanup = [];
const input = {
  firstName: "Alex", lastName: "Tester", familyName: "Test family",
  email: "tester@example.test", password: "example-password-123", testingAcknowledged: true
};

before(() => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:18080" ||
      process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:19099") {
    throw new Error("Run against the isolated Auth and Firestore emulators on ports 19099 and 18080.");
  }
  app = initializeAdmin({ projectId }, projectId);
  db = getFirestore(app);
  auth = adminAuth(app);
  clientApp = initializeApp({ projectId, apiKey: "emulator-test-key" }, projectId);
  clientAuth = getAuth(clientApp);
  connectAuthEmulator(clientAuth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
  const functions = getFunctions(clientApp, "europe-west2");
  connectFunctionsEmulator(functions, "127.0.0.1", 15001);
  registerCallable = httpsCallable(functions, "registerInvitedFamilyAccount");
  createCallable = httpsCallable(functions, "createRegistrationInvitation");
  reserveCallable = httpsCallable(functions, "reserveChildTracker");
});

test("tracker reservations use server-generated IDs and require an editor in a family", async () => {
  await assert.rejects(reserveCallable(), error => error.code === "functions/unauthenticated");
  const account = await auth.createUser({ email: "reservation@example.test", password: input.password });
  const profileRef = db.collection("users").doc(account.uid);
  const item = { uid: account.uid, refs: [profileRef] };
  cleanup.push(item);
  await signInWithEmailAndPassword(clientAuth, account.email, input.password);
  await profileRef.set({ familyGroupId: "family-a", role: "viewer" });
  await assert.rejects(reserveCallable({ childId: "existing-child" }), error => error.code === "functions/permission-denied");
  await profileRef.set({ familyGroupId: "family-a", role: "editor" });
  const first = (await reserveCallable({ childId: "existing-child", familyGroupId: "family-b" })).data;
  const second = (await reserveCallable()).data;
  assert.notEqual(first.childId, "existing-child");
  assert.notEqual(first.childId, second.childId);
  assert.equal(first.familyGroupId, "family-a");
  for (const reservation of [first, second]) {
    const ref = db.collection("trackerOwners").doc(reservation.childId);
    item.refs.push(ref);
    assert.equal((await ref.get()).data().familyGroupId, "family-a");
  }
  await signOut(clientAuth);
});

after(async () => {
  for (const item of cleanup) {
    if (item.uid) await auth.deleteUser(item.uid);
    for (const ref of item.refs) await ref.delete();
  }
  if (clientApp) await deleteApp(clientApp);
  if (app) await deleteAdmin(app);
});

test("one invitation registers one family, permits login, and rejects reuse", async () => {
  const { key } = await createInvitation(db);
  const inviteRef = db.collection("registrationInvitations").doc(hashInvitationKey(key));
  const item = { refs: [inviteRef] };
  cleanup.push(item);
  assert.deepEqual((await registerCallable({ ...input, invitationKey: key })).data, { registered: true });
  const invite = (await inviteRef.get()).data();
  item.uid = invite.userId;
  const userRef = db.collection("users").doc(invite.userId);
  const familyRef = db.collection("familyGroups").doc(invite.familyGroupId);
  item.refs.push(userRef, familyRef);
  assert.equal(invite.status, "used");
  assert.equal((await userRef.get()).data().Admin, "user");
  assert.equal((await userRef.get()).data().familyGroupId, familyRef.id);
  assert.equal((await familyRef.get()).data().members[0].uid, invite.userId);
  assert.equal(Buffer.from((await familyRef.get()).data().encryptionKey, "base64").length, 32);
  assert.equal((await signInWithEmailAndPassword(clientAuth, input.email, input.password)).user.uid, invite.userId);
  await assert.rejects(registerInvitedFamily({ db, auth, data: { ...input, invitationKey: key } }), /already used/);
  await signOut(clientAuth);
});

test("only an authenticated Super_admin can generate a redeemable invitation", async () => {
  const before = (await db.collection("registrationInvitations").get()).size;
  await assert.rejects(createCallable(), error => error.code === "functions/unauthenticated");
  const user = await auth.createUser({ email: "admin-test@example.test", password: input.password });
  const profileRef = db.collection("users").doc(user.uid);
  const item = { uid: user.uid, refs: [profileRef] };
  cleanup.push(item);
  await signInWithEmailAndPassword(clientAuth, user.email, input.password);
  await assert.rejects(createCallable(), error => error.code === "functions/permission-denied");
  await profileRef.set({ Admin: "user" });
  await assert.rejects(createCallable(), error => error.code === "functions/permission-denied");
  assert.equal((await db.collection("registrationInvitations").get()).size, before);
  await profileRef.set({ Admin: "Super_admin" });
  const start = Date.now();
  const { key, expiresAt } = (await createCallable()).data;
  const ref = db.collection("registrationInvitations").doc(hashInvitationKey(key));
  item.refs.push(ref);
  const invitation = (await ref.get()).data();
  assert.equal(invitation.status, "available");
  assert.equal(invitation.createdBy, user.uid);
  assert.ok(expiresAt >= start + 30 * 24 * 60 * 60 * 1000);
  assert.equal(invitation.expiresAt, expiresAt);
  assert.equal(JSON.stringify(invitation).includes(key), false);
  await profileRef.set({ Admin: "user" });
  await assert.rejects(createCallable(), error => error.code === "functions/permission-denied");
  await signOut(clientAuth);
  await registerCallable({ ...input, email: "invited-by-admin@example.test", invitationKey: key });
  const used = (await ref.get()).data();
  const registered = { uid: used.userId, refs: [
    db.collection("users").doc(used.userId), db.collection("familyGroups").doc(used.familyGroupId)
  ] };
  cleanup.push(registered);
  assert.equal(used.status, "used");
});

test("expired and unacknowledged invitations cannot create accounts", async () => {
  const { key } = await createInvitation(db, 0);
  const ref = db.collection("registrationInvitations").doc(hashInvitationKey(key));
  cleanup.push({ refs: [ref] });
  await assert.rejects(registerInvitedFamily({ db, auth, data: { ...input, invitationKey: key } }), /expired/);
  await assert.rejects(registerInvitedFamily({ db, auth, data: { ...input, invitationKey: key, testingAcknowledged: false } }), /acknowledgment/);
  assert.equal((await ref.get()).data().status, "available");
  await assert.rejects(registerInvitedFamily({
    db, auth, data: { ...input, invitationKey: "a".repeat(43) }
  }), /invalid, expired or already used/);
});

test("simultaneous redemption allows only one family", async () => {
  const { key } = await createInvitation(db);
  const ref = db.collection("registrationInvitations").doc(hashInvitationKey(key));
  const item = { refs: [ref] };
  cleanup.push(item);
  const results = await Promise.allSettled(["first", "second"].map(name => registerInvitedFamily({
    db, auth, data: { ...input, email: `${name}@example.test`, invitationKey: key }
  })));
  const invitation = (await ref.get()).data();
  item.uid = invitation.userId;
  item.refs.push(db.collection("users").doc(invitation.userId), db.collection("familyGroups").doc(invitation.familyGroupId));
  assert.equal(results.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(results.filter(result => result.status === "rejected").length, 1);
  assert.equal(invitation.status, "used");
});

test("an Auth failure leaves the invitation reserved for review", async () => {
  const { key } = await createInvitation(db);
  const ref = db.collection("registrationInvitations").doc(hashInvitationKey(key));
  cleanup.push({ refs: [ref] });
  const failingAuth = { createUser: async () => { throw Object.assign(new Error("failure"), { code: "auth/test-failure" }); } };
  await assert.rejects(registerInvitedFamily({ db, auth: failingAuth, data: { ...input, invitationKey: key } }), /Contact the person/);
  const invite = (await ref.get()).data();
  assert.equal(invite.status, "reserved");
  assert.ok(invite.reservedUid);
  await assert.rejects(registerInvitedFamily({ db, auth, data: { ...input, invitationKey: key } }), /already used/);
});

test("a provisioning failure leaves the created account and invitation for review", async () => {
  const { key } = await createInvitation(db);
  const ref = db.collection("registrationInvitations").doc(hashInvitationKey(key));
  const item = { refs: [ref] };
  cleanup.push(item);
  let transactions = 0;
  const failingDb = {
    collection: name => db.collection(name),
    runTransaction: callback => {
      transactions += 1;
      if (transactions === 2) throw new Error("injected provisioning failure");
      return db.runTransaction(callback);
    }
  };
  await assert.rejects(registerInvitedFamily({
    db: failingDb, auth, data: { ...input, email: "provision-failure@example.test", invitationKey: key }
  }), /Contact the person/);
  const invite = (await ref.get()).data();
  item.uid = invite.reservedUid;
  assert.equal(invite.status, "reserved");
  assert.equal((await auth.getUser(invite.reservedUid)).email, "provision-failure@example.test");
  assert.equal((await db.collection("users").doc(invite.reservedUid).get()).exists, false);
});
