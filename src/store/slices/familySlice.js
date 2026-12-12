// src/store/slices/createFamilySlice.js

import {
  doc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";

import { db } from "../../hooks/firebaseConfig";
import { familyRequest } from "../../utils/familyInvitations";

export const createFamilySlice = (set, get) => ({

  // ---------------------------------------------------------
  // STATE
  // ---------------------------------------------------------
  familyGroupId: null,
  familyMembers: [],     // [{ uid, email, role, name, avatarUrl }]
  encryptionKey: null,
  invites: [],
  children: [],
  // ---------------------------------------------------------
  // LOAD INVITES
  // ---------------------------------------------------------
  loadInvites: async (uid) => {
    if (!uid) return [];

    const inviteQuery = query(
      collection(db, "invites"),
      where("email", "==", get().userProfile?.email?.toLowerCase() || "")
    );

    const snap = await getDocs(inviteQuery);

    const invites = snap.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    set({ invites });

    return invites;
  },

  // ---------------------------------------------------------
  // LOAD FAMILY GROUP
  // ---------------------------------------------------------
  loadFamilyGroup: async (uid) => {
    if (!uid) return;

    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) throw new Error("User profile is missing. Contact an administrator.");
    const userData = userSnap.data();

    const userEmail = userData.email || "";
    const userRole = userData.role || "owner";
    const familyGroupId = userData.familyGroupId;

    // -------------------------------------------------------
    // CREATE NEW FAMILY GROUP
    // -------------------------------------------------------
    if (!familyGroupId) throw new Error("Family assignment is missing. Contact an administrator.");

    // -------------------------------------------------------
    // LOAD EXISTING FAMILY GROUP
    // -------------------------------------------------------
    const groupRef = doc(db, "familyGroups", familyGroupId);
    const groupSnap = await getDoc(groupRef);

    if (!groupSnap.exists()) throw new Error("Family group is missing. Contact an administrator.");

    const groupData = groupSnap.data();

    // Ensure encryptionKey exists
    const encryptionKey = groupData.encryptionKey;
    if (!encryptionKey) throw new Error("Family encryption key is missing. Contact an administrator.");

    // -------------------------------------------------------
    // ENRICH MEMBERS
    // -------------------------------------------------------
    const rawMembers = groupData.members || [];
    const enrichedMembers = [];

    for (const m of rawMembers) {
      const profile = m.uid === uid ? userData : {};

      enrichedMembers.push({
        uid: m.uid,
        email: m.email || profile.email || "",
        role: m.role || "viewer",
        name: profile.name || profile.preferredName || m.email.split("@")[0],
        avatarUrl: profile.avatarUrl || null,
        relationshipRole: typeof m.relationshipRole === "string" ? m.relationshipRole : "",
        knownAs: typeof m.knownAs === "string" ? m.knownAs : ""
      });
    }

    // Ensure current user is included
    if (!enrichedMembers.some(m => m.uid === uid)) {
      enrichedMembers.push({
        uid,
        email: userEmail,
        role: userRole,
        name: userData.name || userEmail.split("@")[0],
        avatarUrl: userData.avatarUrl || null
      });

    }

    set({
      familyGroupId,
      familyMembers: enrichedMembers,
      encryptionKey
    });
  },

  // ---------------------------------------------------------
  // UPDATE MEMBER NAME
  // ---------------------------------------------------------
  updateFamilyMemberName: async (memberUid, newName) => {
    const { familyGroupId, familyMembers } = get();
    if (!familyGroupId) return;

    const userRef = doc(db, "users", memberUid);
    await updateDoc(userRef, { name: newName });

    const updatedMembers = familyMembers.map(m =>
      m.uid === memberUid ? { ...m, name: newName } : m
    );

    const groupRef = doc(db, "familyGroups", familyGroupId);
    await updateDoc(groupRef, { members: updatedMembers });

    set({ familyMembers: updatedMembers });
  },

  // ---------------------------------------------------------
  // INVITES
  // ---------------------------------------------------------
  inviteFamilyMember: async (email, role = "editor", relationship = {}) => {
    const { role: relationshipRole = "", knownAs = "" } = relationship || {};
    return familyRequest("create-invitation", { email, role, relationship: relationshipRole, knownAs });
  },

  // Saves how the signed-in member is known (e.g. Dad / "Daddy"); works for every role.
  updateMyRelationship: async ({ role = "", knownAs = "" } = {}) => {
    await familyRequest("update-my-relationship", { relationship: role, knownAs });
    const uid = get().user?.uid;
    set(state => ({
      familyMembers: state.familyMembers.map(member =>
        member.uid === uid ? { ...member, relationshipRole: role, knownAs: knownAs.trim() } : member)
    }));
  },

  listFamilyInvitations: async () => familyRequest("list-invitations", {}),

  revokeFamilyInvitation: async id => familyRequest("revoke-invitation", { id }),

  acceptInvite: async key => {
    const result = await familyRequest("accept-invitation", { key });
    if (result.accepted !== true) throw new Error("The invitation result could not be confirmed. Please retry.");
    return true;
  },

  // ---------------------------------------------------------
  // UPDATE MEMBER ROLE
  // ---------------------------------------------------------
  updateFamilyMemberRole: async (memberUid, newRole) => {
    await familyRequest("change-member", { uid: memberUid, role: newRole });
    await get().loadFamilyGroup(get().user.uid);
  },
  


});
