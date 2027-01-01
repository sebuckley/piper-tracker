import { useState } from "react";
import { useAppStore } from "../../../store/useAppStore";

/* =========================================================
   DESIGN
========================================================= */

const C = {
  navy: "#1f2a44",
  purple: "#b300ff",
  purpleLight: "#f9efff",
  purpleBorder: "#ead5f5",
  white: "#ffffff",
  border: "#e5e7eb",
  muted: "#64748b",
  red: "#b91c1c",
};

const card = {
  background: C.white,
  border: `1px solid ${C.border}`,
  borderRadius: 16,
  padding: 18,
};

const primaryButton = {
  background: C.purple,
  color: C.white,
  border: "1px solid transparent",
  borderRadius: 10,
  padding: "9px 18px",
  fontWeight: 600,
};

const secondaryButton = {
  background: C.white,
  color: C.navy,
  border: `1px solid ${C.border}`,
  borderRadius: 10,
  padding: "9px 18px",
  fontWeight: 600,
};

const inputStyle = {
  borderRadius: 12,
  borderColor: C.border,
};

/* =========================================================
   OPTIONS
========================================================= */

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const HOURS = Array.from(
  { length: 24 },
  (_, index) => String(index).padStart(2, "0")
);

const MINUTES = [
  "00", "05", "10", "15",
  "20", "25", "30", "35",
  "40", "45", "50", "55",
];

const DURATIONS = [
  { value: 30, label: "30 minutes" },
  { value: 45, label: "45 minutes" },
  { value: 60, label: "1 hour" },
  { value: 90, label: "1 hour 30 minutes" },
  { value: 120, label: "2 hours" },
  { value: 180, label: "3 hours" },
];

