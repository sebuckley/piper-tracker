import { nanoid } from "nanoid";

/* =========================================================
   BANK HELPERS
========================================================= */

const roundMoney = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const isValidAmount = (value) =>
  Number.isFinite(Number(value)) && Number(value) > 0;

const getGoals = (account) =>
  Array.isArray(account?.goals) ? account.goals : [];

const getAllocatedTotal = (account) =>
  roundMoney(
    getGoals(account).reduce(
      (total, goal) => total + (Number(goal.savedAmount) || 0),
      0
    )
  );

const getAvailableAmount = (account) =>
  roundMoney(
    Math.max(
      0,
      (Number(account?.balance) || 0) - getAllocatedTotal(account)
    )
  );

const getFundingShortfall = (account) =>
  roundMoney(
    Math.max(
      0,
      getAllocatedTotal(account) - (Number(account?.balance) || 0)
    )
  );

const canModify = (state) =>
  Boolean(state.activeChild) &&
  !(typeof state.isViewer === "function" && state.isViewer());

const resultError = (error) => ({
  ok: false,
  error
});

/* =========================================================
   BANK SLICE
========================================================= */

export const createBankSlice = (set, get) => ({

  /* =========================================================
     STATE
  ========================================================= */

  bankAccounts: {},

  /* =========================================================
     AUDIT HELPERS
  ========================================================= */

  _auditAdd() {
    const user = get().user;
    const deviceId = get().deviceId;

    return {
      addedBy: user?.email ?? "unknown",
      addedAt: Date.now(),
      addedDeviceId: deviceId ?? null
    };
  },

  _auditUpdate() {
    const user = get().user;
    const deviceId = get().deviceId;

    return {
      updatedBy: user?.email ?? "unknown",
      updatedAt: Date.now(),
      updatedDeviceId: deviceId ?? null
    };
  },

  /* =========================================================
     PERSISTENCE
  ========================================================= */

  _persist() {
    const childId = get().activeChild;

    if (childId) {
      get().saveToKV(childId);
    }
  },

  /* =========================================================
     CREATE ACCOUNT
  ========================================================= */

  createAccount: (name, currency = "GBP", type = "current") => {
    const childId = get().activeChild;
    if (!childId) return;

    const accountId = nanoid();

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [accountId]: {
          id: accountId,
          name: name.trim(),
          type,
          currency,
          balance: 0,
          transactions: [],
          goals: []
        }
      }
    }));

    get()._persist();
  },

  /* =========================================================
     RENAME ACCOUNT
  ========================================================= */

  renameAccount: (accountId, newName) => {
    const childId = get().activeChild;
    if (!childId) return;

    const acc = get().bankAccounts?.[accountId];
    if (!acc) return;

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [accountId]: {
          ...acc,
          name: newName.trim(),
          ...get()._auditUpdate()
        }
      }
    }));

    get()._persist();
  },

  /* =========================================================
     SET ACCOUNT CURRENCY
  ========================================================= */

  setAccountCurrency: (accountId, currency) => {
    const childId = get().activeChild;
    if (!childId) return;

    const acc = get().bankAccounts?.[accountId];
    if (!acc) return;

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [accountId]: {
          ...acc,
          currency,
          ...get()._auditUpdate()
        }
      }
    }));

    get()._persist();
  },

  /* =========================================================
     SET ACCOUNT TYPE
  ========================================================= */

  setAccountType: (accountId, type) => {
    const childId = get().activeChild;
    if (!childId) return;

    const acc = get().bankAccounts?.[accountId];
    if (!acc) return;

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [accountId]: {
          ...acc,
          type,
          ...get()._auditUpdate()
        }
      }
    }));

    get()._persist();
  },

  /* =========================================================
     CREDIT
  ========================================================= */

  addCredit: (
    accountId,
    amount,
    reason = "Pocket Money"
  ) => {
    const childId = get().activeChild;
    if (!childId) return;

    const acc = get().bankAccounts?.[accountId];
    if (!acc) return;

    const newBalance = acc.balance + amount;

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [accountId]: {
          ...acc,

          balance: newBalance,

          transactions: [
            ...acc.transactions,
            {
              id: nanoid(),
              type: "credit",
              amount,
              reason,
              balanceAfter: newBalance,
              ...get()._auditAdd()
            }
          ]
        }
      }
    }));

    get()._persist();
  },

  /* =========================================================
     WITHDRAWAL
  ========================================================= */

  addWithdrawal: (
    accountId,
    amount,
    reason = "Withdrawal"
  ) => {
    const childId = get().activeChild;
    if (!childId) return;

    const acc = get().bankAccounts?.[accountId];
    if (!acc) return;

    const newBalance = acc.balance - amount;

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [accountId]: {
          ...acc,

          balance: newBalance,

          transactions: [
            ...acc.transactions,
            {
              id: nanoid(),
              type: "debit",
              amount,
              reason,
              balanceAfter: newBalance,
              ...get()._auditAdd()
            }
          ]
        }
      }
    }));

    get()._persist();
  },

  /* =========================================================
     TRANSFER BETWEEN ACCOUNTS
  ========================================================= */

  transferBetweenAccounts: (
    fromId,
    toId,
    amount,
    rate = 1,
    reason = "Transfer"
  ) => {
    const childId = get().activeChild;

    if (!childId) {
      return resultError("No active child");
    }

    const from = get().bankAccounts?.[fromId];
    const to = get().bankAccounts?.[toId];

    const value = Number(amount);

    const fx =
      from && to && from.currency === to.currency
        ? 1
        : Number(rate);

    if (!from || !to || fromId === toId) {
      return resultError("Choose two different accounts");
    }

    if (!(value > 0)) {
      return resultError("Enter an amount greater than 0");
    }

    if (!(fx > 0)) {
      return resultError("Enter a valid exchange rate");
    }

    if (value > from.balance) {
      return resultError(
        "Not enough funds in the source account"
      );
    }

    const converted = roundMoney(value * fx);

    const fromBalance = roundMoney(
      from.balance - value
    );

    const toBalance = roundMoney(
      to.balance + converted
    );

    const transferId = nanoid();
    const audit = get()._auditAdd();

    const rateNote =
      from.currency !== to.currency
        ? ` (${value} ${from.currency} @ ${fx} = ${converted} ${to.currency})`
        : "";

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [fromId]: {
          ...from,
          balance: fromBalance,

          transactions: [
            ...from.transactions,
            {
              id: nanoid(),
              type: "debit",
              amount: value,
              reason: `${reason} to ${to.name}${rateNote}`,
              balanceAfter: fromBalance,
              transferId,
              ...audit
            }
          ]
        },

        [toId]: {
          ...to,
          balance: toBalance,

          transactions: [
            ...to.transactions,
            {
              id: nanoid(),
              type: "credit",
              amount: converted,
              reason: `${reason} from ${from.name}${rateNote}`,
              balanceAfter: toBalance,
              transferId,
              ...audit
            }
          ]
        }
      }
    }));

    get()._persist();

    return {
      ok: true,
      converted
    };
  },

  /* =========================================================
     IMPORT TRANSACTIONS (CSV)
  ========================================================= */

  importTransactions: (accountId, rows) => {
    const childId = get().activeChild;
    const acc = get().bankAccounts?.[accountId];

    if (!childId || !acc) {
      return {
        added: 0,
        skipped: 0
      };
    }

    const existing = new Set(
      acc.transactions
        .map((t) => t.importKey)
        .filter(Boolean)
    );

    const fresh = rows.filter(
      (r) => !existing.has(r.importKey)
    );

    const audit = get()._auditAdd();

    const added = fresh.map((r) => ({
      id: nanoid(),
      type: r.type,
      amount: r.amount,
      reason: r.reason,
      balanceAfter: r.balanceAfter,
      importKey: r.importKey,
      date: r.date,
      ...audit,
      addedAt: r.date,
      importedAt: Date.now()
    }));

    const net = fresh.reduce(
      (sum, r) =>
        sum +
        (r.type === "credit" ? r.amount : -r.amount),
      0
    );

    const when = (t) =>
      t.date ?? t.addedAt ?? 0;

    const transactions = [
      ...acc.transactions,
      ...added
    ].sort(
      (a, b) => when(a) - when(b)
    );

    const latest =
      transactions[transactions.length - 1];

    const balance =
      latest?.importKey &&
      Number.isFinite(latest.balanceAfter)
        ? latest.balanceAfter
        : roundMoney(acc.balance + net);

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [accountId]: {
          ...acc,
          balance,
          transactions,
          ...get()._auditUpdate()
        }
      }
    }));

    get()._persist();

    return {
      added: fresh.length,
      skipped: rows.length - fresh.length
    };
  },

  /* =========================================================
     DELETE ACCOUNT
  ========================================================= */

  deleteAccount: (accountId) => {
    const updated = {
      ...get().bankAccounts
    };

    delete updated[accountId];

    set({
      bankAccounts: updated
    });

    get()._persist();
  },

  /* =========================================================
     SAVINGS GOALS
  ========================================================= */

  /* ---------------------------------------------------------
     CREATE SAVINGS GOAL
  --------------------------------------------------------- */

  createSavingsGoal: (accountId, goalData = {}) => {
    if (!canModify(get())) {
      return resultError("Permission denied");
    }

    const acc = get().bankAccounts?.[accountId];

    if (!acc) {
      return resultError("Account not found");
    }

    const name = String(
      goalData.name || ""
    ).trim();

    const targetAmount = roundMoney(
      goalData.targetAmount
    );

    if (!name) {
      return resultError("Enter a goal name");
    }

    if (!isValidAmount(targetAmount)) {
      return resultError(
        "Enter a valid target amount"
      );
    }

    const goal = {
      id: nanoid(),
      name,
      description: String(
        goalData.description || ""
      ).trim(),
      targetAmount,
      savedAmount: 0,
      icon: goalData.icon || "🎯",
      targetDate: goalData.targetDate || "",
      allocations: [],
      ...get()._auditAdd()
    };

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [accountId]: {
          ...acc,
          goals: [
            ...getGoals(acc),
            goal
          ],
          ...get()._auditUpdate()
        }
      }
    }));

    get()._persist();

    return {
      ok: true,
      goal
    };
  },

  /* ---------------------------------------------------------
     UPDATE SAVINGS GOAL
  --------------------------------------------------------- */

  updateSavingsGoal: (
    accountId,
    goalId,
    updates = {}
  ) => {
    if (!canModify(get())) {
      return resultError("Permission denied");
    }

    const acc = get().bankAccounts?.[accountId];

    if (!acc) {
      return resultError("Account not found");
    }

    const goals = getGoals(acc);

    const existing = goals.find(
      (goal) => goal.id === goalId
    );

    if (!existing) {
      return resultError("Savings goal not found");
    }

    const name =
      updates.name !== undefined
        ? String(updates.name).trim()
        : existing.name;

    const targetAmount =
      updates.targetAmount !== undefined
        ? roundMoney(updates.targetAmount)
        : existing.targetAmount;

    if (!name) {
      return resultError("Enter a goal name");
    }

    if (!isValidAmount(targetAmount)) {
      return resultError(
        "Enter a valid target amount"
      );
    }

    if (
      targetAmount <
      (Number(existing.savedAmount) || 0)
    ) {
      return resultError(
        "Target cannot be less than the amount already saved"
      );
    }

    const updatedGoal = {
      ...existing,
      name,
      targetAmount,
      description:
        updates.description !== undefined
          ? String(updates.description).trim()
          : existing.description,
      icon:
        updates.icon !== undefined
          ? updates.icon
          : existing.icon,
      targetDate:
        updates.targetDate !== undefined
          ? updates.targetDate
          : existing.targetDate,
      ...get()._auditUpdate()
    };

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [accountId]: {
          ...acc,
          goals: goals.map((goal) =>
            goal.id === goalId
              ? updatedGoal
              : goal
          ),
          ...get()._auditUpdate()
        }
      }
    }));

    get()._persist();

    return {
      ok: true,
      goal: updatedGoal
    };
  },

  /* ---------------------------------------------------------
     DELETE SAVINGS GOAL
     Allocation is released automatically because it is
     calculated from the remaining goals.
  --------------------------------------------------------- */

  deleteSavingsGoal: (accountId, goalId) => {
    if (!canModify(get())) {
      return resultError("Permission denied");
    }

    const acc = get().bankAccounts?.[accountId];

    if (!acc) {
      return resultError("Account not found");
    }

    const goals = getGoals(acc);

    const existing = goals.find(
      (goal) => goal.id === goalId
    );

    if (!existing) {
      return resultError("Savings goal not found");
    }

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [accountId]: {
          ...acc,
          goals: goals.filter(
            (goal) => goal.id !== goalId
          ),
          ...get()._auditUpdate()
        }
      }
    }));

    get()._persist();

    return {
      ok: true,
      releasedAmount:
        Number(existing.savedAmount) || 0
    };
  },

  /* ---------------------------------------------------------
     ALLOCATE MONEY TO SAVINGS GOAL
     Does not change the actual account balance.
  --------------------------------------------------------- */

  allocateToGoal: (
    accountId,
    goalId,
    amount,
    reason = "Savings allocation"
  ) => {
    if (!canModify(get())) {
      return resultError("Permission denied");
    }

    const acc = get().bankAccounts?.[accountId];

    if (!acc) {
      return resultError("Account not found");
    }

    const value = roundMoney(amount);

    if (!isValidAmount(value)) {
      return resultError(
        "Enter an amount greater than zero"
      );
    }

    const goals = getGoals(acc);

    const existing = goals.find(
      (goal) => goal.id === goalId
    );

    if (!existing) {
      return resultError("Savings goal not found");
    }

    const available = getAvailableAmount(acc);

    if (value > available) {
      return resultError(
        "Not enough unallocated funds"
      );
    }

    const savedAmount =
      Number(existing.savedAmount) || 0;

    const targetAmount =
      Number(existing.targetAmount) || 0;

    if (
      roundMoney(savedAmount + value) >
      targetAmount
    ) {
      return resultError(
        "Allocation exceeds the goal target"
      );
    }

    const updatedGoal = {
      ...existing,
      savedAmount: roundMoney(
        savedAmount + value
      ),
      allocations: [
        ...(existing.allocations || []),
        {
          id: nanoid(),
          type: "allocate",
          amount: value,
          reason,
          ...get()._auditAdd()
        }
      ],
      ...get()._auditUpdate()
    };

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [accountId]: {
          ...acc,
          goals: goals.map((goal) =>
            goal.id === goalId
              ? updatedGoal
              : goal
          ),
          ...get()._auditUpdate()
        }
      }
    }));

    get()._persist();

    return {
      ok: true,
      goal: updatedGoal,
      available: getAvailableAmount(
        get().bankAccounts[accountId]
      )
    };
  },

  /* ---------------------------------------------------------
     RELEASE MONEY FROM SAVINGS GOAL
     Money becomes available for other allocations.
  --------------------------------------------------------- */

  releaseFromGoal: (
    accountId,
    goalId,
    amount,
    reason = "Savings released"
  ) => {
    if (!canModify(get())) {
      return resultError("Permission denied");
    }

    const acc = get().bankAccounts?.[accountId];

    if (!acc) {
      return resultError("Account not found");
    }

    const value = roundMoney(amount);

    if (!isValidAmount(value)) {
      return resultError(
        "Enter an amount greater than zero"
      );
    }

    const goals = getGoals(acc);

    const existing = goals.find(
      (goal) => goal.id === goalId
    );

    if (!existing) {
      return resultError("Savings goal not found");
    }

    const savedAmount =
      Number(existing.savedAmount) || 0;

    if (value > savedAmount) {
      return resultError(
        "Cannot release more than the amount saved"
      );
    }

    const updatedGoal = {
      ...existing,
      savedAmount: roundMoney(
        savedAmount - value
      ),
      allocations: [
        ...(existing.allocations || []),
        {
          id: nanoid(),
          type: "release",
          amount: value,
          reason,
          ...get()._auditAdd()
        }
      ],
      ...get()._auditUpdate()
    };

    set((state) => ({
      bankAccounts: {
        ...state.bankAccounts,

        [accountId]: {
          ...acc,
          goals: goals.map((goal) =>
            goal.id === goalId
              ? updatedGoal
              : goal
          ),
          ...get()._auditUpdate()
        }
      }
    }));

    get()._persist();

    return {
      ok: true,
      goal: updatedGoal,
      available: getAvailableAmount(
        get().bankAccounts[accountId]
      )
    };
  },

  /* =========================================================
     GETTERS
  ========================================================= */

  getAccounts: () =>
    get().bankAccounts || {},

  getAccount: (accountId) =>
    get().bankAccounts?.[accountId] || null,

  getBalance: (accountId) =>
    get().bankAccounts?.[accountId]?.balance ?? 0,

  getTransactions: (accountId) =>
    get().bankAccounts?.[accountId]?.transactions ?? [],

  /* ---------------------------------------------------------
     SAVINGS GETTERS
  --------------------------------------------------------- */

  getSavingsGoals: (accountId) =>
    getGoals(
      get().bankAccounts?.[accountId]
    ),

  getTotalAllocated: (accountId) =>
    getAllocatedTotal(
      get().bankAccounts?.[accountId]
    ),

  getAvailableToAllocate: (accountId) =>
    getAvailableAmount(
      get().bankAccounts?.[accountId]
    ),

  getSavingsFundingShortfall: (accountId) =>
    getFundingShortfall(
      get().bankAccounts?.[accountId]
    )

});