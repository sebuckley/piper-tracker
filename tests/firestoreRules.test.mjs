import { after, before, test } from "node:test";
import { readFile } from "node:fs/promises";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc } from "firebase/firestore";

let environment;
const projectId = `demo-piper-rules-${process.pid}`;

before(async () => {
  environment = await initializeTestEnvironment({
    projectId,
    firestore: { rules: await readFile(new URL("../firestore.rules", import.meta.url), "utf8") }
  });
  await environment.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await Promise.all([
      setDoc(doc(db, "users", "owner-a"), {
        uid: "owner-a", email: "owner-a@example.test", firstName: "A", lastName: "",
        avatarUrl: "", createdAt: 123, familyGroupId: "a", role: "owner", Admin: "Super_admin"
      }),
      setDoc(doc(db, "users", "owner-b"), { familyGroupId: "b", role: "owner", Admin: "user" }),
      setDoc(doc(db, "users", "viewer-a"), {
        familyGroupId: "a", role: "viewer", Admin: "user",
        email: "child-a@example.test", linkedChildId: "child-a"
      }),
      setDoc(doc(db, "users", "editor-a"), { familyGroupId: "a", role: "editor", Admin: "user" }),
      setDoc(doc(db, "familyGroups", "a"), { name: "A", encryptionKey: "key-a", members: [] }),
      setDoc(doc(db, "familyGroups", "b"), { name: "B", encryptionKey: "key-b", members: [] }),
      setDoc(doc(db, "familyGroups", "a", "children", "child-a"), {
        firstName: "A", email: "child-a@example.test"
      }),
      setDoc(doc(db, "familyGroups", "a", "children", "child-c"), { firstName: "C" }),
      setDoc(doc(db, "familyGroups", "b", "children", "child-b"), { firstName: "B" }),
      setDoc(doc(db, "trackerOwners", "child-a"), { familyGroupId: "a" }),
      setDoc(doc(db, "trackerOwners", "child-b"), { familyGroupId: "b" }),
      setDoc(doc(db, "trackerOwners", "new"), { familyGroupId: "a" }),
      setDoc(doc(db, "registrationInvitations", "invite"), { status: "available", expiresAt: 9999999999999 }),
      setDoc(doc(db, "familyInvitations", "invite"), { familyId: "a", status: "available" })
    ]);
  });
});

test("tracker ownership mappings can only be read by the matching family and never modified by clients", async () => {
  const owner = environment.authenticatedContext("owner-a").firestore();
  await assertSucceeds(getDoc(doc(owner, "trackerOwners", "child-a")));
  await assertFails(getDoc(doc(owner, "trackerOwners", "child-b")));
  await assertFails(setDoc(doc(owner, "familyGroups", "a", "children", "child-b"), { firstName: "Forged" }));
  await assertFails(setDoc(doc(owner, "familyGroups", "a", "children", "unreserved"), { firstName: "Forged" }));
  await assertFails(getDoc(doc(owner, "trackerOwners", "child-b")));
  await assertFails(getDocs(collection(owner, "trackerOwners")));
  await assertFails(setDoc(doc(owner, "trackerOwners", "child-b"), { familyGroupId: "a" }));
  await assertFails(setDoc(doc(owner, "trackerOwners", "new-owner"), { familyGroupId: "a" }));
  await assertFails(deleteDoc(doc(owner, "trackerOwners", "child-a")));
});

after(async () => {
  if (environment) {
    await environment.clearFirestore();
    await environment.cleanup();
  }
});

test("family profiles, encryption keys and children are isolated", async () => {
  const owner = environment.authenticatedContext("owner-a").firestore();
  const anonymous = environment.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(owner, "users", "owner-a")));
  await assertFails(getDoc(doc(owner, "users", "owner-b")));
  await assertSucceeds(getDoc(doc(owner, "familyGroups", "a")));
  await assertFails(getDoc(doc(owner, "familyGroups", "b")));
  await assertSucceeds(getDocs(collection(owner, "familyGroups", "a", "children")));
  await assertFails(getDocs(collection(owner, "familyGroups", "b", "children")));
  await assertFails(getDoc(doc(anonymous, "familyGroups", "a")));
  await assertFails(setDoc(doc(owner, "users", "new"), { familyGroupId: "a", role: "owner" }));
});

