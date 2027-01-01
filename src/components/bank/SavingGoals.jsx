import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { useAppStore } from "../../store/useAppStore";
import EmojiPicker from "../reusable/EmojiPicker";
import {
  SAVINGS_GOAL_EMOJIS,
  searchSavingsGoalEmojis,
  resolveSavingsGoalEmoji,
} from "../../utils/goalsEmojis";

/* =========================================================
   DESIGN
========================================================= */

const C = {
  navy: "#1f2a44",
  purple: "#8b5cf6",
  purpleDark: "#7c3aed",
  purpleLight: "#f5f0ff",
  purpleBorder: "#e9ddff",
  white: "#ffffff",
  background: "#f8fafc",
  border: "#e5e7eb",
  muted: "#64748b",
  green: "#15803d",
  greenLight: "#f0fdf4",
  red: "#b91c1c",
  redLight: "#fef2f2",
  amber: "#92400e",
  amberLight: "#fffbeb",
};

const cardStyle = {
  background: C.white,
  border: `1px solid ${C.border}`,
  borderRadius: 18,
  padding: 20,
  boxShadow: "0 3px 14px rgba(31,42,68,0.04)",
};

const primaryButton = {
  background: C.purpleDark,
  color: C.white,
  border: "1px solid transparent",
  borderRadius: 11,
  padding: "10px 16px",
  fontWeight: 600,
};

const secondaryButton = {
  background: C.white,
  color: C.navy,
  border: `1px solid ${C.border}`,
  borderRadius: 11,
  padding: "10px 16px",
  fontWeight: 600,
};

const dangerButton = {
  ...secondaryButton,
  color: C.red,
  borderColor: "#fecaca",
};

const inputStyle = {
  borderRadius: 11,
  border: `1px solid ${C.border}`,
  padding: "11px 13px",
};



const EMPTY_GOAL = {
  name: "",
  description: "",
  targetAmount: "",
  targetDate: "",
  icon: "🎯",
};

/* =========================================================
   HELPERS
========================================================= */

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function money(value, currency = "GBP") {
  const number = Number(value);
  const safe = Number.isFinite(number) ? number : 0;

  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: currency || "GBP",
    }).format(safe);
  } catch {
    return `${safe.toFixed(2)} ${currency || "GBP"}`;
  }
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(`${value}T12:00:00`);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getProgress(saved, target) {
  const amount = Number(saved) || 0;
  const total = Number(target) || 0;

  if (total <= 0) return 0;

  return Math.min(
    100,
    Math.max(0, Math.round((amount / total) * 100))
  );
}

function getAccountGoals(account) {
  return Array.isArray(account?.goals) ? account.goals : [];
}

function getAllocated(account) {
  return roundMoney(
    getAccountGoals(account).reduce(
      (sum, goal) => sum + (Number(goal.savedAmount) || 0),
      0
    )
  );
}

function getAvailable(account) {
  return Math.max(
    0,
    roundMoney(
      (Number(account?.balance) || 0) - getAllocated(account)
    )
  );
}

function getShortfall(account) {
  return Math.max(
    0,
    roundMoney(
      getAllocated(account) - (Number(account?.balance) || 0)
    )
  );
}

