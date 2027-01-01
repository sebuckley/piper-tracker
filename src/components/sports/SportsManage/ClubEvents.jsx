import { useEffect, useId, useMemo, useState } from "react";
import { useAppStore } from "../../../store/useAppStore";
import EmojiPicker from "../../../components/reusable/EmojiPicker";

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
  softPurple: "#f8edff",
};

const EVENT_TYPES = [
  { value: "competition", label: "Competition", icon: "🏆" },
  { value: "exam", label: "Exam / Assessment", icon: "🎓" },
  { value: "performance", label: "Show / Performance", icon: "🎭" },
  { value: "camp", label: "Holiday Camp", icon: "☀️" },
  { value: "special", label: "Special Event", icon: "🎉" },
  { value: "other", label: "Other", icon: "📌" },
];

const EVENT_ICON_SUGGESTIONS = [
  { emoji: "🏆" },
  { emoji: "🥇" },
  { emoji: "🥈" },
  { emoji: "🥉" },
  { emoji: "🏅" },
  { emoji: "🎓" },
  { emoji: "📝" },
  { emoji: "📚" },
  { emoji: "🎭" },
  { emoji: "🎤" },
  { emoji: "🎬" },
  { emoji: "💃" },
  { emoji: "☀️" },
  { emoji: "🏕️" },
  { emoji: "🎉" },
  { emoji: "🎈" },
  { emoji: "📌" },
  { emoji: "🤸" },
  { emoji: "⚽" },
  { emoji: "🏊" },
  { emoji: "🏃" },
  { emoji: "🎾" },
];

const PARTICIPATION_OPTIONS = [
  { value: "none", label: "Not specified" },
  { value: "interested", label: "Interested" },
  { value: "registered", label: "Registered" },
  { value: "attending", label: "Attending" },
  { value: "not_attending", label: "Not attending" },
];

const getToday = () => {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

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
  if (!endDate || startDate === endDate) {
    return formatDate(startDate);
  }

  return `${formatDate(startDate)} – ${formatDate(endDate)}`;
};

const formatTime = (startTime, endTime) => {
  if (!startTime && !endTime) return "";

  if (startTime && endTime) {
    return `${startTime} – ${endTime}`;
  }

  return startTime || endTime;
};

const getEventType = (value) =>
  EVENT_TYPES.find((type) => type.value === value) ||
  EVENT_TYPES[EVENT_TYPES.length - 1];

const getParticipation = (value) =>
  PARTICIPATION_OPTIONS.find((item) => item.value === value) ||
  PARTICIPATION_OPTIONS[0];

const createEmptyForm = () => ({
  title: "",
  type: "competition",
  icon: "🏆",
  startDate: "",
  endDate: "",
  startTime: "",
  endTime: "",
  location: "",
  description: "",
  bookingRequired: false,
  bookingUrl: "",
  cost: "",
  participation: "none",
});

