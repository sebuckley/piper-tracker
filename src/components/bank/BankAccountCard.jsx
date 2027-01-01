import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { parseStatementCsv } from "../../utils/bankCsv";
import { useAppStore } from "../../store/useAppStore";

import TransferForm from "./TransferForm";
import CurrencyInput from "../../components/reusable/CurrencyInput";
import SavingsGoalProgress from "./SavingsGoalProgress ";

import "./BankAccountCard.css";

const COLORS = {
  navy: "#1f2a44",
  purple: "#8b5cf6",
  purpleDark: "#7c3aed",
  purpleLight: "#f5f0ff",
  purpleBorder: "#e9ddff",
  border: "#e5e7eb",
  muted: "#64748b",
  green: "#15803d",
  greenLight: "#f0fdf4",
  red: "#b91c1c",
  redLight: "#fef2f2",
  white: "#ffffff",
};

const cardStyle = {
  background: COLORS.white,
  border: `1px solid ${COLORS.border}`,
  borderRadius: 18,
  padding: 20,
  boxShadow: "0 3px 14px rgba(31,42,68,0.04)",
};

const primaryButton = {
  background: COLORS.purpleDark,
  color: COLORS.white,
  border: "1px solid transparent",
  borderRadius: 11,
  fontWeight: 600,
  padding: "10px 16px",
};

const secondaryButton = {
  background: COLORS.white,
  color: COLORS.navy,
  border: `1px solid ${COLORS.border}`,
  borderRadius: 11,
  fontWeight: 600,
  padding: "10px 16px",
};

const inputStyle = {
  borderRadius: 11,
  border: `1px solid ${COLORS.border}`,
  padding: "11px 13px",
};

function formatTransactionDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}



function getGoalProgress(goal) {
  const target = Number(
    goal.targetAmount ??
    goal.target ??
    goal.goalAmount
  );

  const saved = Number(
    goal.savedAmount ??
    goal.currentAmount ??
    goal.saved ??
    goal.amountSaved
  );

  if (
    !Number.isFinite(target) ||
    target <= 0 ||
    !Number.isFinite(saved)
  ) {
    return null;
  }

  const percentage = Math.min(
    100,
    Math.max(0, (saved / target) * 100)
  );

  return {
    target,
    saved,
    percentage,
    completed: saved >= target,
  };
}

function findAccountGoals(state, accountId) {

  const accountNumber = state.bankAccounts?.[accountId];

  console.log(accountNumber);

  const collections = [
    state.goals,
  ];

  console.log(collections);

  const matching = [];
  const seen = new Set();

  for (const collection of collections) {
    for (const goal of asArray(collection)) {
      if (!goal || typeof goal !== "object") continue;

      const goalAccountId =
        goal.accountId ??
        goal.bankAccountId ??
        goal.linkedAccountId;

      if (
        goalAccountId !== undefined &&
        String(goalAccountId) !== String(accountId)
      ) {
        continue;
      }

      // Top-level collections require an account association.
      if (
        goalAccountId === undefined &&
        collection !== accountNumber?.goals &&
        collection !== accountNumber?.savingsGoals
      ) {
        continue;
      }

      const identity =
        goal.id ??
        goal.goalId ??
        `${goal.name || goal.title}:${goal.targetAmount}`;

      if (seen.has(identity)) continue;

      seen.add(identity);
      matching.push(goal);
    }
  }

  return matching;
}

