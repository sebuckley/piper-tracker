import { nanoid } from "nanoid";

/* =========================================================
   HELPERS
========================================================= */

const EMPTY_ARRAY = [];

const roundMoney = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const dateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const validDateKey = (value) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T12:00:00`);

  return (
    !Number.isNaN(date.getTime()) &&
    dateKey(date) === value
  );
};

const getChores = (state) =>
  Array.isArray(state.chores) ? state.chores : EMPTY_ARRAY;

const getRecords = (state) =>
  Array.isArray(state.choreRecords)
    ? state.choreRecords
    : EMPTY_ARRAY;

const isViewer = (state) =>
  typeof state.isViewer === "function" &&
  state.isViewer();

const canManage = (state) =>
  Boolean(state.activeChild) && !isViewer(state);

const errorResult = (error) => ({
  ok: false,
  error,
});

const successResult = (extra = {}) => ({
  ok: true,
  ...extra,
});

const getAuditAdd = (state) => ({
  addedBy: state.user?.email ?? "unknown",
  addedAt: Date.now(),
  addedDeviceId: state.deviceId ?? null,
});

const getAuditUpdate = (state) => ({
  updatedBy: state.user?.email ?? "unknown",
  updatedAt: Date.now(),
  updatedDeviceId: state.deviceId ?? null,
});

const isDueOnDate = (chore, key) => {
  if (!validDateKey(key)) return false;

  if (chore.active === false) return false;

  if (chore.createdDate && key < chore.createdDate) {
    return false;
  }

  if (chore.frequency === "daily") {
    return true;
  }

  if (chore.frequency === "once") {
    return chore.dueDate === key;
  }

  if (chore.frequency === "weekly") {
    const day = new Date(`${key}T12:00:00`).getDay();

    return (
      Array.isArray(chore.days) &&
      chore.days.includes(day)
    );
  }

  return false;
};

const getRecordForDate = (records, choreId, key) =>
  records.find(
    (record) =>
      record.choreId === choreId &&
      record.date === key
  ) || null;

const normaliseReward = (data) => {
  const rewardType = ["none", "stars", "money"].includes(
    data.rewardType
  )
    ? data.rewardType
    : "none";

  const amount =
    rewardType === "none"
      ? 0
      : Number(data.rewardAmount);

  if (
    rewardType !== "none" &&
    (!Number.isFinite(amount) || amount <= 0)
  ) {
    return {
      ok: false,
      error: "Enter a valid reward amount.",
    };
  }

  if (
    rewardType === "stars" &&
    !Number.isInteger(amount)
  ) {
    return {
      ok: false,
      error: "Stars must be a whole number.",
    };
  }

  if (
    rewardType === "money" &&
    Math.abs(amount * 100 - Math.round(amount * 100)) >
      0.000001
  ) {
    return {
      ok: false,
      error: "Money must have no more than two decimal places.",
    };
  }

  return {
    ok: true,
    rewardType,
    rewardAmount:
      rewardType === "money"
        ? roundMoney(amount)
        : amount,
  };
};

const normaliseChore = (data, existing = null) => {
  const title = String(data.title ?? "").trim();

  if (!title) {
    return errorResult("Enter a chore name.");
  }

  const frequency = ["daily", "weekly", "once"].includes(
    data.frequency
  )
    ? data.frequency
    : "daily";

  const days = Array.isArray(data.days)
    ? [
        ...new Set(
          data.days
            .map(Number)
            .filter(
              (day) =>
                Number.isInteger(day) &&
                day >= 0 &&
                day <= 6
            )
        ),
      ]
    : [];

  if (frequency === "weekly" && days.length === 0) {
    return errorResult("Choose at least one day.");
  }

  const dueDate =
    frequency === "once"
      ? String(data.dueDate ?? "")
      : "";

  if (frequency === "once" && !validDateKey(dueDate)) {
    return errorResult("Choose a valid due date.");
  }

  const reward = normaliseReward(data);

  if (!reward.ok) {
    return reward;
  }

  return successResult({
    chore: {
      ...(existing || {}),
      title,
      description: String(
        data.description ?? ""
      ).trim(),
      icon: String(data.icon || "🧹"),
      frequency,
      days: frequency === "weekly" ? days : [],
      dueDate,
      approvalRequired: Boolean(
        data.approvalRequired
      ),
      rewardType: reward.rewardType,
      rewardAmount: reward.rewardAmount,
      active:
        data.active === undefined
          ? existing?.active ?? true
          : Boolean(data.active),
    },
  });
};

/* =========================================================
   CHORES SLICE
========================================================= */

export const createChoresSlice = (set, get) => ({

  /* =========================================================
     STATE
  ========================================================= */

  chores: [],
  choreRecords: [],

  /* =========================================================
     PERSISTENCE
  ========================================================= */

  _persistChores: () => {
    const state = get();
    const childId = state.activeChild;

    if (
      childId &&
      typeof state.saveToKV === "function"
    ) {
      state.saveToKV(childId);
    }
  },

  /* =========================================================
     CREATE CHORE
  ========================================================= */

  createChore: (data = {}) => {
    const state = get();

    if (!canManage(state)) {
      return errorResult(
        "You do not have permission to create chores."
      );
    }

    const validated = normaliseChore(data);

    if (!validated.ok) {
      return validated;
    }

    const chore = {
      ...validated.chore,
      id: nanoid(),
      childId: state.activeChild,
      createdDate: dateKey(),
      ...getAuditAdd(state),
    };

    set((current) => ({
      chores: [
        ...getChores(current),
        chore,
      ],
    }));

    get()._persistChores();

    return successResult({ chore });
  },

  /* =========================================================
     UPDATE CHORE
  ========================================================= */

  updateChore: (choreId, updates = {}) => {
    const state = get();

    if (!canManage(state)) {
      return errorResult(
        "You do not have permission to edit chores."
      );
    }

    const existing = getChores(state).find(
      (chore) =>
        chore.id === choreId &&
        chore.childId === state.activeChild
    );

    if (!existing) {
      return errorResult("Chore not found.");
    }

    const validated = normaliseChore(
      {
        ...existing,
        ...updates,
      },
      existing
    );

    if (!validated.ok) {
      return validated;
    }

    const updatedChore = {
      ...validated.chore,
      id: existing.id,
      childId: existing.childId,
      createdDate: existing.createdDate,
      ...getAuditUpdate(state),
    };

    set((current) => ({
      chores: getChores(current).map((chore) =>
        chore.id === choreId
          ? updatedChore
          : chore
      ),
    }));

    get()._persistChores();

    return successResult({
      chore: updatedChore,
    });
  },

  /* =========================================================
     DELETE CHORE
  ========================================================= */

  deleteChore: (choreId) => {
    const state = get();

    if (!canManage(state)) {
      return errorResult(
        "You do not have permission to delete chores."
      );
    }

    const existing = getChores(state).find(
      (chore) =>
        chore.id === choreId &&
        chore.childId === state.activeChild
    );

    if (!existing) {
      return errorResult("Chore not found.");
    }

    set((current) => ({
      chores: getChores(current).filter(
        (chore) => chore.id !== choreId
      ),

      choreRecords: getRecords(current).filter(
        (record) =>
          !(
            record.choreId === choreId &&
            record.childId === state.activeChild
          )
      ),
    }));

    get()._persistChores();

    return successResult();
  },

  /* =========================================================
     COMPLETE CHORE
  ========================================================= */

completeChore: (choreId, key = dateKey()) => {
  const state = get();

  if (!state.activeChild) {
    return errorResult("No active child selected.");
  }

  if (!validDateKey(key)) {
    return errorResult("Invalid chore date.");
  }

  const chore = getChores(state).find(
    (item) =>
      item.id === choreId &&
      item.childId === state.activeChild
  );

  if (!chore) {
    return errorResult("Chore not found.");
  }

  if (!isDueOnDate(chore, key)) {
    return errorResult(
      "This chore is not scheduled for the selected date."
    );
  }

  const existing = getRecordForDate(
    getRecords(state),
    choreId,
    key
  );

  if (
    existing?.status === "completed" ||
    existing?.status === "pending"
  ) {
    return errorResult(
      "This chore has already been submitted."
    );
  }

  const now = Date.now();

  // Stars are only awarded immediately when
  // parent approval is not required.
  const shouldAwardStars =
    !chore.approvalRequired &&
    chore.rewardType === "stars" &&
    existing?.rewardIssued !== true;

  const starsToAward = shouldAwardStars
    ? Number(chore.rewardAmount || 0)
    : 0;

  if (
    shouldAwardStars &&
    (!Number.isFinite(starsToAward) || starsToAward < 0)
  ) {
    return errorResult("Invalid chore star reward.");
  }

  const record = {
    id: existing?.id || nanoid(),
    choreId,
    childId: state.activeChild,
    choreTitle: chore.title,
    choreIcon: chore.icon,
    date: key,

    status: chore.approvalRequired
      ? "pending"
      : "completed",

    completedAt: now,
    reviewedAt: null,
    stars: starsToAward,
    rewardType: chore.rewardType,
    rewardAmount: chore.rewardAmount,

    paid: false,
    paymentId: null,

    // Prevent the same chore completion
    // from issuing its reward twice.
    rewardIssued:
      existing?.rewardIssued === true ||
      shouldAwardStars,

    ...getAuditAdd(state),
  };

  // Save the chore completion record first.
  set((current) => ({
    choreRecords: [
      ...getRecords(current).filter(
        (item) =>
          !(
            item.choreId === choreId &&
            item.childId === state.activeChild &&
            item.date === key
          )
      ),
      record,
    ],
  }));

  get()._persistChores();

  // Update the existing star balance.
  // addStars() handles its own persistence.
  if (shouldAwardStars && starsToAward > 0) {
    get().addStars(starsToAward);
  }

  return successResult({ record });
},

  /* =========================================================
     APPROVE CHORE
  ========================================================= */

approveChore: (choreId, key = dateKey()) => {
  const state = get();

  if (!state.activeChild) {
    return errorResult("No active child selected.");
  }

  if (state.isViewer()) {
    return errorResult(
      "Only a parent can approve chores."
    );
  }

  if (!validDateKey(key)) {
    return errorResult("Invalid chore date.");
  }

  const chore = getChores(state).find(
    (item) =>
      item.id === choreId &&
      item.childId === state.activeChild
  );

  if (!chore) {
    return errorResult("Chore not found.");
  }

  const existing = getRecordForDate(
    getRecords(state),
    choreId,
    key
  );

  if (!existing) {
    return errorResult(
      "No chore completion found for this date."
    );
  }

  if (existing.status !== "pending") {
    return errorResult(
      "This chore is not awaiting approval."
    );
  }

  const shouldAwardStars =
    existing.rewardType === "stars" &&
    existing.rewardIssued !== true;

  const starsToAward = shouldAwardStars
    ? Number(existing.rewardAmount || 0)
    : 0;

  if (
    shouldAwardStars &&
    (!Number.isFinite(starsToAward) || starsToAward < 0)
  ) {
    return errorResult("Invalid chore star reward.");
  }

  const now = Date.now();

  const updatedRecord = {
    ...existing,

    status: "completed",
    reviewedAt: now,

    reviewedBy: state.user?.email ?? "unknown",
    reviewedDeviceId: state.deviceId ?? null,

    // Mark reward as issued to prevent duplicates.
    rewardIssued:
      existing.rewardIssued === true ||
      shouldAwardStars,
  };

  // Update the existing completion record.
  set((current) => ({
    choreRecords: getRecords(current).map((record) =>
      record.choreId === choreId &&
      record.childId === state.activeChild &&
      record.date === key
        ? updatedRecord
        : record
    ),
  }));

  // Persist the updated chore record.
  get()._persistChores();

  // Award stars using the existing Rewards slice.
  if (shouldAwardStars && starsToAward > 0) {
    get().addStars(starsToAward);
  }

  return successResult({
    record: updatedRecord,
  });
},

  /* =========================================================
     REJECT CHORE
  ========================================================= */

  rejectChore: (
    choreId,
    key = dateKey(),
    feedback = ""
  ) => {
    const state = get();

    if (!canManage(state)) {
      return errorResult(
        "Only an authorised adult can review chores."
      );
    }

    const existing = getRecordForDate(
      getRecords(state).filter(
        (record) =>
          record.childId === state.activeChild
      ),
      choreId,
      key
    );

    if (!existing || existing.status !== "pending") {
      return errorResult(
        "No pending chore submission found."
      );
    }

    const updatedRecord = {
      ...existing,
      status: "rejected",
      feedback: String(feedback).trim(),
      reviewedAt: Date.now(),
      ...getAuditUpdate(state),
    };

    set((current) => ({
      choreRecords: getRecords(current).map(
        (record) =>
          record.id === existing.id
            ? updatedRecord
            : record
      ),
    }));

    get()._persistChores();

    return successResult({
      record: updatedRecord,
    });
  },

  /* =========================================================
     GETTERS
  ========================================================= */

  getChores: () => {
    const state = get();

    return getChores(state).filter(
      (chore) =>
        chore.childId === state.activeChild
    );
  },

  getChore: (choreId) => {
    const state = get();

    return (
      getChores(state).find(
        (chore) =>
          chore.id === choreId &&
          chore.childId === state.activeChild
      ) || null
    );
  },

  getChoreRecords: () => {
    const state = get();

    return getRecords(state).filter(
      (record) =>
        record.childId === state.activeChild
    );
  },

  getChoreRecord: (choreId, key = dateKey()) => {
    const state = get();

    return getRecordForDate(
      getRecords(state).filter(
        (record) =>
          record.childId === state.activeChild
      ),
      choreId,
      key
    );
  },

  getChoresForDate: (key = dateKey()) => {
    const state = get();

    return getChores(state).filter(
      (chore) =>
        chore.childId === state.activeChild &&
        isDueOnDate(chore, key)
    );
  },

  getPendingChoreApprovals: () => {
    const state = get();

    return getRecords(state).filter(
      (record) =>
        record.childId === state.activeChild &&
        record.status === "pending"
    );
  },

  /* =========================================================
     EARNINGS
     Calculated only. No bank payment is issued.
  ========================================================= */

  getChoreEarnings: () => {
    const state = get();

    const completed = getRecords(state).filter(
      (record) =>
        record.childId === state.activeChild &&
        record.status === "completed" &&
        record.rewardType === "money"
    );

    const totalEarned = roundMoney(
      completed.reduce(
        (sum, record) =>
          sum + (Number(record.rewardAmount) || 0),
        0
      )
    );

    const totalPaid = roundMoney(
      completed
        .filter((record) => record.paid === true)
        .reduce(
          (sum, record) =>
            sum + (Number(record.rewardAmount) || 0),
          0
        )
    );

    return {
      totalEarned,
      totalPaid,
      pendingPayment: roundMoney(
        totalEarned - totalPaid
      ),
    };
  },

  getChoreEarningsForDate: (key = dateKey()) => {
    const state = get();

    return roundMoney(
      getRecords(state)
        .filter(
          (record) =>
            record.childId === state.activeChild &&
            record.date === key &&
            record.status === "completed" &&
            record.rewardType === "money"
        )
        .reduce(
          (sum, record) =>
            sum + (Number(record.rewardAmount) || 0),
          0
        )
    );
  },

  /* =========================================================
     SUMMARY
  ========================================================= */

  getChoreSummary: (key = dateKey()) => {
    const state = get();

    const chores = getChores(state).filter(
      (chore) =>
        chore.childId === state.activeChild &&
        isDueOnDate(chore, key)
    );

    const records = getRecords(state).filter(
      (record) =>
        record.childId === state.activeChild &&
        record.date === key
    );

    const completed = records.filter(
      (record) =>
        record.status === "completed" &&
        chores.some(
          (chore) => chore.id === record.choreId
        )
    ).length;

    const pending = records.filter(
      (record) =>
        record.status === "pending" &&
        chores.some(
          (chore) => chore.id === record.choreId
        )
    ).length;

    return {
      total: chores.length,
      completed,
      pending,
      remaining: Math.max(
        0,
        chores.length - completed - pending
      ),
      progress:
        chores.length > 0
          ? Math.round(
              (completed / chores.length) * 100
            )
          : 0,
    };
  },

});