test("profile and family authorization cannot be elevated or reassigned", async () => {
  const owner = environment.authenticatedContext("owner-a").firestore();
  const viewer = environment.authenticatedContext("viewer-a").firestore();
  await assertSucceeds(updateDoc(doc(owner, "users", "owner-a"), {
    uid: "owner-a", email: "owner-a@example.test", firstName: "Updated", lastName: "",
    avatarUrl: "", createdAt: 123, currency: "GBP", selectedDateCategories: ["family"]
  }));
  await assertFails(updateDoc(doc(owner, "users", "owner-a"), { email: "other@example.test" }));
  await assertFails(updateDoc(doc(owner, "users", "owner-a"), { createdAt: 0 }));
  await assertFails(updateDoc(doc(viewer, "users", "viewer-a"), { Admin: "Super_admin" }));
  await assertFails(updateDoc(doc(viewer, "users", "viewer-a"), { role: "owner" }));
  await assertFails(updateDoc(doc(viewer, "users", "viewer-a"), { familyGroupId: "b" }));
  await assertFails(updateDoc(doc(viewer, "users", "viewer-a"), { betaTester: true }));
  await assertFails(updateDoc(doc(viewer, "users", "viewer-a"), { lastActiveAt: Date.now() }));
  await assertFails(updateDoc(doc(owner, "familyGroups", "a"), { encryptionKey: "replacement" }));
  await assertFails(updateDoc(doc(owner, "familyGroups", "a"), { members: [{ uid: "owner-b", role: "owner" }] }));
  await assertFails(setDoc(doc(viewer, "familyGroups", "a", "children", "new"), { firstName: "X" }));
  await assertSucceeds(setDoc(doc(owner, "familyGroups", "a", "children", "new"), { firstName: "X" }));
  await assertFails(setDoc(doc(owner, "familyGroups", "b", "children", "new"), { firstName: "X" }));
  await assertFails(setDoc(doc(owner, "invites", "invite"), { familyGroupId: "a", email: "x@example.test" }));
  await assertFails(getDoc(doc(owner, "registrationInvitations", "invite")));
  await assertFails(updateDoc(doc(owner, "registrationInvitations", "invite"), { status: "available" }));
  await assertFails(getDoc(doc(environment.unauthenticatedContext().firestore(), "registrationInvitations", "invite")));
  const familyInvite = doc(owner, "familyInvitations", "invite");
  await assertFails(getDoc(familyInvite));
  await assertFails(getDocs(collection(owner, "familyInvitations")));
  await assertFails(setDoc(doc(owner, "familyInvitations", "new"), { familyId: "a" }));
  await assertFails(updateDoc(familyInvite, { status: "completed" }));
  await assertFails(deleteDoc(familyInvite));
  const feedback = doc(owner, "feedback", "feedback-item");
  await assertFails(getDoc(feedback));
  await assertFails(getDocs(collection(owner, "feedback")));
  await assertFails(setDoc(feedback, { status: "new" }));
});

test("calendar records are readable by family members and writable only by family editors", async () => {
  const owner = environment.authenticatedContext("owner-a").firestore();
  const editor = environment.authenticatedContext("editor-a").firestore();
  const viewer = environment.authenticatedContext("viewer-a").firestore();
  const outsider = environment.authenticatedContext("owner-b").firestore();
  for (const name of ["calendarSources", "importedEvents", "customEvents"]) {
    const ownerRef = doc(owner, "familyGroups", "a", name, "event");
    const editorRef = doc(editor, "familyGroups", "a", name, "event");
    const viewerRef = doc(viewer, "familyGroups", "a", name, "event");
    const outsiderRef = doc(outsider, "familyGroups", "a", name, "event");
    await assertSucceeds(setDoc(ownerRef, { name: "Test" }));
    await assertSucceeds(getDoc(viewerRef));
    await assertSucceeds(getDocs(collection(viewer, "familyGroups", "a", name)));
    await assertSucceeds(updateDoc(editorRef, { name: "Updated" }));
    await assertFails(setDoc(viewerRef, { name: "Changed" }));
    await assertFails(getDoc(outsiderRef));
    await assertFails(setDoc(outsiderRef, { name: "Changed" }));
    await assertSucceeds(deleteDoc(ownerRef));
  }
});

test("device privileges and reward requests respect family roles", async () => {
  const owner = environment.authenticatedContext("owner-a").firestore();
  const editor = environment.authenticatedContext("editor-a").firestore();
  const viewer = environment.authenticatedContext("viewer-a").firestore();
  const device = doc(viewer, "familyGroups", "a", "devices", "viewer-device");
  await assertSucceeds(setDoc(device, { uid: "viewer-a", roleOverride: null, isChildDevice: false, lastSeen: 1 }));
  await assertFails(updateDoc(device, { roleOverride: "owner" }));
  await assertSucceeds(updateDoc(device, { lastSeen: 2 }));
  const request = doc(viewer, "familyGroups", "a", "children", "child-a", "rewardRequests", "one");
  const validRequest = {
    rewardId: "one", name: "Reward", category: "Treat", emoji: "⭐",
    cost: 5, requestedBy: "child@example.test", requestedAt: 1,
    requestedDeviceId: null
  };
  await assertSucceeds(setDoc(request, validRequest));
  await assertFails(deleteDoc(request));
  await assertFails(updateDoc(request, { cost: 1 }));
  await assertFails(setDoc(
    doc(viewer, "familyGroups", "a", "children", "child-c", "rewardRequests", "other"),
    { ...validRequest, rewardId: "other" }
  ));
  await assertFails(setDoc(
    doc(viewer, "familyGroups", "a", "children", "child-a", "rewardRequests", "wrong-id"),
    validRequest
  ));
  const history = doc(owner, "familyGroups", "a", "children", "child-a", "rewardRequestHistory", "history");
  await assertSucceeds(setDoc(history, { ...validRequest, status: "declined", reason: "Next week" }));
  await assertSucceeds(getDoc(
    doc(viewer, "familyGroups", "a", "children", "child-a", "rewardRequestHistory", "history")
  ));
  await assertFails(updateDoc(history, { reason: "Changed" }));
  await assertSucceeds(deleteDoc(doc(editor, "familyGroups", "a", "children", "child-a", "rewardRequests", "one")));
  await assertFails(deleteDoc(history));
});

