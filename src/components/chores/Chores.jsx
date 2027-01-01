import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAppStore } from "../../store/useAppStore";
import ChoreTemplatePicker from "./ChooseTemplatePicker";
import StarRatingInput from "../reusable/starInput";
import CurrencyInput from "../reusable/CurrencyInput";

/* =========================================================
   HELPERS
========================================================= */

function money(value) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(Number(value) || 0);
}

function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return "Date not set";

  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "Invalid date";

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return "Invalid date";
  }

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function isDue(chore, date) {
  const key = dateKey(date);

  if (chore.active === false) return false;
  if (chore.createdDate && key < chore.createdDate) return false;

  if (chore.frequency === "daily") return true;

  if (chore.frequency === "weekly") {
    return (
      Array.isArray(chore.days) &&
      chore.days.some((day) => Number(day) === date.getDay())
    );
  }

  if (chore.frequency === "once") {
    return chore.dueDate === key;
  }

  return false;
}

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
  border: "#e5e7eb",
  muted: "#64748b",
  green: "#15803d",
  greenLight: "#f0fdf4",
  amber: "#92400e",
  amberLight: "#fffbeb",
  red: "#b91c1c",
  redLight: "#fef2f2",
};

const card = {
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

const inputStyle = {
  width: "100%",
  borderRadius: 11,
  border: `1px solid ${C.border}`,
  padding: "10px 12px",
  color: C.navy,
  background: C.white,
};

const statusLabel = {
  todo: "To Do",
  pending: "Awaiting Approval",
  completed: "Completed",
  approved: "Approved",
  rejected: "Try Again",
};

const statusStyle = {
  todo: { background: C.amberLight, color: C.amber },
  pending: { background: C.purpleLight, color: C.purpleDark },
  completed: { background: C.greenLight, color: C.green },
  approved: { background: C.greenLight, color: C.green },
  rejected: { background: C.redLight, color: C.red },
};

const ICONS = [
  "🛏️", "🧹", "🧸", "🐶",
  "🍽️", "🪥", "👕", "📚",
  "🌱", "🚗", "🗑️", "⭐",
];

const DAYS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

const EMPTY_CHORE = {
  title: "",
  description: "",
  icon: "🧹",
  frequency: "daily",
  days: [],
  dueDate: "",
  approvalRequired: false,
  rewardType: "none",
  rewardAmount: "",
};

const EMPTY = [];

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({ label, value, icon, accent = false }) {
  return (
    <div
      style={{
        ...card,
        flex: "1 1 180px",
        minWidth: 0,
        background: accent ? C.purpleLight : C.white,
        borderColor: accent ? C.purpleBorder : C.border,
      }}
    >
      <div className="d-flex align-items-center gap-2 mb-2">
        <span aria-hidden="true" style={{ fontSize: 20 }}>
          {icon}
        </span>
        <span className="small fw-semibold" style={{ color: C.muted }}>
          {label}
        </span>
      </div>

      <div
        style={{
          color: C.navy,
          fontSize: 27,
          fontWeight: 750,
          lineHeight: 1.2,
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </div>
    </div>
  );
}

/* =========================================================
   CHORE FORM
   Create / Edit / Template
========================================================= */

function ChoreForm({ initial, isEditing, onSave, onCancel }) {
  const [form, setForm] = useState(() => ({
    ...EMPTY_CHORE,
    ...(initial || {}),
    days: Array.isArray(initial?.days)
      ? initial.days.map(Number).filter((day) => (
          Number.isInteger(day) && day >= 0 && day <= 6
        ))
      : [],
    rewardAmount:
      initial?.rewardAmount === undefined ||
      initial?.rewardAmount === null
        ? ""
        : String(initial.rewardAmount),
  }));

  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
    setFormError("");
  };

  const toggleDay = (day) => {
    setForm((previous) => ({
      ...previous,
      days: previous.days.includes(day)
        ? previous.days.filter((item) => item !== day)
        : [...previous.days, day].sort((a, b) => a - b),
    }));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const title = String(form.title || "").trim();

    if (!title) {
      setFormError("Please enter a chore name.");
      return;
    }

    if (form.frequency === "weekly" && form.days.length === 0) {
      setFormError("Please select at least one day.");
      return;
    }

    if (
      form.frequency === "once" &&
      formatDate(form.dueDate) === "Invalid date"
    ) {
      setFormError("Please select a valid due date.");
      return;
    }

    if (form.frequency === "once" && !form.dueDate) {
      setFormError("Please select a due date.");
      return;
    }

    const rewardAmount =
      form.rewardType === "none" ? 0 : Number(form.rewardAmount);

    if (
      form.rewardType !== "none" &&
      (
        String(form.rewardAmount).trim() === "" ||
        !Number.isFinite(rewardAmount) ||
        rewardAmount < 0
      )
    ) {
      setFormError("Please enter a valid reward amount.");
      return;
    }

    if (
      form.rewardType === "stars" &&
      !Number.isInteger(rewardAmount)
    ) {
      setFormError("Stars must be a whole number.");
      return;
    }

    if (
      form.rewardType === "money" &&
      Math.round(rewardAmount * 100) !== rewardAmount * 100
    ) {
      setFormError("Money rewards can have up to two decimal places.");
      return;
    }

    const payload = {
      title,
      description: String(form.description || "").trim(),
      icon: form.icon || "🧹",
      frequency: form.frequency,
      days: form.frequency === "weekly" ? [...form.days] : [],
      dueDate: form.frequency === "once" ? form.dueDate : "",
      approvalRequired: Boolean(form.approvalRequired),
      rewardType: form.rewardType,
      rewardAmount,
    };

    setSaving(true);
    setFormError("");

    try {
      const result = await onSave(payload);

      if (!result?.ok) {
        setFormError(result?.error || "Unable to save this chore.");
      }
    } catch (error) {
      setFormError(error?.message || "An unexpected error occurred.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ ...card, borderColor: C.purpleBorder }}>
      <div className="d-flex justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h2 className="h5 mb-1" style={{ color: C.navy, fontWeight: 750 }}>
            {isEditing ? "✏️ Edit Chore" : "✨ Create a Chore"}
          </h2>
          <p className="small mb-0" style={{ color: C.muted }}>
            {isEditing
              ? "Update this responsibility and its rewards."
              : "Set up a responsibility and choose how it works."}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-sm app-btn-secondary"
          onClick={onCancel}
          disabled={saving}
          aria-label="Close chore form"
        >
          ✕
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        {/* NAME */}
        <div className="mb-3">
          <label htmlFor="chore-title" className="form-label fw-semibold">
            Chore Name *
          </label>
          <input
            id="chore-title"
            type="text"
            style={inputStyle}
            value={form.title || ""}
            onChange={(event) => updateField("title", event.target.value)}
            placeholder="e.g. Make my bed"
            maxLength={100}
            required
          />
        </div>

        {/* DESCRIPTION */}
        <div className="mb-4">
          <label htmlFor="chore-description" className="form-label fw-semibold">
            Description
          </label>
          <textarea
            id="chore-description"
            style={{ ...inputStyle, minHeight: 90, resize: "vertical" }}
            value={form.description || ""}
            onChange={(event) => updateField("description", event.target.value)}
            placeholder="Add instructions or extra details..."
            rows={3}
          />
        </div>

        {/* ICON */}
        <div className="mb-4">
          <div className="form-label fw-semibold">Choose an Icon</div>
          <div className="d-flex flex-wrap gap-2">
            {ICONS.map((icon) => {
              const selected = form.icon === icon;

              return (
                <button
                  key={icon}
                  type="button"
                  aria-label={`Select ${icon} icon`}
                  aria-pressed={selected}
                  onClick={() => updateField("icon", icon)}
                  style={{
                    width: 49,
                    height: 49,
                    borderRadius: 12,
                    border: selected
                      ? `2px solid ${C.purpleDark}`
                      : `1px solid ${C.border}`,
                    background: selected ? C.purpleLight : C.white,
                    fontSize: 23,
                    cursor: "pointer",
                  }}
                >
                  {icon}
                </button>
              );
            })}
          </div>
        </div>

        {/* FREQUENCY */}
        <div className="mb-4">
          <div className="form-label fw-semibold">How Often?</div>
          <div
            className="d-flex flex-wrap gap-2"
            role="group"
            aria-label="Chore frequency"
          >
            {[
              { value: "daily", label: "🔁 Daily" },
              { value: "weekly", label: "📅 Weekly" },
              { value: "once", label: "📌 One-off" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                className="btn"
                aria-pressed={form.frequency === option.value}
                style={
                  form.frequency === option.value
                    ? primaryButton
                    : secondaryButton
                }
                onClick={() => updateField("frequency", option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* WEEKLY DAYS */}
        {form.frequency === "weekly" && (
          <div className="mb-4">
            <div className="form-label fw-semibold">Repeat On</div>
            <div className="d-flex flex-wrap gap-2">
              {DAYS.map((day) => {
                const selected = form.days.includes(day.value);

                return (
                  <button
                    key={day.value}
                    type="button"
                    aria-pressed={selected}
                    className="btn btn-sm"
                    style={{
                      ...(selected ? primaryButton : secondaryButton),
                      minWidth: 53,
                    }}
                    onClick={() => toggleDay(day.value)}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ONE-OFF DATE */}
        {form.frequency === "once" && (
          <div className="mb-4">
            <label htmlFor="chore-due-date" className="form-label fw-semibold">
              Due Date *
            </label>
            <input
              id="chore-due-date"
              type="date"
              style={inputStyle}
              value={form.dueDate || ""}
              onChange={(event) => updateField("dueDate", event.target.value)}
              required
            />
          </div>
        )}

        {/* APPROVAL */}
        <div
          className="mb-4"
          style={{
            background: C.purpleLight,
            border: `1px solid ${C.purpleBorder}`,
            borderRadius: 14,
            padding: 16,
          }}
        >
          <div className="form-check form-switch mb-0">
            <input
              id="chore-approval"
              className="form-check-input"
              type="checkbox"
              role="switch"
              checked={Boolean(form.approvalRequired)}
              onChange={(event) =>
                updateField("approvalRequired", event.target.checked)
              }
            />
            <label
              htmlFor="chore-approval"
              className="form-check-label fw-semibold"
              style={{ color: C.navy }}
            >
              Require Parent Approval
            </label>
          </div>

          <p className="small mb-0 mt-2" style={{ color: C.muted }}>
            When enabled, a parent must approve the completed chore
            before it is confirmed.
          </p>
        </div>

        {/* REWARD */}
        <div className="mb-4">
          <div className="form-label fw-semibold">Reward</div>
          <div
            className="d-flex flex-wrap gap-2 mb-3"
            role="group"
            aria-label="Chore reward type"
          >
            {[
              { value: "none", label: "No Reward" },
              { value: "stars", label: "⭐ Stars" },
              { value: "money", label: "💷 Money" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                className="btn"
                aria-pressed={form.rewardType === option.value}
                style={
                  form.rewardType === option.value
                    ? primaryButton
                    : secondaryButton
                }
                onClick={() => updateField("rewardType", option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          {form.rewardType !== "none" && (
            <div>
              <label
                htmlFor="chore-reward-amount"
                className="form-label fw-semibold"
              >
                {form.rewardType === "stars"
                  ? "Number of Stars"
                  : "Reward Amount (£)"}
              </label>
              {form.rewardType === "stars" ? (
                <StarRatingInput
                  id="chore-reward-amount"
                  value={form.rewardAmount}
                  onChange={(value) => updateField("rewardAmount", value)}
                  required
                />
              ) : (
                <CurrencyInput
                  id="chore-reward-amount"
                  value={form.rewardAmount}
                  onChange={(value) => updateField("rewardAmount", value)}
                  min={0}
                  disabled={saving}
                  required
                />
              )}
            </div>
          )}
        </div>

        {/* ERROR */}
        {formError && (
          <div
            role="alert"
            className="mb-3"
            style={{
              background: C.redLight,
              color: C.red,
              border: "1px solid #fecaca",
              borderRadius: 12,
              padding: "12px 15px",
            }}
          >
            {formError}
          </div>
        )}

        {/* ACTIONS */}
        <div className="d-flex flex-wrap justify-content-end gap-2">
          <button
            type="button"
            className="btn app-btn-secondary"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn"
            style={primaryButton}
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : isEditing
              ? "Save Changes"
              : "Create Chore"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* =========================================================
   CHORE CARD
========================================================= */

function ChoreCard({
  chore,
  record,
  isViewer,
  onComplete,
  onApprove,
  onReject,
  onEdit,
  onDelete,
}) {
  const status = record?.status || "todo";

  return (
    <div style={card}>
      <div className="d-flex gap-3 align-items-start">
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: C.purpleLight,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 25,
            flexShrink: 0,
          }}
          aria-hidden="true"
        >
          {chore.icon}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="d-flex flex-wrap justify-content-between gap-2">
            <h3
              className="h6 mb-1"
              style={{ color: C.navy, fontWeight: 700 }}
            >
              {chore.title}
            </h3>

            <span
              className="small fw-semibold"
              style={{
                ...(statusStyle[status] || statusStyle.todo),
                padding: "5px 9px",
                borderRadius: 20,
              }}
            >
              {statusLabel[status] || status}
            </span>
          </div>

          {chore.description && (
            <p className="small mb-2" style={{ color: C.muted }}>
              {chore.description}
            </p>
          )}

          <div className="d-flex flex-wrap gap-2 mb-3">
            <span className="small" style={{ color: C.muted }}>
              {chore.frequency === "daily"
                ? "🔁 Daily"
                : chore.frequency === "weekly"
                ? "📅 Weekly"
                : "📌 One-off"}
            </span>

            {chore.rewardType === "money" && (
              <span className="small fw-semibold" style={{ color: C.green }}>
                💷 {money(chore.rewardAmount)}
              </span>
            )}

            {chore.rewardType === "stars" && (
              <span
                className="small fw-semibold"
                style={{ color: C.purpleDark }}
              >
                ⭐ {chore.rewardAmount} stars
              </span>
            )}
          </div>

          <div className="d-flex flex-wrap gap-2">
            {(status === "todo" || status === "rejected") && (
              <button
                type="button"
                className="btn btn-sm"
                style={primaryButton}
                onClick={() => onComplete(chore)}
              >
                ✓ I've Done It
              </button>
            )}

            {!isViewer && status === "pending" && (
              <>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={primaryButton}
                  onClick={() => onApprove(chore)}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="btn btn-sm app-btn-secondary"
                  onClick={() => onReject(chore)}
                >
                  Try Again
                </button>
              </>
            )}

            {!isViewer && (
              <>
                <button
                  type="button"
                  className="btn btn-sm app-btn-secondary"
                  onClick={() => onEdit(chore)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ ...secondaryButton, color: C.red }}
                  onClick={() => onDelete(chore)}
                >
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function Chores() {
  const activeChild = useAppStore((state) => state.activeChild);
  const isViewer = useAppStore((state) => state.isViewer());

  const loadingData = useAppStore((state) => state.loadingData);
  const loadedTrackerChildId = useAppStore(
    (state) => state.loadedTrackerChildId
  );
  const trackerLoadError = useAppStore(
    (state) => state.trackerLoadError
  );

  const allChores = useAppStore((state) => state.chores ?? EMPTY);
  const allRecords = useAppStore((state) => state.choreRecords ?? EMPTY);

  const createChore = useAppStore((state) => state.createChore);
  const updateChore = useAppStore((state) => state.updateChore);
  const deleteChore = useAppStore((state) => state.deleteChore);
  const completeChore = useAppStore((state) => state.completeChore);
  const approveChore = useAppStore((state) => state.approveChore);
  const rejectChore = useAppStore((state) => state.rejectChore);

  /* ---------------------------------------------------------
     PAGE STATE
  --------------------------------------------------------- */

  const [tab, setTab] = useState("today");
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [templateData, setTemplateData] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const today = new Date();
  const todayKey = dateKey(today);

  const ready =
    Boolean(activeChild) &&
    !loadingData &&
    loadedTrackerChildId === activeChild &&
    !trackerLoadError;

  /* ---------------------------------------------------------
     RESET UI WHEN CHILD CHANGES
  --------------------------------------------------------- */

  useEffect(() => {
    setEditing(null);
    setTemplateData(null);
    setShowTemplatePicker(false);
    setShowForm(false);
    setTab("today");
    setMessage("");
    setError("");
  }, [activeChild]);

  /* ---------------------------------------------------------
     CHILD-SPECIFIC DATA
  --------------------------------------------------------- */

  const chores = useMemo(
    () => allChores.filter((chore) => chore.childId === activeChild),
    [allChores, activeChild]
  );

  const records = useMemo(
    () => allRecords.filter((record) => record.childId === activeChild),
    [allRecords, activeChild]
  );

  const todayChores = useMemo(
    () =>
      chores.filter((chore) =>
        isDue(chore, new Date(`${todayKey}T12:00:00`))
      ),
    [chores, todayKey]
  );

  const getRecord = (chore, key = todayKey) =>
    records.find(
      (record) =>
        record.choreId === chore.id &&
        record.date === key
    );

  const completedToday = todayChores.filter(
    (chore) => getRecord(chore)?.status === "completed"
  ).length;

  const pendingToday = todayChores.filter(
    (chore) => getRecord(chore)?.status === "pending"
  ).length;

  const earnedToday = todayChores.reduce((total, chore) => {
    const record = getRecord(chore);

    if (
      record?.status === "completed" &&
      record.rewardType === "money"
    ) {
      return total + Number(record.rewardAmount || 0);
    }

    return total;
  }, 0);

  const earnedTotal = records.reduce((total, record) => {
    if (
      record.status === "completed" &&
      record.rewardType === "money" &&
      record.paid !== true
    ) {
      return total + Number(record.rewardAmount || 0);
    }

    return total;
  }, 0);

  const completedRecords = [...records]
    .filter((record) => record.status === "completed")
    .sort(
      (a, b) =>
        (b.completedAt || 0) - (a.completedAt || 0)
    );

  const pendingRecords = [...records]
    .filter((record) => record.status === "pending")
    .sort(
      (a, b) =>
        (a.completedAt || 0) - (b.completedAt || 0)
    );

  const displayedChores = tab === "today" ? todayChores : chores;

  /* ---------------------------------------------------------
     FEEDBACK
  --------------------------------------------------------- */

  const showResult = (result, successMessage) => {
    if (!result?.ok) {
      setError(result?.error || "The action could not be completed.");
      setMessage("");
      return false;
    }

    setError("");
    setMessage(successMessage);
    return true;
  };

  /* ---------------------------------------------------------
     COMPLETE
  --------------------------------------------------------- */

  const handleComplete = (chore) => {
    if (!ready) return;

    const result = completeChore(chore.id, todayKey);

    showResult(
      result,
      chore.approvalRequired
        ? "Chore submitted for parent approval."
        : "Well done! Chore completed."
    );
  };

  /* ---------------------------------------------------------
     APPROVE / REJECT
  --------------------------------------------------------- */

  const handleApprove = (chore, key = todayKey) => {
    if (!ready || isViewer) return;

    showResult(
      approveChore(chore.id, key),
      "Chore approved."
    );
  };

  const handleReject = (chore, key = todayKey) => {
    if (!ready || isViewer) return;

    showResult(
      rejectChore(chore.id, key),
      "Chore returned for another attempt."
    );
  };

  /* ---------------------------------------------------------
     SAVE
  --------------------------------------------------------- */

  const handleSave = async (data) => {
    if (!ready || isViewer) {
      return {
        ok: false,
        error: "Chore data is not ready.",
      };
    }

    const isEditing = Boolean(editing);

    try {
      const result = await (
        isEditing
          ? updateChore(editing.id, data)
          : createChore(data)
      );

      if (!result?.ok) return result;

      setEditing(null);
      setTemplateData(null);
      setShowTemplatePicker(false);
      setShowForm(false);
      setError("");

      setMessage(isEditing ? "Chore updated." : "Chore created.");

      return result;
    } catch (error) {
      return {
        ok: false,
        error: error?.message || "Unable to save chore.",
      };
    }
  };

  /* ---------------------------------------------------------
     DELETE
  --------------------------------------------------------- */

  const handleDelete = (chore) => {
    if (!ready || isViewer) return;

    if (
      !window.confirm(
        `Delete "${chore.title}"? This will also remove its completion history.`
      )
    ) {
      return;
    }

    showResult(deleteChore(chore.id), "Chore deleted.");
  };

  /* ---------------------------------------------------------
     TEMPLATE PICKER & FORM
  --------------------------------------------------------- */

  const openCreate = () => {
    if (!ready || isViewer) return;

    setEditing(null);
    setTemplateData(null);
    setShowForm(false);
    setShowTemplatePicker(true);
    setError("");
    setMessage("");
  };

  const handleTemplateSelect = (data) => {
    if (!ready || isViewer) return;

    setEditing(null);
    setTemplateData(data);
    setShowTemplatePicker(false);
    setShowForm(true);
    setError("");
  };

  const handleCustomChore = () => {
    if (!ready || isViewer) return;

    setEditing(null);
    setTemplateData(null);
    setShowTemplatePicker(false);
    setShowForm(true);
    setError("");
  };

  const openEdit = (chore) => {
    if (!ready || isViewer) return;

    setEditing(chore);
    setTemplateData(null);
    setShowTemplatePicker(false);
    setShowForm(true);
    setError("");
    setMessage("");
  };

  const closeForm = () => {
    setEditing(null);
    setTemplateData(null);
    setShowTemplatePicker(false);
    setShowForm(false);
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div
      className="container py-4"
      style={{ maxWidth: 1200, color: C.navy }}
    >
      {/* BREADCRUMB */}
      <nav aria-label="Breadcrumb" className="mb-3">
        <div
          className="small d-flex align-items-center gap-2"
          style={{ color: C.muted }}
        >
          <Link
            to="/"
            style={{
              color: C.purpleDark,
              textDecoration: "none",
            }}
          >
            Dashboard
          </Link>
          <span>/</span>
          <span>Chores</span>
        </div>
      </nav>

      {/* HEADER */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1
            className="h3 mb-1"
            style={{ color: C.navy, fontWeight: 750 }}
          >
            🏠 Chores & Responsibilities
          </h1>
          <p className="mb-0" style={{ color: C.muted }}>
            Build good habits, celebrate effort and track progress.
          </p>
        </div>

        {!isViewer && ready && (
          <button
            type="button"
            className="btn"
            style={primaryButton}
            onClick={openCreate}
          >
            + Add Chore
          </button>
        )}
      </div>

      {!activeChild ? (
        <div style={card}>
          <h2 className="h5" style={{ color: C.navy }}>
            Select a child
          </h2>
          <p className="small mb-0" style={{ color: C.muted }}>
            Choose a child to view their responsibilities.
          </p>
        </div>
      ) : !ready ? (
        <div style={card}>
          <h2 className="h5" style={{ color: C.navy }}>
            {trackerLoadError ? "Unable to load chores" : "Loading chores"}
          </h2>
          <p className="small mb-0" style={{ color: C.muted }}>
            {trackerLoadError ||
              "The selected child's tracker data is being loaded."}
          </p>
        </div>
      ) : (
        <>
          {/* SUMMARY */}
          <div className="d-flex flex-wrap gap-3 mb-4">
            <SummaryCard
              label="Today's Chores"
              value={todayChores.length}
              icon="📋"
            />
            <SummaryCard
              label="Completed"
              value={completedToday}
              icon="✅"
              accent
            />
            <SummaryCard
              label="Awaiting Approval"
              value={pendingToday}
              icon="⏳"
            />
            <SummaryCard
              label="Earned Today"
              value={money(earnedToday)}
              icon="💷"
            />
          </div>

          {/* PROGRESS */}
          <div style={{ ...card, marginBottom: 20 }}>
            <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
              <h2
                className="h6 mb-0"
                style={{ color: C.navy, fontWeight: 700 }}
              >
                Today's Progress
              </h2>
              <span
                className="small fw-semibold"
                style={{ color: C.purpleDark }}
              >
                {completedToday} / {todayChores.length}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Today's chore progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={
                todayChores.length
                  ? Math.round(
                      (completedToday / todayChores.length) * 100
                    )
                  : 0
              }
              style={{
                height: 13,
                background: "#e9e5f3",
                borderRadius: 20,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${
                    todayChores.length
                      ? (completedToday / todayChores.length) * 100
                      : 0
                  }%`,
                  height: "100%",
                  background: C.purpleDark,
                  borderRadius: 20,
                }}
              />
            </div>

            <div className="small mt-2" style={{ color: C.muted }}>
              {pendingToday > 0
                ? `${pendingToday} chore(s) are waiting for approval.`
                : completedToday === todayChores.length &&
                  todayChores.length > 0
                ? "Fantastic! All today's chores are complete."
                : "Keep going! Every completed chore counts."}
            </div>
          </div>

          {/* FEEDBACK */}
          {error && (
            <div
              role="alert"
              className="mb-3"
              style={{
                background: C.redLight,
                border: "1px solid #fecaca",
                borderRadius: 12,
                padding: "12px 15px",
                color: C.red,
              }}
            >
              {error}
            </div>
          )}

          {message && (
            <div
              role="status"
              className="mb-3"
              style={{
                background: C.purpleLight,
                border: `1px solid ${C.purpleBorder}`,
                borderRadius: 12,
                padding: "12px 15px",
                color: C.navy,
              }}
            >
              {message}
            </div>
          )}

          {/* TEMPLATE PICKER */}
          {showTemplatePicker && !isViewer && (
            <div className="mb-4">
              <ChoreTemplatePicker
                onSelect={handleTemplateSelect}
                onCustom={handleCustomChore}
                onCancel={closeForm}
              />
            </div>
          )}

          {/* CHORE FORM */}
          {showForm && !isViewer && (
            <div className="mb-4">
              <ChoreForm
                key={editing?.id || templateData?.title || "new"}
                initial={editing || templateData}
                isEditing={Boolean(editing)}
                onSave={handleSave}
                onCancel={closeForm}
              />
            </div>
          )}

          {/* TABS */}
          <div
            className="d-flex flex-wrap gap-2 mb-4"
            role="group"
            aria-label="Chore views"
          >
            {[
              { id: "today", label: "Today" },
              { id: "all", label: "All Chores" },
              { id: "history", label: "History" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className="btn btn-sm"
                aria-pressed={tab === item.id}
                style={tab === item.id ? primaryButton : secondaryButton}
                onClick={() => {
                  setTab(item.id);
                  closeForm();
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* TODAY / ALL */}
          {tab !== "history" && (
            <>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2
                  className="h5 mb-0"
                  style={{ color: C.navy, fontWeight: 700 }}
                >
                  {tab === "today"
                    ? "Today's Responsibilities"
                    : "All Responsibilities"}
                </h2>
                <span className="small" style={{ color: C.muted }}>
                  {displayedChores.length} chores
                </span>
              </div>

              {displayedChores.length === 0 ? (
                <div
                  style={{
                    ...card,
                    textAlign: "center",
                    padding: "45px 20px",
                  }}
                >
                  <div style={{ fontSize: 42 }} aria-hidden="true">
                    🧹
                  </div>
                  <h3 className="h5 mt-3" style={{ color: C.navy }}>
                    {chores.length === 0
                      ? "No chores yet"
                      : "Nothing scheduled today"}
                  </h3>
                  <p style={{ color: C.muted }}>
                    {chores.length === 0
                      ? "Create your first chore to start building good habits."
                      : "Enjoy your free time! Check All Chores to see upcoming responsibilities."}
                  </p>

                  {!isViewer && chores.length === 0 && (
                    <button
                      type="button"
                      className="btn"
                      style={primaryButton}
                      onClick={openCreate}
                    >
                      + Add First Chore
                    </button>
                  )}
                </div>
              ) : (
                <div className="row g-3">
                  {displayedChores.map((chore) => {
                    const dueToday = isDue(chore, today);

                    return (
                      <div
                        key={chore.id}
                        className="col-12 col-lg-6"
                      >
                        {dueToday ? (
                          <ChoreCard
                            chore={chore}
                            record={getRecord(chore)}
                            isViewer={isViewer}
                            onComplete={handleComplete}
                            onApprove={(item) =>
                              handleApprove(item, todayKey)
                            }
                            onReject={(item) =>
                              handleReject(item, todayKey)
                            }
                            onEdit={openEdit}
                            onDelete={handleDelete}
                          />
                        ) : (
                          <div style={card}>
                            <div className="d-flex gap-3 align-items-center mb-3">
                              <span style={{ fontSize: 30 }}>
                                {chore.icon}
                              </span>
                              <div>
                                <h3
                                  className="h6 mb-1"
                                  style={{ color: C.navy }}
                                >
                                  {chore.title}
                                </h3>
                                <span
                                  className="small"
                                  style={{ color: C.muted }}
                                >
                                  {chore.frequency === "weekly"
                                    ? "Selected days"
                                    : chore.frequency === "once"
                                    ? `Due ${formatDate(chore.dueDate)}`
                                    : "Daily"}
                                </span>
                              </div>
                            </div>

                            {!isViewer && (
                              <div className="d-flex gap-2">
                                <button
                                  type="button"
                                  className="btn btn-sm app-btn-secondary"
                                  onClick={() => openEdit(chore)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  style={{
                                    ...secondaryButton,
                                    color: C.red,
                                  }}
                                  onClick={() => handleDelete(chore)}
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* PENDING APPROVALS */}
          {!isViewer && pendingRecords.length > 0 && (
            <div className="mt-4">
              <h2
                className="h5 mb-3"
                style={{ color: C.navy, fontWeight: 700 }}
              >
                ⏳ Awaiting Parent Approval
              </h2>

              <div className="d-flex flex-column gap-2">
                {pendingRecords.map((record) => {
                  const chore = chores.find(
                    (item) => item.id === record.choreId
                  );

                  if (!chore) return null;

                  return (
                    <div
                      key={record.id}
                      style={card}
                      className="d-flex flex-wrap justify-content-between align-items-center gap-3"
                    >
                      <div>
                        <div
                          className="fw-semibold"
                          style={{ color: C.navy }}
                        >
                          {record.choreIcon || chore.icon}{" "}
                          {record.choreTitle || chore.title}
                        </div>
                        <div
                          className="small"
                          style={{ color: C.muted }}
                        >
                          Submitted {formatDate(record.date)}
                        </div>
                      </div>

                      <div className="d-flex gap-2 flex-wrap">
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={primaryButton}
                          onClick={() =>
                            handleApprove(chore, record.date)
                          }
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm app-btn-secondary"
                          onClick={() =>
                            handleReject(chore, record.date)
                          }
                        >
                          Try Again
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* HISTORY */}
          {tab === "history" && (
            <div>
              <h2
                className="h5 mb-3"
                style={{ color: C.navy, fontWeight: 700 }}
              >
                Completion History
              </h2>

              {completedRecords.length === 0 ? (
                <div
                  style={{
                    ...card,
                    textAlign: "center",
                    padding: 35,
                  }}
                >
                  <div style={{ fontSize: 36 }}>📖</div>
                  <h3 className="h6 mt-3" style={{ color: C.navy }}>
                    No completed chores yet
                  </h3>
                  <p className="small mb-0" style={{ color: C.muted }}>
                    Completed responsibilities will appear here.
                  </p>
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {completedRecords.map((record) => (
                    <div
                      key={record.id}
                      style={card}
                      className="d-flex flex-wrap justify-content-between align-items-center gap-3"
                    >
                      <div className="d-flex align-items-center gap-3">
                        <span style={{ fontSize: 25 }}>
                          {record.choreIcon || "✅"}
                        </span>
                        <div>
                          <div
                            className="fw-semibold"
                            style={{ color: C.navy }}
                          >
                            {record.choreTitle || "Chore"}
                          </div>
                          <div
                            className="small"
                            style={{ color: C.muted }}
                          >
                            {formatDate(record.date)}
                          </div>
                        </div>
                      </div>

                      <div className="text-end">
                        <div
                          className="small fw-semibold"
                          style={{ color: C.green }}
                        >
                          ✓ Completed
                        </div>

                        {record.rewardType === "money" && (
                          <div
                            className="small"
                            style={{ color: C.muted }}
                          >
                            {money(record.rewardAmount)} earned
                            {record.paid ? " · Paid" : " · Unpaid"}
                          </div>
                        )}

                        {record.rewardType === "stars" && (
                          <div
                            className="small"
                            style={{ color: C.muted }}
                          >
                            ⭐ {record.rewardAmount} stars
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* EARNINGS */}
          <div
            className="mt-4"
            style={{
              ...card,
              background: C.purpleLight,
              borderColor: C.purpleBorder,
            }}
          >
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <h2
                  className="h6 mb-1"
                  style={{ color: C.navy, fontWeight: 700 }}
                >
                  💷 Chore Earnings
                </h2>
                <p className="small mb-0" style={{ color: C.muted }}>
                  Completed chores build up earnings.
                  Parents approve payments separately.
                </p>
              </div>

              <div className="text-end">
                <div className="small" style={{ color: C.muted }}>
                  Earned, Not Yet Paid
                </div>
                <div
                  style={{
                    color: C.navy,
                    fontSize: 27,
                    fontWeight: 750,
                  }}
                >
                  {money(earnedTotal)}
                </div>
              </div>
            </div>
          </div>

          {/* INFORMATION */}
          <div
            className="mt-3"
            style={{
              background: C.white,
              border: `1px solid ${C.border}`,
              borderRadius: 14,
              padding: 16,
            }}
          >
            <h3
              className="h6 mb-2"
              style={{ color: C.navy, fontWeight: 700 }}
            >
              💡 How Chores Work
            </h3>

            <ul
              className="small mb-0 ps-3"
              style={{ color: C.muted, lineHeight: 1.8 }}
            >
              <li>
                Complete everyday responsibilities to build good habits.
              </li>
              <li>
                Some chores finish automatically when ticked.
              </li>
              <li>
                Other chores require parent approval.
              </li>
              <li>
                Completed chores can earn stars or pocket money.
              </li>
              <li>
                Money is never paid automatically.
              </li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
}