function getAccountSummary(accounts) {
  return accounts.reduce(
    (summary, account) => ({
      balance: roundMoney(
        summary.balance + (Number(account.balance) || 0)
      ),
      allocated: roundMoney(
        summary.allocated + getAllocated(account)
      ),
      available: roundMoney(
        summary.available + getAvailable(account)
      ),
      shortfall: roundMoney(
        summary.shortfall + getShortfall(account)
      ),
    }),
    {
      balance: 0,
      allocated: 0,
      available: 0,
      shortfall: 0,
    }
  );
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({ label, value, accent = false, note }) {
  return (
    <div
      style={{
        ...cardStyle,
        background: accent ? C.purpleLight : C.white,
        borderColor: accent ? C.purpleBorder : C.border,
        flex: "1 1 190px",
        minWidth: 0,
      }}
    >
      <div
        className="small mb-2"
        style={{
          color: C.muted,
          fontWeight: 600,
        }}
      >
        {label}
      </div>

      <div
        style={{
          color: C.navy,
          fontSize: "clamp(22px, 4vw, 29px)",
          fontWeight: 750,
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </div>

      {note && (
        <div className="small mt-2" style={{ color: C.muted }}>
          {note}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   GOAL FORM
========================================================= */

function GoalForm({
  account,
  goal,
  onSave,
  onCancel,
  error,
}) {
  const formId = useId();

  const [form, setForm] = useState(() =>
    goal
      ? {
          name: goal.name || "",
          description: goal.description || "",
          targetAmount: String(goal.targetAmount ?? ""),
          targetDate: goal.targetDate || "",
          icon: goal.icon || "🎯",
        }
      : { ...EMPTY_GOAL }
  );

  const update = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const submit = (event) => {
    event.preventDefault();
    onSave(form);
  };

  return (
    <form onSubmit={submit} style={cardStyle}>
      <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h3
            className="h5 mb-1"
            style={{ color: C.navy, fontWeight: 700 }}
          >
            {goal ? "Edit Savings Goal" : "Create Savings Goal"}
          </h3>

          <div className="small" style={{ color: C.muted }}>
            {account.name}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          style={secondaryButton}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>

      <div className="mb-3">
        <label
          htmlFor={`${formId}-name`}
          className="form-label small fw-semibold"
          style={{ color: C.navy }}
        >
          What are you saving for?
        </label>

        <input
          id={`${formId}-name`}
          type="text"
          className="form-control"
          placeholder="e.g. New bike"
          value={form.name}
          onChange={(event) =>
            update("name", event.target.value)
          }
          maxLength={100}
          required
          style={inputStyle}
        />
      </div>

      <div className="mb-3">
        <label
          htmlFor={`${formId}-target`}
          className="form-label small fw-semibold"
          style={{ color: C.navy }}
        >
          Target Amount ({account.currency || "GBP"})
        </label>

        <input
          id={`${formId}-target`}
          type="number"
          min="0.01"
          step="0.01"
          inputMode="decimal"
          className="form-control"
          placeholder="0.00"
          value={form.targetAmount}
          onChange={(event) =>
            update("targetAmount", event.target.value)
          }
          required
          style={inputStyle}
        />
      </div>

      <div className="mb-3">
        <label
          htmlFor={`${formId}-date`}
          className="form-label small fw-semibold"
          style={{ color: C.navy }}
        >
          Target Date
          <span
            className="fw-normal ms-1"
            style={{ color: C.muted }}
          >
            (optional)
          </span>
        </label>

        <input
          id={`${formId}-date`}
          type="date"
          className="form-control"
          value={form.targetDate}
          onChange={(event) =>
            update("targetDate", event.target.value)
          }
          style={inputStyle}
        />
      </div>

      <div className="mb-3">
        <label
          htmlFor={`${formId}-description`}
          className="form-label small fw-semibold"
          style={{ color: C.navy }}
        >
          Description
          <span
            className="fw-normal ms-1"
            style={{ color: C.muted }}
          >
            (optional)
          </span>
        </label>

        <textarea
          id={`${formId}-description`}
          className="form-control"
          rows={3}
          placeholder="Add a little more detail about this goal..."
          value={form.description}
          onChange={(event) =>
            update("description", event.target.value)
          }
          style={inputStyle}
        />
      </div>

      <div className="mb-3">
        <div
          className="form-label small fw-semibold"
          style={{ color: C.navy }}
        >
          Choose an Icon
        </div>

<EmojiPicker
  value={form.icon || "🎯"}
  onChange={(emoji) => update("icon", emoji)}
  suggestions={SAVINGS_GOAL_EMOJIS}
  searchFn={searchSavingsGoalEmojis}
  resolve={resolveSavingsGoalEmoji}
/>
      </div>

      {error && (
        <div
          role="alert"
          className="small mb-3"
          style={{ color: C.red }}
        >
          {error}
        </div>
      )}

      <div className="d-flex flex-wrap gap-2">
        <button
          type="submit"
          className="btn"
          style={primaryButton}
        >
          {goal ? "Save Changes" : "Create Goal"}
        </button>

        <button
          type="button"
          className="btn"
          style={secondaryButton}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

/* =========================================================
   ALLOCATION FORM
========================================================= */

function AllocationForm({
  account,
  goal,
  type,
  available,
  onSave,
  onCancel,
  error,
}) {
  const formId = useId();

  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const isAllocate = type === "allocate";

  const remaining = Math.max(
    0,
    roundMoney(
      Number(goal.targetAmount) - Number(goal.savedAmount)
    )
  );

  const maxAmount = isAllocate
    ? Math.min(available, remaining)
    : Number(goal.savedAmount) || 0;

  const submit = (event) => {
    event.preventDefault();
    onSave(amount, reason);
  };

  return (
    <form
      onSubmit={submit}
      style={{
        ...cardStyle,
        background: C.purpleLight,
        borderColor: C.purpleBorder,
      }}
    >
      <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h3
            className="h5 mb-1"
            style={{ color: C.navy, fontWeight: 700 }}
          >
            {isAllocate ? "Allocate Money" : "Release Money"}
          </h3>

          <div className="small" style={{ color: C.muted }}>
            {goal.icon || "🎯"} {goal.name}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          style={secondaryButton}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>

      <div className="small mb-3" style={{ color: C.muted }}>
        {isAllocate
          ? `Available to allocate: ${money(
              available,
              account.currency
            )}`
          : `Currently allocated: ${money(
              goal.savedAmount,
              account.currency
            )}`}
      </div>

      <div className="mb-3">
        <label
          htmlFor={`${formId}-amount`}
          className="form-label small fw-semibold"
          style={{ color: C.navy }}
        >
          Amount
        </label>

        <input
          id={`${formId}-amount`}
          type="number"
          min="0.01"
          max={maxAmount}
          step="0.01"
          inputMode="decimal"
          className="form-control"
          placeholder="0.00"
          value={amount}
          onChange={(event) =>
            setAmount(event.target.value)
          }
          required
          style={inputStyle}
        />
      </div>

      <div className="mb-3">
        <label
          htmlFor={`${formId}-reason`}
          className="form-label small fw-semibold"
          style={{ color: C.navy }}
        >
          Reason
          <span
            className="fw-normal ms-1"
            style={{ color: C.muted }}
          >
            (optional)
          </span>
        </label>

        <input
          id={`${formId}-reason`}
          type="text"
          className="form-control"
          placeholder={
            isAllocate
              ? "e.g. Birthday money"
              : "e.g. Moving savings"
          }
          value={reason}
          onChange={(event) =>
            setReason(event.target.value)
          }
          style={inputStyle}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="small mb-3"
          style={{ color: C.red }}
        >
          {error}
        </div>
      )}

      <div className="d-flex flex-wrap gap-2">
        <button
          type="submit"
          className="btn"
          style={primaryButton}
          disabled={maxAmount <= 0}
        >
          {isAllocate ? "Allocate Money" : "Release Money"}
        </button>

        <button
          type="button"
          className="btn"
          style={secondaryButton}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

/* =========================================================
   GOAL CARD
========================================================= */

function GoalCard({
  goal,
  account,
  available,
  isViewer,
  onEdit,
  onDelete,
  onAllocate,
  onRelease,
}) {
  const saved = Number(goal.savedAmount) || 0;
  const target = Number(goal.targetAmount) || 0;

  const progress = getProgress(saved, target);
  const remaining = Math.max(
    0,
    roundMoney(target - saved)
  );

  const completed = target > 0 && saved >= target;

  return (
    <div
      style={{
        ...cardStyle,
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      <div className="d-flex align-items-start gap-3 mb-3">
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: 16,
            background: C.purpleLight,
            border: `1px solid ${C.purpleBorder}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 28,
            flexShrink: 0,
          }}
          aria-hidden="true"
        >
          {goal.icon || "🎯"}
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <h3
            className="h5 mb-1"
            style={{
              color: C.navy,
              fontWeight: 700,
              overflowWrap: "anywhere",
            }}
          >
            {goal.name}
          </h3>

          <div
            className="small"
            style={{ color: C.muted }}
          >
            {account.name}
          </div>
        </div>

        {completed && (
          <span
            className="small fw-semibold"
            style={{
              background: C.greenLight,
              color: C.green,
              borderRadius: 20,
              padding: "5px 9px",
              whiteSpace: "nowrap",
            }}
          >
            ✓ Complete
          </span>
        )}
      </div>

      {goal.description && (
        <p
          className="small mb-3"
          style={{
            color: C.muted,
            overflowWrap: "anywhere",
          }}
        >
          {goal.description}
        </p>
      )}

      <div className="d-flex justify-content-between align-items-end gap-2 mb-2">
        <div>
          <div
            className="small"
            style={{ color: C.muted }}
          >
            Saved
          </div>

          <div
            style={{
              fontSize: 24,
              fontWeight: 750,
              color: C.navy,
            }}
          >
            {money(saved, account.currency)}
          </div>
        </div>

        <div
          className="small text-end"
          style={{ color: C.muted }}
        >
          of {money(target, account.currency)}
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={`${goal.name} savings progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        style={{
          height: 12,
          borderRadius: 20,
          background: "#e9e5f3",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progress}%`,
            borderRadius: 20,
            background: completed
              ? C.green
              : `linear-gradient(90deg, ${C.purple}, ${C.purpleDark})`,
            transition: "width 0.2s ease",
          }}
        />
      </div>

      <div className="d-flex justify-content-between gap-2 mt-2 mb-3">
        <span
          className="small fw-semibold"
          style={{ color: C.purpleDark }}
        >
          {progress}% complete
        </span>

        <span
          className="small"
          style={{ color: C.muted }}
        >
          {completed
            ? "Target reached!"
            : `${money(
                remaining,
                account.currency
              )} to go`}
        </span>
      </div>

      {goal.targetDate && (
        <div
          className="small mb-3"
          style={{ color: C.muted }}
        >
          📅 Target date: {formatDate(goal.targetDate)}
        </div>
      )}

      {!isViewer && (
        <div
          className="mt-auto"
          style={{
            borderTop: `1px solid ${C.border}`,
            paddingTop: 15,
          }}
        >
          <div className="d-flex flex-wrap gap-2 mb-2">
            <button
              type="button"
              className="btn btn-sm"
              style={primaryButton}
              disabled={completed || available <= 0}
              onClick={() => onAllocate(goal, account)}
            >
              + Allocate
            </button>

            <button
              type="button"
              className="btn btn-sm"
              style={secondaryButton}
              disabled={saved <= 0}
              onClick={() => onRelease(goal, account)}
            >
              Release
            </button>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-sm"
              style={{
                ...secondaryButton,
                padding: "7px 12px",
              }}
              onClick={() => onEdit(goal, account)}
            >
              Edit
            </button>

            <button
              type="button"
              className="btn btn-sm"
              style={{
                ...dangerButton,
                padding: "7px 12px",
              }}
              onClick={() => onDelete(goal, account)}
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function SavingsGoals() {
  const activeChild = useAppStore(
    (state) => state.activeChild
  );

  const accounts = useAppStore(
    (state) => state.bankAccounts ?? {}
  );

  const isViewer = useAppStore(
    (state) => state.isViewer()
  );

  const createSavingsGoal = useAppStore(
    (state) => state.createSavingsGoal
  );

  const updateSavingsGoal = useAppStore(
    (state) => state.updateSavingsGoal
  );

  const deleteSavingsGoal = useAppStore(
    (state) => state.deleteSavingsGoal
  );

  const allocateToGoal = useAppStore(
    (state) => state.allocateToGoal
  );

  const releaseFromGoal = useAppStore(
    (state) => state.releaseFromGoal
  );

  const [selectedAccountId, setSelectedAccountId] =
    useState("");

  const [formMode, setFormMode] = useState(null);
  const [selectedGoalId, setSelectedGoalId] = useState(null);
  const [formAccountId, setFormAccountId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const accountList = Object.values(accounts).filter(Boolean);

  const selectedAccount = accountList.find(
    (account) => account.id === selectedAccountId
  );

  const formAccount = accountList.find(
    (account) => account.id === formAccountId
  );

  const selectedGoal = formAccount
    ? getAccountGoals(formAccount).find(
        (goal) => goal.id === selectedGoalId
      )
    : null;

  const currencies = [
    ...new Set(
      accountList.map(
        (account) => account.currency || "GBP"
      )
    ),
  ];

  const singleCurrency = currencies.length <= 1;

  const summaryAccounts = selectedAccount
    ? [selectedAccount]
    : accountList;

  const summaryCurrency = selectedAccount
    ? selectedAccount.currency || "GBP"
    : currencies[0] || "GBP";

  const summary = getAccountSummary(summaryAccounts);

  const showSummary =
    singleCurrency || Boolean(selectedAccount);

  const allGoals = accountList.flatMap((account) =>
    getAccountGoals(account).map((goal) => ({
      goal,
      account,
    }))
  );

  const visibleGoals = allGoals.filter(({ account }) =>
    selectedAccountId
      ? account.id === selectedAccountId
      : true
  );

  const closeForm = () => {
    setFormMode(null);
    setSelectedGoalId(null);
    setFormAccountId(null);
    setError("");
  };

  useEffect(() => {
    setFormMode(null);
    setSelectedGoalId(null);
    setFormAccountId(null);
    setSelectedAccountId("");
    setError("");
    setMessage("");
  }, [activeChild]);

  const openCreate = () => {
    closeForm();

    const account =
      selectedAccount || accountList[0];

    if (!account) return;

    setFormAccountId(account.id);
    setFormMode("create");
    setMessage("");
  };

  const openEdit = (goal, account) => {
    closeForm();

    setSelectedGoalId(goal.id);
    setFormAccountId(account.id);
    setFormMode("edit");
    setMessage("");
  };

  const openAllocation = (type, goal, account) => {
    closeForm();

    setSelectedGoalId(goal.id);
    setFormAccountId(account.id);
    setFormMode(type);
    setMessage("");
  };

  const handleSaveGoal = (data) => {
    if (!formAccount) return;

    setError("");

    const name = String(data.name || "").trim();
    const target = Number(data.targetAmount);

    if (!name) {
      setError("Enter a goal name.");
      return;
    }

    if (
      !Number.isFinite(target) ||
      target <= 0 ||
      Math.abs(target * 100 - Math.round(target * 100)) > 0.000001
    ) {
      setError(
        "Enter a valid target amount with no more than two decimal places."
      );
      return;
    }

    const payload = {
      name,
      description: data.description || "",
      targetAmount: target,
      targetDate: data.targetDate || "",
      icon: data.icon || "🎯",
    };

    const editing = formMode === "edit";

    const result = editing
      ? updateSavingsGoal(
          formAccount.id,
          selectedGoalId,
          payload
        )
      : createSavingsGoal(
          formAccount.id,
          payload
        );

    if (!result?.ok) {
      setError(
        result?.error || "Could not save the goal."
      );
      return;
    }

    closeForm();

    setMessage(
      editing
        ? "Savings goal updated."
        : "Savings goal created."
    );
  };

  const handleAllocation = (amount, reason) => {
    if (!formAccount || !selectedGoal) return;

    const value = Number(amount);

    if (
      !String(amount).trim() ||
      !Number.isFinite(value) ||
      value <= 0 ||
      Math.abs(value * 100 - Math.round(value * 100)) > 0.000001
    ) {
      setError(
        "Enter a valid amount with no more than two decimal places."
      );
      return;
    }

    const allocating = formMode === "allocate";

    const result = allocating
      ? allocateToGoal(
          formAccount.id,
          selectedGoal.id,
          value,
          reason.trim() || "Savings allocation"
        )
      : releaseFromGoal(
          formAccount.id,
          selectedGoal.id,
          value,
          reason.trim() || "Savings released"
        );

    if (!result?.ok) {
      setError(
        result?.error ||
          "Could not update the allocation."
      );
      return;
    }

    closeForm();

    setMessage(
      allocating
        ? "Money allocated to savings goal."
        : "Money released from savings goal."
    );
  };

  const handleDelete = (goal, account) => {
    if (
      !window.confirm(
        `Delete "${goal.name}"? Any allocated money will become available again.`
      )
    ) {
      return;
    }

    const result = deleteSavingsGoal(
      account.id,
      goal.id
    );

    if (!result?.ok) {
      setMessage(
        result?.error || "Could not delete the goal."
      );
      return;
    }

    closeForm();
    setMessage("Savings goal deleted.");
  };

  const renderForm = () => {
    if (!formMode || !formAccount) return null;

    if (formMode === "create" || formMode === "edit") {
      return (
        <GoalForm
          key={`${formMode}-${formAccount.id}-${selectedGoalId || "new"}`}
          account={formAccount}
          goal={formMode === "edit" ? selectedGoal : null}
          onSave={handleSaveGoal}
          onCancel={closeForm}
          error={error}
        />
      );
    }

    if (
      (formMode === "allocate" || formMode === "release") &&
      selectedGoal
    ) {
      return (
        <AllocationForm
          key={`${formMode}-${formAccount.id}-${selectedGoal.id}`}
          account={formAccount}
          goal={selectedGoal}
          type={formMode}
          available={getAvailable(formAccount)}
          onSave={handleAllocation}
          onCancel={closeForm}
          error={error}
        />
      );
    }

    return null;
  };

  return (
    <div
      className="container py-4"
      style={{
        maxWidth: 1200,
        color: C.navy,
      }}
    >
      {/* BREADCRUMB */}
      <nav aria-label="Breadcrumb" className="mb-3">
        <div
          className="small d-flex align-items-center gap-2"
          style={{ color: C.muted }}
        >
          <Link
            to="/bank"
            style={{
              color: C.purpleDark,
              textDecoration: "none",
            }}
          >
            Bank Accounts
          </Link>

          <span>/</span>
          <span>Savings Goals</span>
        </div>
      </nav>

      {/* HEADER */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1
            className="h3 mb-1"
            style={{
              color: C.navy,
              fontWeight: 750,
            }}
          >
            🎯 Savings Goals
          </h1>

          <p
            className="mb-0"
            style={{ color: C.muted }}
          >
            Save towards something special, one step at a time.
          </p>
        </div>

        {!isViewer && activeChild && accountList.length > 0 && (
          <button
            type="button"
            className="btn"
            style={primaryButton}
            onClick={openCreate}
          >
            + Create Goal
          </button>
        )}
      </div>

      {/* NO CHILD */}
      {!activeChild ? (
        <div style={cardStyle}>
          <h2
            className="h5"
            style={{ color: C.navy }}
          >
            Select a child
          </h2>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            Choose a child to view their savings goals.
          </p>
        </div>
      ) : accountList.length === 0 ? (
        /* NO ACCOUNTS */
        <div
          style={{
            ...cardStyle,
            textAlign: "center",
            padding: "45px 20px",
          }}
        >
          <div
            style={{ fontSize: 42 }}
            aria-hidden="true"
          >
            🏦
          </div>

          <h2
            className="h5 mt-3"
            style={{ color: C.navy }}
          >
            No bank accounts yet
          </h2>

          <p style={{ color: C.muted }}>
            Create a bank account before setting up savings goals.
          </p>

          {!isViewer && (
            <Link
              to="/bank"
              className="btn"
              style={primaryButton}
            >
              Go to Bank Accounts
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* ACCOUNT FILTER */}
          <div
            style={{
              ...cardStyle,
              marginBottom: 20,
            }}
          >
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <label
                  htmlFor="savings-account-filter"
                  className="form-label small fw-semibold mb-1"
                  style={{ color: C.navy }}
                >
                  Bank Account
                </label>

                <div
                  className="small"
                  style={{ color: C.muted }}
                >
                  View goals across all accounts or select one.
                </div>
              </div>

              <select
                id="savings-account-filter"
                className="form-select"
                value={selectedAccountId}
                onChange={(event) => {
                  setSelectedAccountId(event.target.value);
                  closeForm();
                }}
                style={{
                  ...inputStyle,
                  width: "100%",
                  maxWidth: 300,
                }}
              >
                <option value="">All Accounts</option>

                {accountList.map((account) => (
                  <option
                    key={account.id}
                    value={account.id}
                  >
                    {account.name} ({account.currency || "GBP"})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* SUMMARY */}
          {showSummary ? (
            <div className="d-flex flex-wrap gap-3 mb-4">
              <SummaryCard
                label="Account Balance"
                value={money(
                  summary.balance,
                  summaryCurrency
                )}
                note="Actual money held in the account"
              />

              <SummaryCard
                label="Allocated Savings"
                value={money(
                  summary.allocated,
                  summaryCurrency
                )}
                accent
                note="Money assigned to savings goals"
              />

              <SummaryCard
                label="Available to Allocate"
                value={money(
                  summary.available,
                  summaryCurrency
                )}
                note="Money not currently assigned to goals"
              />
            </div>
          ) : (
            <div
              className="mb-4"
              style={{
                ...cardStyle,
                background: C.purpleLight,
                borderColor: C.purpleBorder,
              }}
            >
              <div
                className="fw-semibold mb-1"
                style={{ color: C.navy }}
              >
                Multiple currencies
              </div>

              <div
                className="small"
                style={{ color: C.muted }}
              >
                Your accounts use different currencies.
                Select an individual account to see its
                financial summary without combining currencies.
              </div>
            </div>
          )}

          {/* FUNDING SHORTFALL */}
          {showSummary && summary.shortfall > 0 && (
            <div
              role="alert"
              className="mb-4"
              style={{
                background: C.amberLight,
                border: "1px solid #fde68a",
                borderRadius: 14,
                padding: 16,
              }}
            >
              <div
                className="fw-semibold mb-1"
                style={{ color: C.amber }}
              >
                ⚠ Savings allocations exceed available funds
              </div>

              <div
                className="small"
                style={{ color: C.amber }}
              >
                Your savings goals are currently underfunded by{" "}
                <strong>
                  {money(
                    summary.shortfall,
                    summaryCurrency
                  )}
                </strong>
                . This can happen when money is withdrawn
                or transactions are imported after savings
                have been allocated.
              </div>
            </div>
          )}

          {/* FEEDBACK */}
          {message && (
            <div
              role="status"
              className="mb-4"
              style={{
                background: C.purpleLight,
                border: `1px solid ${C.purpleBorder}`,
                color: C.navy,
                borderRadius: 12,
                padding: "12px 15px",
              }}
            >
              {message}
            </div>
          )}

          {/* ACTIVE FORM */}
          {formMode && (
            <div className="mb-4">
              {renderForm()}
            </div>
          )}

          {/* GOALS HEADER */}
          <div className="d-flex justify-content-between align-items-center gap-3 mb-3">
            <div>
              <h2
                className="h5 mb-1"
                style={{
                  color: C.navy,
                  fontWeight: 700,
                }}
              >
                Your Savings Goals
              </h2>

              <div
                className="small"
                style={{ color: C.muted }}
              >
                {visibleGoals.length}{" "}
                {visibleGoals.length === 1
                  ? "goal"
                  : "goals"}
              </div>
            </div>
          </div>

          {/* EMPTY GOALS */}
          {visibleGoals.length === 0 ? (
            <div
              style={{
                ...cardStyle,
                textAlign: "center",
                padding: "45px 20px",
              }}
            >
              <div
                style={{ fontSize: 44 }}
                aria-hidden="true"
              >
                🎯
              </div>

              <h3
                className="h5 mt-3"
                style={{
                  color: C.navy,
                  fontWeight: 700,
                }}
              >
                No savings goals yet
              </h3>

              <p
                style={{
                  color: C.muted,
                  maxWidth: 440,
                  margin: "12px auto 20px",
                }}
              >
                Whether it's a new bike, a holiday or
                something special, start saving towards
                your next big goal.
              </p>

              {!isViewer && (
                <button
                  type="button"
                  className="btn"
                  style={primaryButton}
                  onClick={openCreate}
                >
                  + Create First Goal
                </button>
              )}
            </div>
          ) : (
            /* GOALS GRID */
            <div className="row g-3">
              {visibleGoals.map(({ goal, account }) => (
                <div
                  key={`${account.id}-${goal.id}`}
                  className="col-12 col-md-6 col-xl-4"
                >
                  <GoalCard
                    goal={goal}
                    account={account}
                    available={getAvailable(account)}
                    isViewer={isViewer}
                    onEdit={openEdit}
                    onDelete={handleDelete}
                    onAllocate={(selectedGoal, selectedAccount) =>
                      openAllocation(
                        "allocate",
                        selectedGoal,
                        selectedAccount
                      )
                    }
                    onRelease={(selectedGoal, selectedAccount) =>
                      openAllocation(
                        "release",
                        selectedGoal,
                        selectedAccount
                      )
                    }
                  />
                </div>
              ))}
            </div>
          )}

          {/* INFORMATION */}
          <div
            className="mt-4"
            style={{
              background: C.purpleLight,
              border: `1px solid ${C.purpleBorder}`,
              borderRadius: 15,
              padding: 18,
            }}
          >
            <h3
              className="h6 mb-2"
              style={{
                color: C.navy,
                fontWeight: 700,
              }}
            >
              💡 How Savings Goals Work
            </h3>

            <p
              className="small mb-2"
              style={{ color: C.muted }}
            >
              Savings goals help you organise money already
              held in your bank accounts.
            </p>

            <ul
              className="small mb-0 ps-3"
              style={{
                color: C.muted,
                lineHeight: 1.8,
              }}
            >
              <li>
                Create a goal and choose how much you want to save.
              </li>

              <li>
                Allocate available money towards your goal.
              </li>

              <li>
                Track your progress as your savings grow.
              </li>

              <li>
                Release money if you want to use it elsewhere.
              </li>

              <li>
                Allocating money does not change your
                actual bank account balance.
              </li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
}