import { useEffect, useState } from "react";
import { useAppStore } from "../../../store/useAppStore";

const EMPTY = [];

const COLORS = {
  navy: "#1f2a44",
  purple: "#b300ff",
  border: "#e5e7eb",
  muted: "#64748b",
  green: "#15803d",
  greenBg: "#f0fdf4",
  amber: "#b45309",
  amberBg: "#fffbeb",
  red: "#b91c1c",
  redBg: "#fef2f2",
};

const getToday = () => {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDate = (value) => {
  if (!value) return "";

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatRange = (startDate, endDate) => {
  if (startDate === endDate) {
    return formatDate(startDate);
  }

  return `${formatDate(startDate)} – ${formatDate(endDate)}`;
};

export default function ClubClosures({ sport, club, isEdit }) {
  const childId = useAppStore((state) => state.activeChild);
  const familyId = useAppStore((state) => state.familyGroupId);

  const closures = useAppStore(
    (state) => state.clubClosures || EMPTY
  );

  const load = useAppStore(
    (state) => state.loadSportsCalendar
  );

  const save = useAppStore(
    (state) => state.saveClubClosure
  );

  const remove = useAppStore(
    (state) => state.deleteClubClosure
  );

  const [expanded, setExpanded] = useState(false);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [today, setToday] = useState(getToday);

  useEffect(() => {
    const updateToday = () => setToday(getToday());

    const interval = window.setInterval(updateToday, 60000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!familyId || !childId) return;

    let cancelled = false;

    load().catch((err) => {
      console.error("Could not load club closures", err);

      if (!cancelled) {
        setError("Could not load club closures.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [load, familyId, childId]);

  // Closures for the selected child, sport and club.
  const relevant = closures
    .filter(
      (item) =>
        item.childId === childId &&
        item.sportId === sport?.id &&
        item.clubId === club?.id
    )
    .sort((a, b) =>
      (a.startDate || "").localeCompare(b.startDate || "")
    );

  // Include closures that are active or in the future.
  const futureClosures = relevant.filter(
    (item) =>
      item.startDate &&
      item.endDate &&
      item.endDate >= today
  );

  // Find currently active closures.
  const currentClosures = futureClosures.filter(
    (item) =>
      item.startDate <= today &&
      item.endDate >= today
  );

  const currentClosure = [...currentClosures].sort(
    (a, b) => b.endDate.localeCompare(a.endDate)
  )[0];

  // Find the next closure that has not started.
  const nextClosure = futureClosures.find(
    (item) => item.startDate > today
  );

  const isClosed = Boolean(currentClosure);
  const hasUpcoming = Boolean(nextClosure);

  const status = isClosed
    ? {
        label: "Currently closed",
        title: "Club currently closed",
        description:
          currentClosure.reason || "Scheduled club closure",
        dates: formatRange(
          currentClosure.startDate,
          currentClosure.endDate
        ),
        color: COLORS.red,
        background: COLORS.redBg,
        icon: "🔴",
      }
    : hasUpcoming
    ? {
        label: "Upcoming closure",
        title: "Next club closure",
        description:
          nextClosure.reason || "Scheduled club closure",
        dates: formatRange(
          nextClosure.startDate,
          nextClosure.endDate
        ),
        color: COLORS.amber,
        background: COLORS.amberBg,
        icon: "🟠",
      }
    : {
        label: "No upcoming closures",
        title: "No upcoming closures",
        description:
          "No future club closures have been recorded.",
        dates: null,
        color: COLORS.green,
        background: COLORS.greenBg,
        icon: "🟢",
      };

  const openAddForm = () => {
    setForm({
      startDate: "",
      endDate: "",
      reason: "",
    });

    setError("");
    setExpanded(true);
  };

  const openEditForm = (item) => {
    setForm({ ...item });
    setError("");
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!form || saving) return;

    if (
      !form.startDate ||
      !form.endDate ||
      form.endDate < form.startDate
    ) {
      setError("Please enter a valid closure date range.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await save({
        ...form,
        childId,
        sportId: sport.id,
        clubId: club.id,
        reason: (form.reason || "").trim(),
      });

      setForm(null);
    } catch (err) {
      console.error("Could not save closure", err);

      setError(
        "Could not save the closure. Check the dates and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (item) => {
    if (
      !window.confirm(
        "Remove this club closure? Sessions may reappear."
      )
    ) {
      return;
    }

    setRemovingId(item.id);
    setError("");

    try {
      await remove(item.id);

      if (form?.id === item.id) {
        setForm(null);
      }
    } catch (err) {
      console.error("Could not remove closure", err);
      setError("Could not remove the closure.");
    } finally {
      setRemovingId(null);
    }
  };

  const fieldStyle = {
    borderRadius: 12,
    border: `1px solid ${COLORS.border}`,
    minHeight: 42,
  };

  const primaryButtonStyle = {
    backgroundColor: COLORS.purple,
    color: "#fff",
    border: "none",
    borderRadius: 10,
    padding: "8px 16px",
    fontWeight: 600,
  };

  const secondaryButtonStyle = {
    backgroundColor: "#fff",
    color: COLORS.navy,
    border: `1px solid ${COLORS.border}`,
    borderRadius: 10,
    padding: "8px 14px",
    fontWeight: 600,
  };

  return (
    <section
      className="mt-3"
      style={{
        background: "#fff",
        
        border: `1px solid ${COLORS.border}`,
        borderRadius: 16,
        padding: 16,
        width: "100%",
        minWidth: 0,
        
      }}
    >
{/* HEADER */}
<div
  className="d-flex align-items-center flex-wrap gap-2"
  style={{
    width: "100%",
    justifyContent: "flex-start",
    textAlign: "left",
    marginRight: "auto",

  }}
>
  <div
    style={{
      textAlign: "left",
      marginRight: "auto",
    }}
  >
    <h3
      className="h5 mb-1"
      style={{
        color: COLORS.navy,
        fontWeight: 700,
        textAlign: "left",
      }}
    >
      📅 Club closures
    </h3>

    <p
      className="mb-0 small"
      style={{
        color: COLORS.muted,
        textAlign: "left",
      }}
    >
      Closure dates and upcoming changes
    </p>
  </div>

  {isEdit && (
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls="club-closures-details"
      onClick={() => {
        setExpanded((previous) => !previous);
        setForm(null);
        setError("");
      }}
      style={secondaryButtonStyle}
    >
      {expanded ? "Hide details ▲" : "View closures ▼"}
    </button>
  )}
</div>

      {/* CURRENT STATUS */}
      <div
        className="mt-3"
        style={{
          backgroundColor: status.background,
          borderRadius: 12,
          padding: 14,
          minWidth: 0,
          height: "150px",
        }}
      >
        <div className="d-flex align-items-start gap-3">
<span
  aria-hidden="true"
  style={{
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    height: 44,
    minWidth: 44,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    fontSize: 20,
    lineHeight: 1,
    flexShrink: 0,
  }}
>
  {status.icon}
</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              className="small mb-1"
                style={{
                  color: status.color,
                  fontWeight: 700,
                  fontSize: 17,
                  overflowWrap: "anywhere",
                }}
            >
              Current status
            </div>

            <div
              style={{
                  color: COLORS.navy,
                  fontWeight: 700,
                  fontSize: 17,
                  overflowWrap: "anywhere",
              }}
            >
              {status.title}
            </div>

            {status.dates && (
              <div
                className="mt-1"
                style={{
                  color: COLORS.navy,
                  fontWeight: 600,
                }}
              >
                {status.dates}
              </div>
            )}

            <div
              className="small mt-1"
              style={{ color: COLORS.muted }}
            >
              {status.description}
            </div>
          </div>
        </div>
      </div>

      {/* EXPANDABLE DETAILS */}
      {expanded && (
        <div
          id="club-closures-details"
          className="mt-4"
          style={{
            borderTop: `1px solid ${COLORS.border}`,
            paddingTop: 16,
          }}
        >
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <div>
              <h4
                className="h6 mb-1"
                style={{
                  color: COLORS.navy,
                  fontWeight: 700,
                }}
              >
                Upcoming closures
              </h4>

              <span
                className="small"
                style={{ color: COLORS.muted }}
              >
                {futureClosures.length === 0
                  ? "No closures recorded"
                  : `${futureClosures.length} closure${
                      futureClosures.length === 1 ? "" : "s"
                    } recorded`}
              </span>
            </div>

            {!form && (
              <button
                type="button"
                onClick={openAddForm}
                style={primaryButtonStyle}
              >
                + Add closure
              </button>
            )}
          </div>

          {/* CLOSURE LIST */}
          {futureClosures.length > 0 ? (
            <div className="d-flex flex-column gap-2">
              {futureClosures.map((item) => {
                const active =
                  item.startDate <= today &&
                  item.endDate >= today;

                return (
                  <div
                    key={item.id}
                    style={{
                      background: "#fff",
                      border: `1px solid ${COLORS.border}`,
                      borderRadius: 12,
                      padding: 12,
                      minWidth: 0,
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-start flex-wrap gap-3">
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="d-flex align-items-center flex-wrap gap-2 mb-1">
                          <span
                            style={{
                              color: COLORS.navy,
                              fontWeight: 700,
                            }}
                          >
                            {formatRange(
                              item.startDate,
                              item.endDate
                            )}
                          </span>

                          {active && (
                            <span
                              className="small"
                              style={{
                                background: COLORS.redBg,
                                color: COLORS.red,
                                borderRadius: 20,
                                padding: "3px 9px",
                                fontWeight: 700,
                              }}
                            >
                              Active
                            </span>
                          )}
                        </div>

                        <div
                          className="small"
                          style={{ color: COLORS.muted }}
                        >
                          {item.reason || "Club closure"}
                        </div>
                      </div>

                      <div className="d-flex gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          disabled={saving || removingId !== null}
                          style={secondaryButtonStyle}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemove(item)}
                          disabled={saving || removingId !== null}
                          style={{
                            ...secondaryButtonStyle,
                            color: COLORS.red,
                            borderColor: "#fecaca",
                          }}
                        >
                          {removingId === item.id
                            ? "Removing..."
                            : "Remove"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              className="text-center"
              style={{
                border: `1px dashed ${COLORS.border}`,
                borderRadius: 12,
                padding: 20,
                color: COLORS.muted,
              }}
            >
              <div style={{ fontSize: 24 }}>📅</div>

              <div
                className="mt-2"
                style={{
                  color: COLORS.navy,
                  fontWeight: 600,
                }}
              >
                No upcoming closures
              </div>

              <div className="small mt-1">
                Add any known holidays, breaks or club closures.
              </div>
            </div>
          )}

          {/* ADD / EDIT FORM */}
          {form && (
            <form
              onSubmit={handleSave}
              className="mt-3"
              style={{
                background: "#fff",
                border: `1px solid ${COLORS.border}`,
                borderRadius: 16,
                padding: 16,
              }}
            >
              <h4
                className="h6 mb-3"
                style={{
                  color: COLORS.navy,
                  fontWeight: 700,
                }}
              >
                {form.id ? "Edit closure" : "Add club closure"}
              </h4>

              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label
                    htmlFor="closure-start"
                    className="form-label fw-semibold"
                  >
                    From
                  </label>

                  <input
                    id="closure-start"
                    required
                    type="date"
                    className="form-control"
                    style={fieldStyle}
                    value={form.startDate || ""}
                    onChange={(event) => {
                      const startDate = event.target.value;

                      setForm((previous) => ({
                        ...previous,
                        startDate,
                        endDate:
                          previous.endDate &&
                          previous.endDate < startDate
                            ? startDate
                            : previous.endDate,
                      }));
                    }}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label
                    htmlFor="closure-end"
                    className="form-label fw-semibold"
                  >
                    To
                  </label>

                  <input
                    id="closure-end"
                    required
                    type="date"
                    min={form.startDate || undefined}
                    className="form-control"
                    style={fieldStyle}
                    value={form.endDate || ""}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        endDate: event.target.value,
                      }))
                    }
                  />
                </div>

                <div className="col-12">
                  <label
                    htmlFor="closure-reason"
                    className="form-label fw-semibold"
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
                    id="closure-reason"
                    type="text"
                    maxLength={500}
                    className="form-control"
                    style={fieldStyle}
                    placeholder="e.g. Christmas holidays"
                    value={form.reason || ""}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        reason: event.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 flex-wrap mt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setForm(null);
                    setError("");
                  }}
                  style={secondaryButtonStyle}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    ...primaryButtonStyle,
                    opacity: saving ? 0.65 : 1,
                  }}
                >
                  {saving ? "Saving..." : "Save closure"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ERROR MESSAGE */}
      {error && (
        <div
          role="alert"
          className="small mt-3"
          style={{
            color: COLORS.red,
            background: COLORS.redBg,
            borderRadius: 10,
            padding: 12,
          }}
        >
          {error}
        </div>
      )}

    </section>
  );
}