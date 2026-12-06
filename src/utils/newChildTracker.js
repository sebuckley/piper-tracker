import { workerFetch } from "./workerFetch";
import { pocketMoneyReward } from "../data/rewardsData";
import { base64ToBytes, encryptPayload } from "./crypto";

export async function initializeNewChildTracker({ apiBase, childId, familyGroupId, encryptionKey, userId, deviceId }) {
  if (!childId || !familyGroupId || !encryptionKey) {
    throw new Error("Cannot create a tracker without a child ID and family encryption key.");
  }

  const url = `${apiBase}/api/state/${encodeURIComponent(childId)}`;
  const existing = await workerFetch(url);
  if (!existing.ok) throw new Error(`Could not check the new tracker (HTTP ${existing.status}).`);
  const record = await existing.json();
  if (!record || typeof record !== "object" || Array.isArray(record) || Object.keys(record).length !== 0) {
    throw new Error("A tracker already exists for this child ID. No data was changed.");
  }

  const state = {
    sportsClasses: [],
    behaviourLogs: [],
    achievements: [],
    rewards: [pocketMoneyReward],
    routines: [],
    starBalance: 0,
    rewardLogs: [],
    sportsFeedback: [],
    bankAccounts: {}
  };
  const rawKey = typeof encryptionKey === "string" ? base64ToBytes(encryptionKey) : encryptionKey;
  const payload = await encryptPayload(state, rawKey);
  const meta = {
    version: 1,
    updatedAt: new Date().toISOString(),
    updatedBy: userId,
    familyGroupId,
    childId,
    deviceId,
    appVersion: "1.0.0"
  };
  const response = await workerFetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "If-None-Match": "*" },
    body: JSON.stringify({ meta, payload })
  });
  if (!response.ok) throw new Error(`Could not create the new tracker (HTTP ${response.status}).`);
}
