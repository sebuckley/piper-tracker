import { workerFetch } from "../../utils/workerFetch";
import { API_BASE } from "../../config/api";
import { auth } from "../../hooks/firebaseConfig";
import { normalizeSports, syncSportsWithTemplates } from "./sportsSlice";
import { POCKET_MONEY_REWARD_ID, pocketMoneyReward } from "../../data/rewardsData";
import {
  hashText,
  isLegacyTrackerState,
  prepareLegacyMigration
} from "../../utils/legacyTrackerMigration";
import {
  encryptPayload,
  decryptPayload,
  base64ToBytes
} from "../../utils/crypto";

export const createSyncSlice = (set, get) => {
  let loadVersion = 0;

  const activeLoads = new Map();
  const revisions = new Map();
  const saveChains = new Map();
  const pendingSnapshots = new Map();

  return ({

    loadingData: true,
    trackerLoadError: null,
    trackerSaveError: null,
    trackerPendingSaves: 0,
    loadedTrackerChildId: null,
    trackerStateExtras: {},

    // ---------------------------------------------------------
    // LOAD TRACKER STATE FROM KV (per child)
    // ---------------------------------------------------------

    loadFromKV(childId) {
      if (!childId) {
        console.warn("[Login:KV] Skipped: no active child");
        return Promise.resolve(false);
      }

      const pending = activeLoads.get(childId);

      if (
        pending &&
        pending.version === loadVersion &&
        pending.user === auth.currentUser &&
        pending.uid === get().userProfile?.uid &&
        pending.family === get().familyGroupId
      ) {
        return pending.promise;
      }

      const version = ++loadVersion;
      const loadUser = auth.currentUser;
      const loadUid = get().userProfile?.uid;
      const loadFamily = get().familyGroupId;

      const load = (async () => {
        const current = () =>
          version === loadVersion &&
          get().activeChild === childId &&
          auth.currentUser === loadUser &&
          get().userProfile?.uid === loadUid &&
          get().familyGroupId === loadFamily;

        const fail = (message) => {
          console.error(`[Login:KV] ${message}`);

          if (current()) {
            set({
              loadingData: false,
              trackerLoadError: message,
              loadedTrackerChildId: null
            });
          }

          return false;
        };

        const pendingSave = saveChains.get(childId);

        if (pendingSave) {
          await pendingSave;
        }

        if (get().trackerSaveError) {
          return false;
        }

        if (!current()) {
          return false;
        }

        set({
          loadingData: true,
          trackerLoadError: null,
          loadedTrackerChildId: null
        });

        console.info("[Login:KV] Fetching child state");

        let res;
        let originalText;
        let record;

        try {
          res = await workerFetch(
            `${API_BASE}/api/state/${childId}`,
            {},
            loadUser
          );

          if (!res.ok) {
            return fail(
              `State request failed (HTTP ${res.status}).`
            );
          }

          originalText = await res.text();
          record = JSON.parse(originalText);
        } catch {
          return fail(
            "Unable to fetch or parse the saved state."
          );
        }

        const d1 =
          res.headers.get("X-Tracker-Storage") === "d1";

        let revision =
          res.headers.get("X-Tracker-Revision");

        if (
          d1 &&
          (!revision ||
            !/^"[0-9a-f-]{36}"$/.test(revision))
        ) {
          return fail(
            "Tracker revision is missing. No data was changed."
          );
        }

        const encryptionKey = get().encryptionKey;

        if (!encryptionKey) {
          return fail(
            "Family encryption key is missing."
          );
        }

        let rawKeyBytes;

        try {
          rawKeyBytes =
            typeof encryptionKey === "string"
              ? base64ToBytes(encryptionKey)
              : encryptionKey;
        } catch {
          return fail(
            "Family encryption key has an invalid encoding."
          );
        }

        let cloud;

        try {
          if (isLegacyTrackerState(record)) {
            console.info(
              "[Login:KV] Legacy state found; encrypting and verifying before migration"
            );

            const payload = await prepareLegacyMigration(
              record,
              rawKeyBytes
            );

            if (!current()) {
              return false;
            }

            const migrated = {
              meta: {
                version: 1,
                updatedAt: new Date().toISOString(),
                updatedBy: get().userProfile?.uid,
                familyGroupId: get().familyGroupId,
                childId,
                deviceId: get().deviceId,
                appVersion: "1.0.0"
              },
              payload
            };

            const response = await workerFetch(
              `${API_BASE}/api/state/${childId}/migrate`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  ...(d1
                    ? { "If-Match": revision }
                    : {})
                },
                body: JSON.stringify({
                  originalHash: await hashText(
                    originalText
                  ),
                  record: migrated
                })
              },
              loadUser
            );

            if (!response.ok) {
              return fail(
                `Legacy migration failed (HTTP ${response.status}); saved data has not been loaded.`
              );
            }

            if (d1) {
              revision = response.headers.get(
                "X-Tracker-Revision"
              );

              if (
                !revision ||
                !/^"[0-9a-f-]{36}"$/.test(revision)
              ) {
                return fail(
                  "Migration result could not be confirmed. Reload before continuing."
                );
              }
            }

            console.info(
              "[Login:KV] Backup created and encrypted state saved; verifying storage"
            );

            let verified = false;

            for (
              let attempt = 0;
              attempt < 14;
              attempt++
            ) {
              const check = await workerFetch(
                `${API_BASE}/api/state/${childId}`,
                {},
                loadUser
              );

              if (!check.ok) {
                return fail(
                  `Migration verification failed (HTTP ${check.status}).`
                );
              }

              const saved = await check.json();

              if (
                JSON.stringify(saved.payload) ===
                JSON.stringify(payload)
              ) {
                const restored = await decryptPayload(
                  saved.payload,
                  rawKeyBytes
                );

                verified =
                  JSON.stringify(restored) ===
                  JSON.stringify(record);

                if (verified) {
                  break;
                }
              }

              if (!current()) {
                return false;
              }

              await new Promise((resolve) =>
                setTimeout(resolve, 5000)
              );
            }

            if (!verified) {
              return fail(
                "Migration could not be verified yet. Retry after storage has updated."
              );
            }

            await new Promise((resolve) =>
              setTimeout(resolve, 1100)
            );

            if (!current()) {
              return false;
            }

            cloud = record;

            console.info(
              "[Login:KV] Migration verified"
            );
          } else {
            if (!record?.payload) {
              return fail(
                "Unrecognized or missing tracker state; no data was changed."
              );
            }

            console.info(
              "[Login:KV] Decrypting child state"
            );

            cloud = await decryptPayload(
              record.payload,
              rawKeyBytes
            );
          }
        } catch {
          return fail(
            "Unable to decrypt or migrate the saved state. No empty data will be saved."
          );
        }

        if (!current()) {
          return false;
        }

        if (
          !cloud ||
          typeof cloud !== "object" ||
          Array.isArray(cloud)
        ) {
          return fail(
            "Saved tracker state has an invalid format."
          );
        }

        console.info(
          "[Login:KV] Applying child state"
        );

        const next = {};

        // ---------------------------------------------------------
        // RECOGNISED TRACKER FIELDS
        // ---------------------------------------------------------

        const knownFields = new Set([
          "sportsClasses",
          "behaviourLogs",
          "achievements",
          "rewards",
          "routines",
          "starBalance",
          "rewardLogs",
          "sportsFeedback",
          "bankAccounts",

          // Chores
          "chores",
          "choreRecords"
        ]);

        next.trackerStateExtras = Object.fromEntries(
          Object.entries(cloud).filter(
            ([key]) => !knownFields.has(key)
          )
        );

        // ---------------------------------------------------------
        // EXISTING TRACKER DATA
        // ---------------------------------------------------------

        if (Array.isArray(cloud.sportsClasses)) {
          next.sportsClasses = normalizeSports(
            cloud.sportsClasses
          );
        }

        if (Array.isArray(cloud.behaviourLogs)) {
          next.behaviourLogs = cloud.behaviourLogs;
        }

        if (Array.isArray(cloud.achievements)) {
          next.achievements = cloud.achievements;
        }

        if (Array.isArray(cloud.rewards)) {
          next.rewards = cloud.rewards.some(
            (reward) =>
              reward.id === POCKET_MONEY_REWARD_ID
          )
            ? cloud.rewards
            : [
                pocketMoneyReward,
                ...cloud.rewards
              ];
        }

        if (Array.isArray(cloud.routines)) {
          next.routines = cloud.routines;
        }

        if (Array.isArray(cloud.rewardLogs)) {
          next.rewardLogs = cloud.rewardLogs;
        }

        if (Array.isArray(cloud.sportsFeedback)) {
          next.sportsFeedback =
            cloud.sportsFeedback;
        }

        if (cloud.starBalance !== undefined) {
          next.starBalance = Number(
            cloud.starBalance
          );
        }

        // ---------------------------------------------------------
        // BANK ACCOUNTS
        // ---------------------------------------------------------

        next.bankAccounts =
          cloud.bankAccounts ?? {};

        // ---------------------------------------------------------
        // CHORES
        // ---------------------------------------------------------

        // Always initialise these arrays.
        // This prevents another child's chores remaining
        // visible when the selected child has none.

        next.chores = Array.isArray(cloud.chores)
          ? cloud.chores
          : [];

        next.choreRecords = Array.isArray(
          cloud.choreRecords
        )
          ? cloud.choreRecords
          : [];

        // ---------------------------------------------------------
        // APPLY LOADED DATA
        // ---------------------------------------------------------

        revisions.set(
          childId,
          d1 ? revision : null
        );

        set({
          ...next,
          loadedTrackerChildId: childId
        });

        // ---------------------------------------------------------
        // SPORTS TEMPLATE SYNCHRONISATION
        // ---------------------------------------------------------

        if (get().sportsClasses?.length) {
          try {
            console.info(
              "[Login:KV] Synchronizing sport templates"
            );

            if (!get().defaultSports?.length) {
              await get().loadDefaultSports();
            }

            const { sports, changed } =
              syncSportsWithTemplates(
                get().sportsClasses,
                get().defaultSports
              );

            if (changed) {
              console.info(
                "[Login:KV] Sport structure changed; saving updates"
              );

              set({
                sportsClasses: sports
              });

              await get().saveToKV(childId);
            }

            console.info(
              "[Login:KV] Sport template synchronization completed"
            );
          } catch {
            console.warn(
              "[Login:KV] Sport template synchronization failed"
            );
          }
        }

        if (current()) {
          set({
            loadingData: false
          });
        }

        console.info(
          "[Login:KV] Child state load completed"
        );

        return true;
      })()
        .catch(() => {
          console.error(
            "[Login:KV] Unexpected error loading child state"
          );

          if (
            version === loadVersion &&
            get().activeChild === childId &&
            auth.currentUser === loadUser &&
            get().userProfile?.uid === loadUid &&
            get().familyGroupId === loadFamily
          ) {
            set({
              loadingData: false,
              trackerLoadError:
                "Unable to load saved data. Check the console and retry.",
              loadedTrackerChildId: null
            });
          }

          return false;
        })
        .finally(() => {
          if (
            activeLoads.get(childId)?.promise ===
            load
          ) {
            activeLoads.delete(childId);
          }
        });

      activeLoads.set(childId, {
        version,
        user: loadUser,
        uid: loadUid,
        family: loadFamily,
        promise: load
      });

      return load;
    },

    // ---------------------------------------------------------
    // SAVE TRACKER STATE TO KV (per child)
    // ---------------------------------------------------------

    saveToKV(childId) {
      if (!childId) {
        return Promise.resolve(false);
      }

      const state = get();

      if (state.trackerSaveError) {
        return Promise.resolve(false);
      }

      if (
        state.activeChild !== childId ||
        state.loadedTrackerChildId !== childId
      ) {
        console.error(
          "[Login:KV] Save blocked: child state has not been successfully loaded"
        );

        return Promise.resolve(false);
      }

      const snapshot = {
        childId,
        familyGroupId: state.familyGroupId,
        uid: state.userProfile?.uid,
        authUser: auth.currentUser,
        deviceId: state.deviceId,
        encryptionKey: state.encryptionKey,

        data: structuredClone({
          ...state.trackerStateExtras,

          sportsClasses: state.sportsClasses,
          behaviourLogs: state.behaviourLogs,
          achievements: state.achievements,
          rewards: state.rewards,
          routines: state.routines,
          starBalance: state.starBalance,
          rewardLogs: state.rewardLogs,
          sportsFeedback: state.sportsFeedback,

          // Bank accounts
          bankAccounts: state.bankAccounts,

          // Chores
          chores: state.chores ?? [],
          choreRecords: state.choreRecords ?? []
        })
      };

      const previousSnapshot =
        pendingSnapshots.get(childId);

      if (
        previousSnapshot &&
        (
          previousSnapshot.uid !== snapshot.uid ||
          previousSnapshot.authUser?.uid !==
            snapshot.authUser?.uid ||
          previousSnapshot.familyGroupId !==
            snapshot.familyGroupId
        )
      ) {
        console.error(
          "[Tracker] Save blocked: unsaved changes belong to another account"
        );

        set({
          trackerSaveError: {
            childId,
            message:
              "Unsaved changes belong to another account. Sign in as that account to recover them."
          }
        });

        return Promise.resolve(false);
      }

      pendingSnapshots.set(
        childId,
        snapshot
      );

      set((current) => ({
        trackerPendingSaves:
          current.trackerPendingSaves + 1
      }));

      const previous =
        saveChains.get(childId) ||
        Promise.resolve();

      const save = previous
        .then(async () => {
          if (get().trackerSaveError) {
            return false;
          }

          if (
            !snapshot.encryptionKey ||
            !snapshot.uid ||
            snapshot.authUser?.uid !==
              snapshot.uid ||
            get().familyGroupId !==
              snapshot.familyGroupId ||
            get().userProfile?.uid !==
              snapshot.uid
          ) {
            throw new Error(
              "The account or encryption key changed before saving."
            );
          }

          if (!revisions.has(childId)) {
            throw new Error(
              "The tracker has not been loaded."
            );
          }

          const rawKey =
            typeof snapshot.encryptionKey ===
            "string"
              ? base64ToBytes(
                  snapshot.encryptionKey
                )
              : snapshot.encryptionKey;

          const payload = await encryptPayload(
            snapshot.data,
            rawKey
          );

          if (
            get().familyGroupId !==
              snapshot.familyGroupId ||
            get().userProfile?.uid !==
              snapshot.uid
          ) {
            throw new Error(
              "The account changed before saving."
            );
          }

          const revision =
            revisions.get(childId);

          const response = await workerFetch(
            `${API_BASE}/api/state/${childId}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                ...(revision
                  ? { "If-Match": revision }
                  : {})
              },
              body: JSON.stringify({
                meta: {
                  version: 1,
                  updatedAt:
                    new Date().toISOString(),
                  updatedBy: snapshot.uid,
                  familyGroupId:
                    snapshot.familyGroupId,
                  childId,
                  deviceId: snapshot.deviceId,
                  appVersion: "1.0.0"
                },
                payload
              })
            },
            snapshot.authUser
          );

          if (!response.ok) {
            throw new Error(
              response.status === 409
                ? "This tracker was changed elsewhere. Your local changes have not been saved."
                : `The tracker save could not be confirmed (HTTP ${response.status}).`
            );
          }

          if (revision) {
            const nextRevision =
              response.headers.get(
                "X-Tracker-Revision"
              );

            if (
              !nextRevision ||
              !/^"[0-9a-f-]{36}"$/.test(
                nextRevision
              )
            ) {
              throw new Error(
                "The tracker save could not be confirmed."
              );
            }

            revisions.set(
              childId,
              nextRevision
            );
          }

          if (
            pendingSnapshots.get(childId) ===
            snapshot
          ) {
            pendingSnapshots.delete(
              childId
            );
          }

          return true;
        })
        .catch((error) => {
          console.error(
            "[Tracker] Save failed",
            error.message
          );

          set({
            trackerSaveError: {
              childId,
              message: error.message
            }
          });

          return false;
        })
        .finally(() => {
          set((current) => ({
            trackerPendingSaves: Math.max(
              0,
              current.trackerPendingSaves - 1
            )
          }));

          if (
            saveChains.get(childId) === save
          ) {
            saveChains.delete(childId);
          }
        });

      saveChains.set(childId, save);

      return save;
    },

    // ---------------------------------------------------------
    // EXPORT UNSAVED TRACKER DATA
    // ---------------------------------------------------------

    exportUnsavedTracker: async () => {
      if (!pendingSnapshots.size) {
        throw new Error(
          "No unsaved tracker snapshot is available."
        );
      }

      const records = [];

      for (
        const snapshot of pendingSnapshots.values()
      ) {
        if (
          !snapshot.uid ||
          !auth.currentUser ||
          auth.currentUser.uid !==
            snapshot.uid
        ) {
          throw new Error(
            "Sign in as the account that made the changes to export them."
          );
        }

        if (!snapshot.encryptionKey) {
          throw new Error(
            "A tracker encryption key is unavailable."
          );
        }

        const key =
          typeof snapshot.encryptionKey ===
          "string"
            ? base64ToBytes(
                snapshot.encryptionKey
              )
            : snapshot.encryptionKey;

        const payload = await encryptPayload(
          snapshot.data,
          key
        );

        records.push({
          meta: {
            childId: snapshot.childId,
            familyGroupId:
              snapshot.familyGroupId,
            exportedAt:
              new Date().toISOString()
          },
          payload
        });
      }

      return JSON.stringify({
        version: 1,
        records
      });
    },

    // ---------------------------------------------------------
    // DISCARD UNSAVED TRACKER DATA
    // ---------------------------------------------------------

    discardUnsavedTracker: () => {
      if (get().trackerPendingSaves) {
        throw new Error(
          "Wait for pending saves to finish."
        );
      }

      for (
        const snapshot of pendingSnapshots.values()
      ) {
        if (
          !snapshot.uid ||
          !auth.currentUser ||
          auth.currentUser.uid !==
            snapshot.uid
        ) {
          throw new Error(
            "Sign in as the account that made the changes to discard them."
          );
        }
      }

      for (
        const childId of pendingSnapshots.keys()
      ) {
        revisions.delete(childId);
      }

      pendingSnapshots.clear();

      set({
        trackerSaveError: null
      });
    },

    trackerRevisionFor: (childId) =>
      revisions.get(childId),

    // ---------------------------------------------------------
    // DEV RESET (KV only)
    // ---------------------------------------------------------

    resetAllDev: async () => {
      if (!import.meta.env.DEV) {
        return;
      }

      const uid =
        get().userProfile?.uid;

      const childId =
        get().activeChild;

      localStorage.removeItem(
        "piper-tracker"
      );

      if (childId) {
        const revision =
          revisions.get(childId);

        const response = await workerFetch(
          `${API_BASE}/api/state/${childId}`,
          {
            method: "DELETE",
            headers: revision
              ? { "If-Match": revision }
              : {}
          }
        );

        if (!response.ok) {
          throw new Error(
            `Could not reset the tracker (HTTP ${response.status}).`
          );
        }
      }

      if (uid) {
        const response = await workerFetch(
          `${API_BASE}/api/user/${uid}`,
          {
            method: "DELETE"
          }
        );

        if (!response.ok) {
          throw new Error(
            `Could not reset the user record (HTTP ${response.status}).`
          );
        }
      }

      set((state) => ({
        ...state,

        activeChild: null,

        behaviourLogs: [],
        achievements: [],
        routines: [],
        rewardLogs: [],
        starBalance: 0,

        sportsClasses:
          state.sportsClasses,

        rewards:
          state.rewards,

        // Bank accounts
        bankAccounts: {},

        // Chores
        chores: [],
        choreRecords: []
      }));
    }

  });
};