const inputStyle = {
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

export default function ClubEvents({ sport, club, isEdit }) {
  const childId = useAppStore((state) => state.activeChild);
  const familyId = useAppStore((state) => state.familyGroupId);

  const events = useAppStore(
    (state) => state.clubEvents || EMPTY
  );

  const load = useAppStore(
    (state) => state.loadClubEvents
  );

  const save = useAppStore(
    (state) => state.saveClubEvent
  );

  const remove = useAppStore(
    (state) => state.deleteClubEvent
  );

  const instanceId = useId().replace(/:/g, "");
  const detailsId = `${instanceId}-club-events-details`;

  const [expanded, setExpanded] = useState(false);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [today, setToday] = useState(getToday);

  const storeReady =
    typeof load === "function" &&
    typeof save === "function" &&
    typeof remove === "function";

  // Keep dates accurate while the page remains open.
  useEffect(() => {
    const updateToday = () => setToday(getToday());

    const interval = window.setInterval(updateToday, 60000);

    return () => window.clearInterval(interval);
  }, []);

  // Load club events for the active family and child.
  useEffect(() => {
    if (!familyId || !childId || !club?.id || !sport?.id) {
      return;
    }

    if (typeof load !== "function") {
      return;
    }

    let cancelled = false;

    const fetchEvents = async () => {
      setLoading(true);

      try {
        await load();

        if (!cancelled) {
          setError("");
        }
      } catch (err) {
        console.error("Could not load club events", err);

        if (!cancelled) {
          setError("Could not load club events.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchEvents();

    return () => {
      cancelled = true;
    };
  }, [load, familyId, childId, club?.id, sport?.id]);

  // Events belonging to the selected child, sport and club.
  const relevant = useMemo(() => {
    return events
      .filter(
        (item) =>
          item.childId === childId &&
          item.sportId === sport?.id &&
          item.clubId === club?.id
      )
      .sort((a, b) =>
        (a.startDate || "").localeCompare(b.startDate || "")
      );
  }, [events, childId, sport?.id, club?.id]);

  // Include events that are ongoing or in the future.
  const futureEvents = useMemo(() => {
    return relevant.filter((item) => {
      if (!item.startDate) return false;

      const effectiveEndDate =
        item.endDate || item.startDate;

      return effectiveEndDate >= today;
    });
  }, [relevant, today]);

  const currentEvents = futureEvents.filter((item) => {
    const effectiveEndDate =
      item.endDate || item.startDate;

    return (
      item.startDate <= today &&
      effectiveEndDate >= today
    );
  });

  const currentEvent = currentEvents[0];

  const nextEvent = futureEvents.find(
    (item) => item.startDate > today
  );

  const featuredEvent = currentEvent || nextEvent;

  const isOngoing = Boolean(currentEvent);

  const featuredType = featuredEvent
    ? getEventType(featuredEvent.type)
    : null;

  const openAddForm = () => {
    setForm(createEmptyForm());
    setError("");
    setExpanded(true);
  };

  const openEditForm = (item) => {
    setForm({
      ...createEmptyForm(),
      ...item,
    });

    setError("");
    setExpanded(true);
  };

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!form || saving) return;

    if (typeof save !== "function") {
      setError("Club event saving is not configured yet.");
      return;
    }

    if (!form.title.trim()) {
      setError("Please enter an event name.");
      return;
    }

    if (!form.startDate) {
      setError("Please enter an event date.");
      return;
    }

    if (
      form.endDate &&
      form.endDate < form.startDate
    ) {
      setError("The end date cannot be before the start date.");
      return;
    }

    if (
      form.startTime &&
      form.endTime &&
      (!form.endDate ||
        form.endDate === form.startDate) &&
      form.endTime < form.startTime
    ) {
      setError("The end time cannot be before the start time.");
      return;
    }

    if (form.bookingUrl) {
      try {
        const url = new URL(form.bookingUrl);

        if (!["https:", "http:"].includes(url.protocol)) {
          throw new Error("Unsupported URL");
        }
      } catch {
        setError("Please enter a valid booking URL.");
        return;
      }
    }

    if (
      form.cost !== "" &&
      (!Number.isFinite(Number(form.cost)) ||
        Number(form.cost) < 0)
    ) {
      setError("Please enter a valid cost.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await save({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        bookingUrl: form.bookingUrl.trim(),
        endDate: form.endDate || form.startDate,
        cost:
          form.cost === ""
            ? null
            : Number(form.cost),
        childId,
        familyId,
        sportId: sport.id,
        clubId: club.id,
        source: form.source || "family",
      });

      setForm(null);
    } catch (err) {
      console.error("Could not save club event", err);

      setError(
        "Could not save the event. Please check the details and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (item) => {
    if (typeof remove !== "function") {
      setError("Club event deletion is not configured yet.");
      return;
    }

    if (
      !window.confirm(
        `Remove "${item.title}" from club events?`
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
      console.error("Could not remove club event", err);
      setError("Could not remove the event.");
    } finally {
      setRemovingId(null);
    }
  };

  const renderEventDetails = (item) => {
    const eventType = getEventType(item.type);
    const participation = getParticipation(
      item.participation
    );

    const eventTime = formatTime(
      item.startTime,
      item.endTime
    );

    return (
      <div>
        <div className="d-flex align-items-center flex-wrap gap-2 mb-2">
          <span aria-hidden="true">
            {eventType.icon}
          </span>

          <span
            className="small"
            style={{
              color: COLORS.purple,
              fontWeight: 700,
            }}
          >
            {eventType.label}
          </span>
        </div>

        <div
          style={{
            color: COLORS.navy,
            fontWeight: 700,
            fontSize: 16,
            overflowWrap: "anywhere",
          }}
        >
          {item.title}
        </div>

        <div
          className="small mt-2"
          style={{
            color: COLORS.navy,
            fontWeight: 600,
          }}
        >
          📅 {formatRange(item.startDate, item.endDate)}
        </div>

        {eventTime && (
          <div
            className="small mt-1"
            style={{ color: COLORS.muted }}
          >
            🕒 {eventTime}
          </div>
        )}

        {item.location && (
          <div
            className="small mt-1"
            style={{
              color: COLORS.muted,
              overflowWrap: "anywhere",
            }}
          >
            📍 {item.location}
          </div>
        )}

        {item.description && (
          <p
            className="small mt-2 mb-0"
            style={{
              color: COLORS.muted,
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
            }}
          >
            {item.description}
          </p>
        )}

        {item.cost !== null &&
          item.cost !== undefined &&
          item.cost !== "" && (
            <div
              className="small mt-2"
              style={{ color: COLORS.navy }}
            >
              💷 Cost: £
              {Number(item.cost).toLocaleString("en-GB", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
          )}

        {item.bookingRequired && (
          <div
            className="small mt-2"
            style={{
              color: COLORS.amber,
              fontWeight: 600,
            }}
          >
            Booking required
          </div>
        )}

        {item.bookingUrl && (() => {
          let safeUrl = null;

          try {
            const parsed = new URL(item.bookingUrl);

            if (
              parsed.protocol === "https:" ||
              parsed.protocol === "http:"
            ) {
              safeUrl = parsed.href;
            }
          } catch {
            safeUrl = null;
          }

          return safeUrl ? (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="small d-inline-block mt-2"
              style={{
                color: COLORS.purple,
                fontWeight: 600,
                overflowWrap: "anywhere",
              }}
            >
              View booking details ↗
            </a>
          ) : null;
        })()}

        {item.participation &&
          item.participation !== "none" && (
            <div className="mt-2">
              <span
                className="small"
                style={{
                  display: "inline-block",
                  background: COLORS.softPurple,
                  color: COLORS.navy,
                  borderRadius: 20,
                  padding: "4px 10px",
                  fontWeight: 600,
                }}
              >
                {participation.label}
              </span>
            </div>
          )}
      </div>
    );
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
      🏆 Club events
    </h3>

    <p
      className="mb-0 small"
      style={{
        color: COLORS.muted,
        textAlign: "left",
      }}
    >
      Competitions, exams, camps and special events
    </p>
  </div>

  {isEdit && (
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={detailsId}
      onClick={() => {
        setExpanded((previous) => !previous);
        setForm(null);
        setError("");
      }}
      style={secondaryButtonStyle}
    >
      {expanded ? "Hide details ▲" : "View events ▼"}
    </button>
  )}
</div>

      {/* NEXT EVENT STATUS */}
      <div
        className="mt-3"
        style={{
          backgroundColor: featuredEvent
            ? COLORS.softPurple
             : "#fafafa",
          borderRadius: 12,
          padding: 14,
          minWidth: 0,
          height: "150px",
        }}
      >
        {featuredEvent ? (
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
                fontSize: 24,
                lineHeight: 1,
                flexShrink: 0,
              }}
            >
              {featuredType.icon}

            </span>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                className="small mb-1"
                style={{
                  color: COLORS.purple,
                  fontWeight: 700,
                  fontSize: 17,
                  overflowWrap: "anywhere",
                }}
              >
                {isOngoing
                  ? "Happening now"
                  : "Next upcoming event"}
              </div>

              <div
                style={{
                  color: COLORS.navy,
                  fontWeight: 700,
                  fontSize: 17,
                  overflowWrap: "anywhere",
                }}
              >
                {featuredEvent.title}
              </div>

              <div
                className="mt-1"
                style={{
                  color: COLORS.navy,
                  fontWeight: 600,
                }}
              >
                {formatRange(
                  featuredEvent.startDate,
                  featuredEvent.endDate
                )}
              </div>

              <div
                className="small mt-1"
                style={{ color: COLORS.muted }}
              >
                {featuredType.label}
                {featuredEvent.location
                  ? ` · ${featuredEvent.location}`
                  : ""}
              </div>
            </div>
          </div>
        ) : (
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
                fontSize: 24,
                lineHeight: 1,
                flexShrink: 0,
              }}
              >
              📅
            </span>

            <div>
              <div
                style={{
                  color: COLORS.navy,
                  fontWeight: 700,
                }}
              >
                No upcoming events
              </div>

              <div
                className="small mt-1"
                style={{ color: COLORS.muted }}
              >
                No future club events have been recorded.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* EXPANDABLE DETAILS */}
      {expanded && (
        <div
          id={detailsId}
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
                Upcoming events
              </h4>

              <span
                className="small"
                style={{ color: COLORS.muted }}
              >
                {futureEvents.length === 0
                  ? "No events recorded"
                  : `${futureEvents.length} event${
                      futureEvents.length === 1 ? "" : "s"
                    } recorded`}
              </span>
            </div>

            {!form && (
              <button
                type="button"
                onClick={openAddForm}
                disabled={!storeReady}
                style={{
                  ...primaryButtonStyle,
                  opacity: storeReady ? 1 : 0.5,
                }}
              >
                + Add event
              </button>
            )}
          </div>

          {/* EVENT LIST */}
          {futureEvents.length > 0 ? (
            <div className="d-flex flex-column gap-2">
              {futureEvents.map((item) => (
                <div
                  key={item.id}
                  style={{
                    background: "#fff",
                    border: `1px solid ${COLORS.border}`,
                    borderRadius: 12,
                    padding: 14,
                    minWidth: 0,
                  }}
                >
                  <div className="d-flex justify-content-between align-items-start flex-wrap gap-3">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {renderEventDetails(item)}
                    </div>

                    {item.source !== "club" && (
                      <div className="d-flex gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          disabled={
                            saving ||
                            removingId !== null ||
                            !storeReady
                          }
                          style={secondaryButtonStyle}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemove(item)}
                          disabled={
                            saving ||
                            removingId !== null ||
                            !storeReady
                          }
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
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="text-center"
              style={{
                border: `1px dashed ${COLORS.border}`,
                borderRadius: 12,
                padding: 20,
              }}
            >
              <div style={{ fontSize: 26 }}>🏆</div>

              <div
                className="mt-2"
                style={{
                  color: COLORS.navy,
                  fontWeight: 700,
                }}
              >
                No upcoming events
              </div>

              <div
                className="small mt-1"
                style={{ color: COLORS.muted }}
              >
                Add competitions, exams, holiday camps or
                other club activities.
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
                {form.id ? "Edit event" : "Add club event"}
              </h4>

              <div className="row g-3">
                {/* EVENT NAME */}
                <div className="col-12">
                  <label
                    htmlFor={`${instanceId}-title`}
                    className="form-label fw-semibold"
                  >
                    Event name
                  </label>

                  <input
                    id={`${instanceId}-title`}
                    required
                    maxLength={150}
                    className="form-control"
                    style={inputStyle}
                    placeholder="e.g. Regional Gymnastics Competition"
                    value={form.title}
                    onChange={(event) =>
                      updateForm("title", event.target.value)
                    }
                  />
                </div>

                {/* EVENT TYPE & ICON */}
                <div className="col-12">
                <div className="row g-3">

                    {/* EVENT TYPE */}
                    <div className="col-12 col-md-6">
                    <label
                        htmlFor={`${instanceId}-type`}
                        className="form-label fw-semibold"
                    >
                        Event type
                    </label>

                    <select
                        id={`${instanceId}-type`}
                        className="form-select"
                        style={inputStyle}
                        value={form.type}
                        onChange={(event) => {
                        const selectedType = event.target.value;

                        setForm((previous) => ({
                            ...previous,
                            type: selectedType,
                            icon: getEventType(selectedType).icon,
                        }));
                        }}
                    >
                        {EVENT_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                            {type.icon} {type.label}
                        </option>
                        ))}
                    </select>
                    </div>

                    {/* EVENT ICON */}
                    <div className="col-12 col-md-6">
                    <label className="form-label fw-semibold">
                        Event icon
                    </label>

                    <EmojiPicker
                        value={form.icon || getEventType(form.type).icon}
                        onChange={(emoji) => updateForm("icon", emoji)}
                        suggestions={EVENT_ICON_SUGGESTIONS}
                        resolve={(value) => value || "📌"}
                        searchFn={(term) => {
                        if (!term.trim()) {
                            return EVENT_ICON_SUGGESTIONS;
                        }

                        return EVENT_ICON_SUGGESTIONS.filter((item) =>
                            item.emoji.includes(term.trim())
                        );
                        }}
                    />
                    </div>

                </div>
                </div>

                {/* DATES */}
                <div className="col-12 col-md-6">
                  <label
                    htmlFor={`${instanceId}-start-date`}
                    className="form-label fw-semibold"
                  >
                    Start date
                  </label>

                  <input
                    id={`${instanceId}-start-date`}
                    required
                    type="date"
                    className="form-control"
                    style={inputStyle}
                    value={form.startDate}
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
                    htmlFor={`${instanceId}-end-date`}
                    className="form-label fw-semibold"
                  >
                    End date (optional)
                  </label>

                  <input
                    id={`${instanceId}-end-date`}
                    type="date"
                    min={form.startDate || undefined}
                    className="form-control"
                    style={inputStyle}
                    value={form.endDate}
                    onChange={(event) =>
                      updateForm("endDate", event.target.value)
                    }
                  />
                </div>

                {/* TIMES */}
                <div className="col-12 col-md-6">
                  <label
                    htmlFor={`${instanceId}-start-time`}
                    className="form-label fw-semibold"
                  >
                    Start time (optional)
                  </label>

                  <input
                    id={`${instanceId}-start-time`}
                    type="time"
                    className="form-control"
                    style={inputStyle}
                    value={form.startTime}
                    onChange={(event) =>
                      updateForm("startTime", event.target.value)
                    }
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label
                    htmlFor={`${instanceId}-end-time`}
                    className="form-label fw-semibold"
                  >
                    End time (optional)
                  </label>

                  <input
                    id={`${instanceId}-end-time`}
                    type="time"
                    className="form-control"
                    style={inputStyle}
                    value={form.endTime}
                    onChange={(event) =>
                      updateForm("endTime", event.target.value)
                    }
                  />
                </div>

                {/* LOCATION */}
                <div className="col-12">
                  <label
                    htmlFor={`${instanceId}-location`}
                    className="form-label fw-semibold"
                  >
                    Location (optional)
                  </label>

                  <input
                    id={`${instanceId}-location`}
                    maxLength={250}
                    className="form-control"
                    style={inputStyle}
                    placeholder="Venue or address"
                    value={form.location}
                    onChange={(event) =>
                      updateForm("location", event.target.value)
                    }
                  />
                </div>

                {/* DESCRIPTION */}
                <div className="col-12">
                  <label
                    htmlFor={`${instanceId}-description`}
                    className="form-label fw-semibold"
                  >
                    Description (optional)
                  </label>

                  <textarea
                    id={`${instanceId}-description`}
                    rows={3}
                    maxLength={2000}
                    className="form-control"
                    style={{
                      ...inputStyle,
                      minHeight: 90,
                    }}
                    placeholder="Additional information about the event"
                    value={form.description}
                    onChange={(event) =>
                      updateForm(
                        "description",
                        event.target.value
                      )
                    }
                  />
                </div>

                {/* BOOKING */}
                <div className="col-12">
                  <div className="form-check">
                    <input
                      id={`${instanceId}-booking-required`}
                      type="checkbox"
                      className="form-check-input"
                      checked={form.bookingRequired}
                      onChange={(event) =>
                        updateForm(
                          "bookingRequired",
                          event.target.checked
                        )
                      }
                    />

                    <label
                      htmlFor={`${instanceId}-booking-required`}
                      className="form-check-label fw-semibold"
                    >
                      Booking required
                    </label>
                  </div>
                </div>

                {form.bookingRequired && (
                  <div className="col-12">
                    <label
                      htmlFor={`${instanceId}-booking-url`}
                      className="form-label fw-semibold"
                    >
                      Booking URL (optional)
                    </label>

                    <input
                      id={`${instanceId}-booking-url`}
                      type="url"
                      className="form-control"
                      style={inputStyle}
                      placeholder="https://"
                      value={form.bookingUrl}
                      onChange={(event) =>
                        updateForm(
                          "bookingUrl",
                          event.target.value
                        )
                      }
                    />
                  </div>
                )}

                {/* COST */}
                <div className="col-12 col-md-6">
                  <label
                    htmlFor={`${instanceId}-cost`}
                    className="form-label fw-semibold"
                  >
                    Cost (£)
                  </label>

                  <input
                    id={`${instanceId}-cost`}
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-control"
                    style={inputStyle}
                    placeholder="Optional"
                    value={form.cost ?? ""}
                    onChange={(event) =>
                      updateForm("cost", event.target.value)
                    }
                  />
                </div>

                {/* PARTICIPATION */}
                <div className="col-12 col-md-6">
                  <label
                    htmlFor={`${instanceId}-participation`}
                    className="form-label fw-semibold"
                  >
                    Participation
                  </label>

                  <select
                    id={`${instanceId}-participation`}
                    className="form-select"
                    style={inputStyle}
                    value={form.participation}
                    onChange={(event) =>
                      updateForm(
                        "participation",
                        event.target.value
                      )
                    }
                  >
                    {PARTICIPATION_OPTIONS.map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* FORM ACTIONS */}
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
                  {saving ? "Saving..." : "Save event"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* LOADING */}
      {loading && (
        <div
          className="small mt-3"
          role="status"
          style={{ color: COLORS.muted }}
        >
          Loading club events...
        </div>
      )}

      {/* STORE CONFIGURATION NOTICE */}
      {!storeReady && (
        <div
          className="small mt-3"
          role="status"
          style={{
            background: COLORS.amberBg,
            color: COLORS.amber,
            borderRadius: 10,
            padding: 12,
          }}
        >
          Club event management is not configured yet.
          The event store actions need to be connected.
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="small mt-3"
          style={{
            background: COLORS.redBg,
            color: COLORS.red,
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