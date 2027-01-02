import { collection, getDocs, doc, updateDoc, setDoc, deleteDoc, onSnapshot } from "firebase/firestore";
import { db } from "../../hooks/firebaseConfig";
import { API_BASE } from "../../config/api";
import { initializeNewChildTracker } from "../../utils/newChildTracker";
import { reserveChildTracker } from "../../utils/registration";

export const createChildrenSlice = (set, get) => {
  let childSettingsUnsubscribe = () => {};

  return ({

  children: [],
  activeChild: null,

  // ---------------------------------------------------------
  // LOAD CHILDREN FROM FAMILY GROUP (Firestore)
  // ---------------------------------------------------------
  loadChildrenFromFamilyGroup: async () => {
    const familyGroupId = get().familyGroupId;
    if (!familyGroupId) return [];

    const ref = collection(db, "familyGroups", familyGroupId, "children");
    const snap = await getDocs(ref);

    const children = snap.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    set({ children });
    return children;
  },

  watchActiveChildSettings: () => {
    childSettingsUnsubscribe();
    const familyGroupId = get().familyGroupId;
    const childId = get().activeChild;
    if (!familyGroupId || !childId) {
      childSettingsUnsubscribe = () => {};
      return childSettingsUnsubscribe;
    }
    const childRef = doc(
      db,
      "familyGroups",
      familyGroupId,
      "children",
      childId
    );
    const unsubscribe = onSnapshot(
      childRef,
      (snapshot) => {
        if (!snapshot.exists()) return;
        const persisted = snapshot.data();
        if (get().activeChild !== childId ||
            get().familyGroupId !== familyGroupId) return;
        set((state) => ({
          children: state.children.map((child) =>
            child.id === childId
              ? {
                  ...child,
                  allowRewardRequests:
                    persisted.allowRewardRequests !== false,
                }
              : child
          ),
        }));
      },
      (error) => {
        console.error(
          "Could not watch active child settings:",
          error.code
        );
      }
    );
    childSettingsUnsubscribe = unsubscribe;
    return () => {
      if (childSettingsUnsubscribe === unsubscribe) {
        unsubscribe();
        childSettingsUnsubscribe = () => {};
      }
    };
  },

  // ---------------------------------------------------------
  // LOAD ACTIVE CHILD ON LOGIN
  // ---------------------------------------------------------
  loadActiveChildOnLogin: async () => {
    const children = get().children.length
      ? get().children
      : await get().loadChildrenFromFamilyGroup();
    const current = get().activeChild;

    const selected = children.some(child => child.id === current) ? current : children[0]?.id || null;
    set({ activeChild: selected });
    return selected;
  },

  // ---------------------------------------------------------
  // SET ACTIVE CHILD
  // ---------------------------------------------------------
setActiveChild: (childId) => {
  console.log("Current", get().activeChild);
  console.log("Requested", childId);

  if (get().activeChild !== childId) {
    set({
      activeChild: childId,
      loadingData: Boolean(childId),
    });
  }
},

  addChild: async (child) => {
    const { familyGroupId, encryptionKey, userProfile, deviceId } = get();
    if (!familyGroupId || !encryptionKey) {
      throw new Error("The family or its encryption key is unavailable. Sign in again and retry.");
    }
    if (get().isViewer()) throw new Error("Only an owner or editor can add a child.");
    const reservation = await reserveChildTracker();
    if (reservation.familyGroupId !== familyGroupId ||
        get().familyGroupId !== familyGroupId || get().userProfile?.uid !== userProfile?.uid) {
      throw new Error("The signed-in family changed while adding the child. Reload the family to continue.");
    }
    const childRef = doc(db, "familyGroups", familyGroupId, "children", reservation.childId);
    await initializeNewChildTracker({
      apiBase: API_BASE,
      childId: childRef.id,
      familyGroupId,
      encryptionKey,
      userId: userProfile?.uid,
      deviceId
    });
    await setDoc(childRef, child);
    if (get().familyGroupId !== familyGroupId || get().userProfile?.uid !== userProfile?.uid) {
      throw new Error("The signed-in family changed while adding the child. Reload the family to continue.");
    }
    set(state => ({
      children: [...state.children, { ...child, id: childRef.id }],
      ...(!state.activeChild ? { activeChild: childRef.id, loadingData: true } : {})
    }));
    return childRef.id;
  },

  // ---------------------------------------------------------
  // UPDATE CHILD (Firestore + KV + local)
  // ---------------------------------------------------------
  updateChild: async (childId, updates) => {
    const familyGroupId = get().familyGroupId;
    if (!familyGroupId) return;

    // 1️⃣ Update Firestore
    const childRef = doc(db, "familyGroups", familyGroupId, "children", childId);
    await updateDoc(childRef, updates);

    // 2️⃣ Update local Zustand state
    set(state => ({
      children: state.children.map(c =>
        c.id === childId ? { ...c, ...updates } : c
      )
    }));

    // 3️⃣ Save to KV (only if active child)
    const activeChild = get().activeChild;
    if (activeChild === childId) {
      await get().saveToKV(childId);
    }

    // 4️⃣ If relationships changed → update familyMembers
    if (updates.relationships) {
      const familyMembers = get().familyMembers;
      const updatedMembers = familyMembers.map(m => ({
        ...m,
        relationship: updates.relationships[m.uid] || m.relationship || ""
      }));

      set({ familyMembers: updatedMembers });
    }
  },

  // ---------------------------------------------------------
  // DELETE CHILD (Firestore + local)
  // ---------------------------------------------------------
  deleteChild: async (childId) => {
    const familyGroupId = get().familyGroupId;
    if (!familyGroupId) return;

    const childRef = doc(db, "familyGroups", familyGroupId, "children", childId);
    await deleteDoc(childRef);

    // Update local state
    set(state => ({
      children: state.children.filter(c => c.id !== childId)
    }));

    // Reset active child if needed
    if (get().activeChild === childId) {
      const remaining = get().children;
      set({ activeChild: remaining[0]?.id || null });
    }
  }

  });
};
