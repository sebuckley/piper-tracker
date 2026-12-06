import { workerFetch } from "../../utils/workerFetch";
import { API_BASE } from "../../config/api";

export const createResetSlice = (set, get) => ({

resetAllDev: async () => {
  if (!import.meta.env.DEV) return;

  const { user, adminProfile } = get();
  if (!user || adminProfile?.uid !== user.uid || !adminProfile.isSuperAdmin) {
    throw new Error("Only a super admin can reset all development data.");
  }
  const childId = get().activeChild;

  console.log("Resetting all dev data");

  // Delete Firestore child + user
  if (childId) {
    const revision = get().trackerRevisionFor(childId);
    const response = await workerFetch(`${API_BASE}/api/state/${childId}`, {
      method: "DELETE",
      headers: revision ? { "If-Match": revision } : {}
    });
    if (!response.ok) throw new Error(`Could not reset the tracker (HTTP ${response.status}).`);
  }

  // Delete ALL KV pending submissions
  const response = await workerFetch(`${API_BASE}/api/admin/pending/all`, { method: "DELETE" });
  if (!response.ok) throw new Error(`Could not reset pending submissions (HTTP ${response.status}).`);

  // Reset local state
  set(state => ({
    ...state,
    behaviourLogs: [],
    achievements: [],
    routines: [],
    rewardLogs: [],
    starBalance: 0,
    sportsClasses: [],
    rewards: [],
  
  }));
}


});