test("per-child reward request pause applies to child requests only", async () => {
  const owner = environment.authenticatedContext("owner-a").firestore();
  const viewer = environment.authenticatedContext("viewer-a").firestore();
  const child = doc(owner, "familyGroups", "a", "children", "child-a");
  await assertSucceeds(updateDoc(child, { allowRewardRequests: false }));
  await assertFails(setDoc(
    doc(viewer, "familyGroups", "a", "children", "child-a", "rewardRequests", "paused"),
    {
      rewardId: "paused", name: "Paused", category: "Treat", emoji: "⭐",
      cost: 1, requestedBy: "child@example.test", requestedAt: 1,
      requestedDeviceId: null
    }
  ));
  await assertFails(updateDoc(
    doc(viewer, "familyGroups", "a", "children", "child-a"),
    { allowRewardRequests: true }
  ));
  await assertSucceeds(updateDoc(child, { allowRewardRequests: true }));
});

test("attendance, closures and imported-event hides respect family roles", async () => {
  const owner = environment.authenticatedContext("owner-a").firestore();
  const viewer = environment.authenticatedContext("viewer-a").firestore();
  const outsider = environment.authenticatedContext("owner-b").firestore();
  const attendancePath = ["familyGroups", "a", "children", "child-a", "attendanceOverrides", "session"];
  const attendance = { childId: "child-a", sessionId: "s", sessionDate: "2027-01-03", status: "unable_to_attend", reason: "" };
  await assertSucceeds(setDoc(doc(owner, ...attendancePath), attendance));
  await assertSucceeds(getDoc(doc(viewer, ...attendancePath)));
  await assertFails(setDoc(doc(viewer, ...attendancePath), attendance));
  await assertFails(getDoc(doc(outsider, ...attendancePath)));
  await assertFails(setDoc(doc(owner, ...attendancePath), { ...attendance, childId: "child-b" }));
  await assertFails(setDoc(doc(owner, ...attendancePath), { ...attendance, status: "cancelled" }));

  const closurePath = ["familyGroups", "a", "clubClosures", "closure"];
  const closure = { childId: "child-a", sportId: "s", clubId: "club", startDate: "2027-01-01", endDate: "2027-01-10", reason: "Break" };
  await assertSucceeds(setDoc(doc(owner, ...closurePath), closure));
  await assertSucceeds(getDoc(doc(viewer, ...closurePath)));
  await assertFails(setDoc(doc(viewer, ...closurePath), closure));
  await assertFails(getDoc(doc(outsider, ...closurePath)));

  const clubEventPath = ["familyGroups", "a", "clubEvents", "event"];
  const clubEvent = {
    childId: "child-a", sportId: "s", clubId: "club", title: "Competition",
    startDate: "2027-03-01", endDate: "2027-03-01", participation: "interested",
    source: "family"
  };
  await assertSucceeds(setDoc(doc(owner, ...clubEventPath), clubEvent));
  await assertSucceeds(getDoc(doc(viewer, ...clubEventPath)));
  await assertFails(setDoc(doc(viewer, ...clubEventPath), clubEvent));
  await assertFails(getDoc(doc(outsider, ...clubEventPath)));
  await assertFails(setDoc(doc(owner, ...clubEventPath), { ...clubEvent, source: "club" }));
  await assertSucceeds(updateDoc(doc(owner, ...clubEventPath), { title: "Updated competition" }));
  await assertSucceeds(deleteDoc(doc(owner, ...clubEventPath)));

  const hiddenPath = ["familyGroups", "a", "hiddenImportedEvents", "hide"];
  const hidden = { sourceId: "source", externalId: "uid", recurrenceId: "" };
  await assertSucceeds(setDoc(doc(owner, ...hiddenPath), hidden));
  await assertSucceeds(getDoc(doc(viewer, ...hiddenPath)));
  await assertFails(setDoc(doc(viewer, ...hiddenPath), hidden));
  await assertFails(getDoc(doc(outsider, ...hiddenPath)));
});