const STATUS_OPTIONS = [
  { value: "live", label: "Live" },
  { value: "historic", label: "Historic" },
  { value: "cancelled", label: "Cancelled" },
];

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function SessionForm({
  sport,
  editingSession,
  close,
}) {
  const addClassSession = useAppStore(
    (state) => state.addClassSession
  );

  const updateClassSession = useAppStore(
    (state) => state.updateClassSession
  );

  /* ---------------------------------------------------------
     FORM STATE
  --------------------------------------------------------- */

  const [day, setDay] = useState(
    editingSession?.day || ""
  );

  const [hour, setHour] = useState(
    editingSession?.time?.split(":")[0] || ""
  );

  const [minute, setMinute] = useState(
    editingSession?.time?.split(":")[1] || ""
  );

  const [duration, setDuration] = useState(
    editingSession?.duration ?? 60
  );

  const [categories, setCategories] = useState(() => {
    const existing = editingSession?.categories;

    if (Array.isArray(existing)) {
      return existing;
    }

    if (existing && typeof existing === "object") {
      return Object.keys(existing).filter(
        (key) => Boolean(existing[key])
      );
    }

    return [];
  });

  const [clubId, setClubId] = useState(
    editingSession?.clubId || ""
  );

  const [status, setStatus] = useState(
    editingSession?.status || "live"
  );

  const [isFuture, setIsFuture] = useState(
    Boolean(editingSession?.startDate)
  );

  const [startDate, setStartDate] = useState(
    editingSession?.startDate || ""
  );

  const [error, setError] = useState("");

  /* ---------------------------------------------------------
     CATEGORY SELECTION
  --------------------------------------------------------- */

  const toggleCategory = (id) => {
    setCategories((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  /* ---------------------------------------------------------
     SAVE
  --------------------------------------------------------- */

  const save = () => {
    if (!day) {
      setError("Please select a day.");
      return;
    }

    if (!hour || !minute) {
      setError("Please select a start time.");
      return;
    }

    if (isFuture && !startDate) {
      setError("Please select a start date.");
      return;
    }

    const time = `${hour}:${minute}`;

    const payload = {
      day,
      time,
      duration: Number(duration),
      categories,
      clubId,
      status,
      startDate: isFuture ? startDate : null,
    };

    try {
      if (editingSession) {
        updateClassSession(
          sport.id,
          editingSession.id,
          payload
        );
      } else {
        addClassSession(
          sport.id,
          day,
          time,
          Number(duration),
          categories,
          clubId,
          status,
          isFuture ? startDate : null
        );
      }

      close();
    } catch (err) {
      setError(
        err?.message || "Unable to save this session."
      );
    }
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div style={{ ...card, marginBottom: 20 }}>
      {/* HEADER */}
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h3
            className="h4 mb-1"
            style={{
              color: C.navy,
              fontWeight: 600,
            }}
          >
            {editingSession
              ? "✏️ Edit Session"
              : "📅 New Session"}
          </h3>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            {editingSession
              ? "Update the schedule and details for this class."
              : "Set up a class session and choose when it takes place."}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          style={secondaryButton}
          onClick={close}
          aria-label="Close session form"
        >
          ✕
        </button>
      </div>

      {/* SCHEDULE */}
      <div className="mb-4">
        <h4
          className="h6 mb-3"
          style={{
            color: C.navy,
            fontWeight: 700,
          }}
        >
          📅 Schedule
        </h4>

        <div className="row g-3">
          {/* DAY */}
          <div className="col-12">
            <label
              htmlFor="session-day"
              className="form-label fw-semibold"
            >
              Day of the Week
            </label>

            <select
              id="session-day"
              className="form-select"
              value={day}
              onChange={(event) => {
                setDay(event.target.value);
                setError("");
              }}
              style={inputStyle}
            >
              <option value="">Select a day</option>

              {DAYS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* HOUR */}
          <div className="col-6 col-md-4">
            <label
              htmlFor="session-hour"
              className="form-label fw-semibold"
            >
              Hour
            </label>

            <select
              id="session-hour"
              className="form-select"
              value={hour}
              onChange={(event) => {
                setHour(event.target.value);
                setError("");
              }}
              style={inputStyle}
            >
              <option value="">Hour</option>

              {HOURS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* MINUTE */}
          <div className="col-6 col-md-4">
            <label
              htmlFor="session-minute"
              className="form-label fw-semibold"
            >
              Minute
            </label>

            <select
              id="session-minute"
              className="form-select"
              value={minute}
              onChange={(event) => {
                setMinute(event.target.value);
                setError("");
              }}
              style={inputStyle}
            >
              <option value="">Minute</option>

              {MINUTES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* DURATION */}
          <div className="col-12 col-md-4">
            <label
              htmlFor="session-duration"
              className="form-label fw-semibold"
            >
              Duration
            </label>

            <select
              id="session-duration"
              className="form-select"
              value={duration}
              onChange={(event) =>
                setDuration(Number(event.target.value))
              }
              style={inputStyle}
            >
              {DURATIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* START DATE */}
      <div className="mb-4">
        <h4
          className="h6 mb-3"
          style={{
            color: C.navy,
            fontWeight: 700,
          }}
        >
          🗓️ Start Date
        </h4>

        <div className="mb-3">
          <label
            htmlFor="session-start-option"
            className="form-label fw-semibold"
          >
            When should this session start?
          </label>

          <select
            id="session-start-option"
            className="form-select"
            value={isFuture ? "future" : "now"}
            onChange={(event) => {
              const future =
                event.target.value === "future";

              setIsFuture(future);

              if (!future) {
                setStartDate("");
              }

              setError("");
            }}
            style={inputStyle}
          >
            <option value="now">Now</option>
            <option value="future">Future date</option>
          </select>
        </div>

        {isFuture && (
          <div>
            <label
              htmlFor="session-start-date"
              className="form-label fw-semibold"
            >
              Start Date
            </label>

            <input
              id="session-start-date"
              type="date"
              className="form-control"
              value={startDate}
              onChange={(event) => {
                setStartDate(event.target.value);
                setError("");
              }}
              style={inputStyle}
            />
          </div>
        )}
      </div>

      {/* SESSION DETAILS */}
      <div className="mb-4">
        <h4
          className="h6 mb-3"
          style={{
            color: C.navy,
            fontWeight: 700,
          }}
        >
          🏟️ Session Details
        </h4>

        <div className="row g-3">
          {/* CLUB */}
          <div className="col-12 col-md-6">
            <label
              htmlFor="session-club"
              className="form-label fw-semibold"
            >
              Club / Provider
            </label>

            <select
              id="session-club"
              className="form-select"
              value={clubId}
              onChange={(event) =>
                setClubId(event.target.value)
              }
              style={inputStyle}
            >
              <option value="">Select Club</option>

              {(sport.clubs || [])
                .filter((club) => !club.hidden)
                .map((club) => (
                  <option key={club.id} value={club.id}>
                    {club.name}
                  </option>
                ))}
            </select>
          </div>

          {/* STATUS */}
          <div className="col-12 col-md-6">
            <label
              htmlFor="session-status"
              className="form-label fw-semibold"
            >
              Status
            </label>

            <select
              id="session-status"
              className="form-select"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value)
              }
              style={inputStyle}
            >
              {STATUS_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* CATEGORIES */}
      <div className="mb-4">
        <h4
          className="h6 mb-2"
          style={{
            color: C.navy,
            fontWeight: 700,
          }}
        >
          📚 Categories
        </h4>

        <p
          className="small mb-3"
          style={{ color: C.muted }}
        >
          Select the categories covered by this session.
        </p>

        {(sport.categories || []).length === 0 ? (
          <div
            className="small"
            style={{ color: C.muted }}
          >
            No categories available for this sport.
          </div>
        ) : (
          <div className="d-flex flex-wrap gap-2">
            {(sport.categories || []).map((category) => {
              const active = categories.includes(category.id);

              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    toggleCategory(category.id)
                  }
                  style={{
                    padding: "9px 15px",
                    borderRadius: 20,
                    border: active
                      ? `2px solid ${C.purple}`
                      : `1px solid ${C.border}`,
                    background: active
                      ? C.purpleLight
                      : C.white,
                    color: active
                      ? C.purple
                      : C.navy,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {active ? "✓ " : ""}
                  {category.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="small mb-3"
          style={{
            color: C.red,
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: 10,
            padding: 12,
          }}
        >
          {error}
        </div>
      )}

      {/* ACTIONS */}
      <div className="d-flex flex-wrap justify-content-end gap-2">
        <button
          type="button"
          className="btn"
          style={secondaryButton}
          onClick={close}
        >
          Cancel
        </button>

        <button
          type="button"
          className="btn"
          style={primaryButton}
          onClick={save}
        >
          {editingSession
            ? "Save Changes"
            : "Save Session"}
        </button>
      </div>
    </div>
  );
}