export default function BankAccountCard({ accountId }) {
  const getAccount = useAppStore(
    (state) => state.getAccount
  );

  const getBalance = useAppStore(
    (state) => state.getBalance
  );

  const getTransactions = useAppStore(
    (state) => state.getTransactions
  );

  const addCredit = useAppStore(
    (state) => state.addCredit
  );

  const addWithdrawal = useAppStore(
    (state) => state.addWithdrawal
  );

  const importTransactions = useAppStore(
    (state) => state.importTransactions
  );

  const accounts = useAppStore(
    (state) => state.bankAccounts ?? {}
  );

  const isViewer = useAppStore(
    (state) => state.isViewer()
  );

  const [showCredit, setShowCredit] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);

  const [showAdditionalActions, setShowAdditionalActions] =
    useState(false);

  const [importMsg, setImportMsg] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fileRef = useRef(null);
  const additionalActionsId = useId();

  const account = getAccount(accountId);

  
  const savingsGoals = Array.isArray(account?.goals)
    ? account.goals
    : [];

  if (!account) {
    return (
      <div style={cardStyle} className="mb-4">
        <div className="text-muted small">
          Account not found
        </div>
      </div>
    );
  }

  const balance = getBalance(accountId);

  const transactions =
    getTransactions(accountId) || [];

  const currency = account.currency || "GBP";

  const symbol =
    currency === "GBP"
      ? "£"
      : currency === "EUR"
      ? "€"
      : currency === "USD"
      ? "$"
      : currency === "JPY"
      ? "¥"
      : currency;

  const formatMoney = (value) => {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return `${symbol}0.00`;
    }

    return `${symbol}${Math.abs(number).toLocaleString(
      "en-GB",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }
    )}`;
  };

  const recentTransactions = [...transactions]
    .slice(-5)
    .reverse();

  const goalsWithProgress = savingsGoals
    .map((goal) => ({
      goal,
      progress: getGoalProgress(goal),
    }))
    .filter((item) => item.progress !== null);

  const activeGoals = goalsWithProgress.filter(
    ({ progress }) => !progress.completed
  );

  const featuredGoal =
    activeGoals[0] || goalsWithProgress[0] || null;

  const goalsPath = `/bank/savings-goals/${accountId}`;

  const resetForm = () => {
    setAmount("");
    setReason("");
    setFormError("");
  };

  const closeForms = () => {
    setShowCredit(false);
    setShowWithdraw(false);
    setShowTransfer(false);
    resetForm();
  };

  const openForm = (type) => {
    closeForms();

    if (type === "credit") setShowCredit(true);
    if (type === "withdraw") setShowWithdraw(true);
    if (type === "transfer") setShowTransfer(true);
  };

  const validateAmount = () => {
    const value = Number(amount);

    if (
      !String(amount).trim() ||
      !Number.isFinite(value) ||
      value <= 0
    ) {
      setFormError(
        "Enter an amount greater than zero."
      );
      return null;
    }

    const pence = Math.round(value * 100);

    if (
      !Number.isSafeInteger(pence) ||
      Math.abs(value - pence / 100) > 0.0000001
    ) {
      setFormError(
        "Enter an amount with no more than two decimal places."
      );
      return null;
    }

    setFormError("");
    return value;
  };

  const handleCredit = async () => {
    if (submitting) return;

    const value = validateAmount();
    if (value === null) return;

    setSubmitting(true);

    try {
      await addCredit(
        accountId,
        value,
        reason.trim() || "Pocket Money"
      );

      closeForms();
    } catch (error) {
      console.error("Could not add credit", error);
      setFormError("Could not add credit.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    if (submitting) return;

    const value = validateAmount();
    if (value === null) return;

    setSubmitting(true);

    try {
      await addWithdrawal(
        accountId,
        value,
        reason.trim() || "Withdrawal"
      );

      closeForms();
    } catch (error) {
      console.error("Could not withdraw money", error);
      setFormError("Could not save withdrawal.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    try {
      setImportMsg("");

      const { rows, errors } = parseStatementCsv(
        await file.text()
      );

      if (rows.length === 0) {
        setImportMsg(
          errors[0] ||
          "No transactions found in the file."
        );
        return;
      }

      const { added, skipped } =
        await importTransactions(accountId, rows);

      setImportMsg(
        `Imported ${added} new transaction(s), ignored ${skipped} already on this account` +
        (errors.length
          ? `, ${errors.length} invalid row(s) skipped.`
          : ".")
      );
    } catch (error) {
      console.error(
        "Could not import transactions",
        error
      );

      setImportMsg(
        "Could not import the CSV file."
      );
    }
  };

  const renderMoneyForm = (type) => {
    const isCredit = type === "credit";

    return (
      <div
        className="mt-3"
        style={{
          background: COLORS.purpleLight,
          border: `1px solid ${COLORS.purpleBorder}`,
          borderRadius: 15,
          padding: 18,
        }}
      >
        {/* FORM HEADER */}
        <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
          <div>
            <h4
              className="h6 mb-1"
              style={{
                color: COLORS.navy,
                fontWeight: 700,
              }}
            >
              {isCredit
                ? "Add Money"
                : "Withdraw Money"}
            </h4>

            <div
              className="small"
              style={{ color: COLORS.muted }}
            >
              {isCredit
                ? "Add money to this account."
                : "Record money taken from this account."}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-sm"
            style={{
              ...secondaryButton,
              padding: "5px 11px",
            }}
            onClick={closeForms}
            disabled={submitting}
            aria-label="Close form"
          >
            ✕
          </button>
        </div>

        {/* CURRENCY INPUT */}
        <div className="mb-3">
          <label
            className="form-label small fw-semibold"
            style={{ color: COLORS.navy }}
          >
            Amount ({symbol})
          </label>

          {currency === "GBP" ? (
            <CurrencyInput
              id={`${additionalActionsId}-amount`}
              value={amount}
              onChange={(value) => {
                setAmount(value);
                setFormError("");
              }}
              min={0}
              disabled={submitting}
            />
          ) : (
            <input
              id={`${additionalActionsId}-amount`}
              type="text"
              inputMode="decimal"
              className="form-control"
              placeholder="0.00"
              value={amount}
              disabled={submitting}
              onChange={(event) => {
                setAmount(event.target.value);
                setFormError("");
              }}
              style={inputStyle}
            />
          )}
        </div>

        {/* REASON */}
        <div className="mb-3">
          <label
            htmlFor={`${additionalActionsId}-reason`}
            className="form-label small fw-semibold"
            style={{ color: COLORS.navy }}
          >
            Reason
            <span
              className="fw-normal ms-1"
              style={{ color: COLORS.muted }}
            >
              (optional)
            </span>
          </label>

          <input
            id={`${additionalActionsId}-reason`}
            type="text"
            className="form-control"
            placeholder={
              isCredit
                ? "e.g. Weekly pocket money"
                : "e.g. Dance show"
            }
            value={reason}
            disabled={submitting}
            onChange={(event) =>
              setReason(event.target.value)
            }
            style={inputStyle}
          />
        </div>

        {/* ERROR */}
        {formError && (
          <div
            role="alert"
            className="small mb-3"
            style={{ color: COLORS.red }}
          >
            {formError}
          </div>
        )}

        {/* ACTIONS */}
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-sm"
            style={{
              ...primaryButton,
              opacity: submitting ? 0.6 : 1,
            }}
            disabled={submitting}
            onClick={
              isCredit
                ? handleCredit
                : handleWithdraw
            }
          >
            {submitting
              ? "Saving..."
              : isCredit
              ? "Add Credit"
              : "Save Withdrawal"}
          </button>

          <button
            type="button"
            className="btn btn-sm"
            style={secondaryButton}
            disabled={submitting}
            onClick={closeForms}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="bank-card mb-4"
      style={{
        background: COLORS.white,
        border: `1px solid ${COLORS.border}`,
        borderRadius: 20,
        padding: 20,
        boxShadow:
          "0 4px 18px rgba(31,42,68,0.05)",
      }}
    >
      {/* ACCOUNT HEADER */}
      <div className="d-flex align-items-center gap-3 mb-3">
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: 14,
            background: COLORS.purpleLight,
            color: COLORS.purpleDark,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
            flexShrink: 0,
          }}
          aria-hidden="true"
        >
          💰
        </div>

        <div style={{ minWidth: 0 }}>
          <h3
            className="h5 mb-1"
            style={{
              color: COLORS.navy,
              fontWeight: 700,
              overflowWrap: "anywhere",
            }}
          >
            {account.name}
          </h3>

          <div
            className="small"
            style={{ color: COLORS.muted }}
          >
            {account.type}
          </div>
        </div>
      </div>

      {/* BALANCE PANEL */}
      <div
        style={{
          background:
            "linear-gradient(135deg, #f7f3ff 0%, #f0e9ff 100%)",
          border: `1px solid ${COLORS.purpleBorder}`,
          borderRadius: 16,
          padding: 20,
          marginBottom: 18,
        }}
      >
        <div
          className="small mb-2"
          style={{
            color: COLORS.muted,
            fontWeight: 600,
          }}
        >
          Current Balance
        </div>

        <div
          style={{
            color:
              balance >= 0
                ? COLORS.navy
                : COLORS.red,
            fontSize:
              "clamp(28px, 5vw, 36px)",
            fontWeight: 750,
            lineHeight: 1.2,
            letterSpacing: "-0.7px",
            overflowWrap: "anywhere",
          }}
        >
          {balance < 0 ? "−" : ""}
          {formatMoney(balance)}
        </div>

        <div
          className="small mt-2"
          style={{ color: COLORS.muted }}
        >
          {currency} account
        </div>
      </div>

{/* SAVINGS GOAL PROGRESS */}
{featuredGoal && (
  <SavingsGoalProgress
    goal={featuredGoal.goal}
    progress={featuredGoal.progress}
    goalsPath={goalsPath}
    totalGoals={goalsWithProgress.length}
    currency={currency}
  />
)}

      {/* PRIMARY ACTIONS */}
      {!isViewer && (
        <div className="bank-redesign-actions d-flex flex-wrap gap-2 mb-3">
          <button
            type="button"
            className="btn btn-sm"
            style={primaryButton}
            onClick={() => openForm("credit")}
          >
            + Add Credit
          </button>

          <button
            type="button"
            className="btn btn-sm"
            style={secondaryButton}
            onClick={() => openForm("withdraw")}
          >
            − Withdraw
          </button>
        </div>
      )}

      {/* FORMS */}
      {!isViewer &&
        showCredit &&
        renderMoneyForm("credit")}

      {!isViewer &&
        showWithdraw &&
        renderMoneyForm("withdraw")}

      {!isViewer && showTransfer && (
        <div
          className="mt-3 mb-3"
          style={{
            border: `1px solid ${COLORS.border}`,
            borderRadius: 15,
            padding: 16,
          }}
        >
          <TransferForm
            fromId={accountId}
            close={() =>
              setShowTransfer(false)
            }
          />
        </div>
      )}

      {/* RECENT ACTIVITY */}
      <div
        style={{
          borderTop: `1px solid ${COLORS.border}`,
          paddingTop: 18,
          marginTop: 18,
        }}
      >
        <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
          <h4
            className="h6 mb-0"
            style={{
              color: COLORS.navy,
              fontWeight: 700,
            }}
          >
            Recent Activity
          </h4>

          {transactions.length > 0 && (
            <span
              className="small"
              style={{ color: COLORS.muted }}
            >
              Latest 5
            </span>
          )}
        </div>

        {recentTransactions.length === 0 ? (
          <div
            className="text-center"
            style={{
              background: COLORS.white,
              border: `1px dashed ${COLORS.border}`,
              borderRadius: 14,
              padding: "24px 12px",
            }}
          >
            <div
              style={{
                fontSize: 26,
                marginBottom: 8,
              }}
            >
              🧾
            </div>

            <div
              className="small fw-semibold"
              style={{ color: COLORS.navy }}
            >
              No transactions yet
            </div>

            <div
              className="small mt-1"
              style={{ color: COLORS.muted }}
            >
              Account activity will appear here.
            </div>
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {recentTransactions.map((tx) => {
              const isCredit =
                tx.type === "credit";

              return (
                <div
                  key={tx.id}
                  className="d-flex align-items-center gap-3"
                  style={{
                    background: COLORS.white,
                    border: `1px solid ${COLORS.purpleBorder}`,
                    borderRadius: 13,
                    padding: 12,
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 12,
                      background: isCredit
                        ? COLORS.greenLight
                        : COLORS.redLight,
                      color: isCredit
                        ? COLORS.green
                        : COLORS.red,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 20,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  >
                    {isCredit ? "+" : "−"}
                  </div>

                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                    }}
                  >
                    <div
                      className="small fw-semibold"
                      style={{
                        color: COLORS.navy,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {tx.reason ||
                        (isCredit
                          ? "Credit"
                          : "Withdrawal")}
                    </div>

                    <div
                      style={{
                        color: COLORS.muted,
                        fontSize: 12,
                        marginTop: 3,
                      }}
                    >
                      {formatTransactionDate(
                        tx.addedAt
                      )}
                    </div>
                  </div>

                  <div
                    className="fw-bold"
                    style={{
                      color: isCredit
                        ? COLORS.green
                        : COLORS.red,
                      fontSize: 14,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {isCredit ? "+" : "−"}
                    {formatMoney(tx.amount)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ADDITIONAL ACTIONS */}
      {(!isViewer ||
        transactions.length > 0) && (
        <div
          style={{
            borderTop: `1px solid ${COLORS.border}`,
            marginTop: 18,
            paddingTop: 15,
          }}
        >
          <button
            type="button"
            className="btn btn-sm w-100 d-flex align-items-center justify-content-between"
            style={{
              ...secondaryButton,
              background: COLORS.purpleLight,
              borderColor: COLORS.purpleBorder,
            }}
            aria-expanded={
              showAdditionalActions
            }
            aria-controls={
              additionalActionsId
            }
            onClick={() =>
              setShowAdditionalActions(
                (open) => !open
              )
            }
          >
            <span>Additional Actions</span>

            <span aria-hidden="true">
              {showAdditionalActions
                ? "−"
                : "+"}
            </span>
          </button>

          {showAdditionalActions && (
            <div
              id={additionalActionsId}
              className="d-flex flex-wrap gap-2 mt-3"
            >
              {!isViewer && (
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".csv,text/csv"
                    style={{
                      display: "none",
                    }}
                    onChange={
                      handleImport
                    }
                  />

                  <button
                    type="button"
                    className="btn btn-sm"
                    style={
                      secondaryButton
                    }
                    onClick={() =>
                      fileRef.current?.click()
                    }
                  >
                    ↑ Import CSV
                  </button>

                  <Link
                    to={goalsPath}
                    className="btn btn-sm"
                    style={
                      secondaryButton
                    }
                  >
                    Savings goals
                  </Link>
                </>
              )}

              {!isViewer &&
                Object.keys(accounts).length > 1 && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={secondaryButton}
                    onClick={() =>
                      openForm("transfer")
                    }
                  >
                    ⇄ Transfer
                  </button>
                )}

              {transactions.length > 0 && (
                <Link
                  to={`/bank/history/${accountId}`}
                  className="btn btn-sm"
                  style={secondaryButton}
                >
                  View Full History →
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      {/* IMPORT FEEDBACK */}
      {importMsg && (
        <div
          className="small mt-3"
          role="status"
          style={{
            background: COLORS.purpleLight,
            color: COLORS.navy,
            border: `1px solid ${COLORS.purpleBorder}`,
            borderRadius: 11,
            padding: 12,
          }}
        >
          {importMsg}
        </div>
      )}
    </div>
  );
}