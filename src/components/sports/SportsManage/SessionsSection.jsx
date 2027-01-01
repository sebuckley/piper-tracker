import { useState } from "react";
import SessionForm from "./SessionForm";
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
  red: "#cc0033",
  green: "#15803d",
  greenLight: "#f0fdf4",
  amber: "#92400e",
  amberLight: "#fffbeb",
  blue: "#1d4ed8",
  blueLight: "#eff6ff",
  blueBorder: "#bfdbfe",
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
  padding: "8px 15px",
  fontWeight: 600,
};

const secondaryButton = {
  background: C.white,
  color: C.navy,
  border: `1px solid ${C.border}`,
  borderRadius: 10,
  padding: "8px 15px",
  fontWeight: 600,
};

const dangerButton = {
  background: C.white,
  color: C.red,
  border: "1px solid #f2c5d0",
  borderRadius: 10,
  padding: "8px 15px",
  fontWeight: 600,
};

/* =========================================================
   HELPERS
========================================================= */

function formatDate(value) {
  if (!value) return "";

  const text = String(value);

  const date = /^\d{4}-\d{2}-\d{2}$/.test(text)
    ? new Date(`${text}T12:00:00`)
    : new Date(text);

  if (Number.isNaN(date.getTime())) {
    return text;
  }

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusStyle(status) {
  switch (String(status).toLowerCase()) {
    case "live":
      return {
        background: C.greenLight,
        color: C.green,
      };

    case "historic":
      return {
        background: C.purpleLight,
        color: C.purple,
      };

    case "cancelled":
      return {
        background: C.amberLight,
        color: C.amber,
      };

    default:
      return {
        background: "#f8fafc",
        color: C.muted,
      };
  }
}

/* =========================================================
   SELECTION HELPERS

   Supports:
   - ["ballet", "pom"]
   - [{ id: "ballet", name: "Ballet" }]
   - { ballet: true, pom: true }
   - Single string values

   Also resolves IDs against available sport definitions.
========================================================= */

function normaliseSelection(value) {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  if (typeof value === "string") {
    return value.trim() ? [value] : [];
  }

  if (typeof value === "object") {
    if (
      value.id ||
      value.name ||
      value.label ||
      value.title
    ) {
      return [value];
    }

    return Object.entries(value)
      .filter(([, selected]) => Boolean(selected))
      .map(([key]) => key);
  }

  return [];
}

function getItemLabel(item, definitions = []) {
  if (item == null) return "";

  const value =
    typeof item === "object"
      ? item.name ||
        item.label ||
        item.title ||
        item.id ||
        item.templateId
      : item;

  if (!value) return "";

  const match = definitions.find((definition) => {
    if (typeof definition === "string") {
      return String(definition) === String(value);
    }

    return (
      String(definition.id) === String(value) ||
      String(definition.templateId) === String(value) ||
      String(definition.name) === String(value) ||
      String(definition.label) === String(value)
    );
  });

  if (!match) return String(value);

  if (typeof match === "string") return match;

  return (
    match.name ||
    match.label ||
    match.title ||
    String(value)
  );
}

function resolveLabels(value, definitions = []) {
  return [
    ...new Set(
      normaliseSelection(value)
        .map((item) => getItemLabel(item, definitions))
        .filter(Boolean)
    ),
  ];
}

function firstDefined(...values) {
  return values.find(
    (value) => value !== undefined && value !== null
  );
}

/* =========================================================
   BADGE GROUP
========================================================= */

function BadgeGroup({
  title,
  icon,
  items,
  background,
  border,
  colour,
}) {
  if (!items.length) return null;

  return (
    <div>
      <div
        className="small fw-semibold mb-2"
        style={{ color: C.navy }}
      >
        {icon} {title}
      </div>

      <div className="d-flex flex-wrap justify-content-center gap-2">
        {items.map((item, index) => (
          <span
            key={`${item}-${index}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "6px 12px",
              borderRadius: 20,
              background,
              border: `1px solid ${border}`,
              color: colour,
              fontWeight: 650,
              fontSize: 12,
              overflowWrap: "anywhere",
            }}
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   SESSION CARD
========================================================= */

function SessionCard({
  session,
  sport,
  onEdit,
  onRemove,
}) {
  const club = (sport.clubs || []).find(
    (item) => String(item.id) === String(session.clubId)
  );

  const clubName =
    club?.name ||
    session.clubName ||
    "Club not assigned";

  const categoryDefinitions = sport.categories || [];

  const categories = resolveLabels(
    session.categories,
    categoryDefinitions
  );

  /*
   * Class types:
   * Prefer explicit session type selections.
   * Fall back to categories if the existing form
   * uses categories to represent Ballet, Cheer, Pom, etc.
   */
  const explicitTypes = firstDefined(
    session.classTypes,
    session.types,
    session.activityTypes,
    session.disciplines,
    session.classType,
    session.type
  );

  const typeDefinitions = firstDefined(
    sport.classTypes,
    sport.types,
    sport.activityTypes,
    sport.disciplines,
    categoryDefinitions
  );

  const types = resolveLabels(
    explicitTypes !== undefined
      ? explicitTypes
      : session.categories,
    Array.isArray(typeDefinitions)
      ? typeDefinitions
      : categoryDefinitions
  );

  /*
   * Themes:
   * Read the themes selected for this session.
   */
  const themeValue = firstDefined(
    session.themes,
    session.themeIds,
    session.selectedThemes,
    session.classThemes,
    session.theme
  );

  const themeDefinitions = firstDefined(
    sport.themes,
    sport.classThemes,
    sport.sessionThemes
  );

  const themes = resolveLabels(
    themeValue,
    Array.isArray(themeDefinitions)
      ? themeDefinitions
      : []
  );

  const status = session.status || "live";

  return (
    <div
      style={{
        background: C.white,
        border: `1px solid ${C.purpleBorder}`,
        borderRadius: 18,
        overflow: "hidden",
        height: "100%",
        boxShadow:
          "0 3px 12px rgba(31,42,68,0.04)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* ============================================
          PROMINENT CLUB HEADER
      ============================================ */}

      <div
        style={{
          background:
            "linear-gradient(110deg, #f4e4ff 0%, #fbf6ff 100%)",
          borderBottom: `1px solid ${C.purpleBorder}`,
          padding: "17px 18px",
        }}
      >
        <div className="d-flex align-items-center gap-3">
          <div
            aria-hidden="true"
            style={{
              width: 48,
              height: 48,
              minWidth: 48,
              borderRadius: 13,
              background: C.white,
              border: `1px solid ${C.purpleBorder}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 24,
            }}
          >
            🏟️
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              className="small fw-semibold mb-1"
              style={{ color: C.purple }}
            >
              CLUB / PROVIDER
            </div>

            <h4
              className="h6 mb-0"
              style={{
                color: C.navy,
                fontWeight: 750,
                fontSize: 17,
                overflowWrap: "anywhere",
              }}
            >
              {clubName}
            </h4>
          </div>

          <span
            className="small fw-semibold"
            style={{
              ...getStatusStyle(status),
              borderRadius: 20,
              padding: "6px 11px",
              textTransform: "capitalize",
              flexShrink: 0,
            }}
          >
            {status}
          </span>
        </div>
      </div>

      {/* ============================================
          SESSION BODY
      ============================================ */}

<div
  style={{
    padding: 18,
    display: "flex",
    flexDirection: "column",
    flex: 1,
    textAlign: "center",
    alignItems: "center",
  }}
>
{/* DAY AND TIME */}
<div
  style={{
    display: "grid",
    gridTemplateColumns: "46px minmax(0, 1fr)",
    alignItems: "center",
    gap: 14,
    width: "100%",
    marginBottom: 16,
  }}
>
  {/* LEFT COLUMN - ICON */}
  <div
    aria-hidden="true"
    style={{
      width: 46,
      height: 46,
      borderRadius: 13,
      background: C.purpleLight,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 23,
    }}
  >
    📅
  </div>

  {/* RIGHT COLUMN - TWO ROWS */}
  <div
    style={{
      minWidth: 0,
      textAlign: "center",
    }}
  >
    <h5
      className="h6 mb-1"
      style={{
        color: C.navy,
        fontWeight: 750,
      }}
    >
      {session.day || "Day not set"}
      {" · "}
      {session.time || "Time not set"}
    </h5>

    <div
      className="small"
      style={{ color: C.muted }}
    >
      {session.duration
        ? `${session.duration} minutes`
        : "Duration not set"}
    </div>
  </div>
</div>

  {/* SESSION START DATE */}
  {session.startDate && (
    <div
      className="small mb-3"
      style={{
        background: "#f8fafc",
        borderRadius: 10,
        padding: "10px 12px",
        color: C.muted,
        width: "100%",
      }}
    >
      <strong style={{ color: C.navy }}>
        Starts:
      </strong>{" "}
      {formatDate(session.startDate)}
    </div>
  )}

  {/* CLASS TYPES */}
  {types.length > 0 && (
    <div className="mb-3 w-100">
      <BadgeGroup
        title="Class Type(s)"
        icon="🎭"
        items={types}
        background={C.purpleLight}
        border={C.purpleBorder}
        colour={C.purple}
      />
    </div>
  )}

  {/* THEMES */}
  {themes.length > 0 && (
    <div className="mb-3 w-100">
      <BadgeGroup
        title="Themes"
        icon="🎨"
        items={themes}
        background={C.blueLight}
        border={C.blueBorder}
        colour={C.blue}
      />
    </div>
  )}

  {/* ACTIONS */}
  <div
    className="d-flex flex-wrap justify-content-end gap-2 mt-auto w-100"
    style={{
      paddingTop: 14,
      borderTop: `1px solid ${C.border}`,
    }}
  >
    <button
      type="button"
      className="btn btn-sm"
      style={secondaryButton}
      onClick={() => onEdit(session)}
    >
      Edit
    </button>

    <button
      type="button"
      className="btn btn-sm"
      style={dangerButton}
      onClick={() => onRemove(session)}
    >
      Remove
    </button>
  </div>
</div>
    </div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function SessionsSection({ sport }) {
  const deleteClassSession = useAppStore(
    (state) => state.deleteClassSession
  );

  const [editingSession, setEditingSession] =
    useState(null);

  const [showForm, setShowForm] = useState(false);

  const sessions = sport.classSessions || [];

  /* ---------------------------------------------------------
     ACTIONS
  --------------------------------------------------------- */

  const openAdd = () => {
    setEditingSession(null);
    setShowForm(true);
  };

  const openEdit = (session) => {
    setEditingSession(session);
    setShowForm(true);
  };

  const closeForm = () => {
    setEditingSession(null);
    setShowForm(false);
  };

  const handleRemove = (session) => {
    deleteClassSession(sport.id, session.id);
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <section className="mt-4">
      {/* SECTION HEADER */}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
        <div>
          <h3
            className="h4 mb-1"
            style={{
              color: C.navy,
              fontWeight: 600,
            }}
          >
            Classes / Sessions
          </h3>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            Manage recurring sessions, schedules,
            clubs and categories.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          style={primaryButton}
          onClick={openAdd}
        >
          + Add Session(s)
        </button>
      </div>

      {/* ADD / EDIT FORM */}

      {showForm && (
        <SessionForm
          key={editingSession?.id || "new-session"}
          sport={sport}
          editingSession={editingSession}
          close={closeForm}
        />
      )}

      {/* EMPTY STATE */}

      {sessions.length === 0 && (
        <div
          style={{
            ...card,
            textAlign: "center",
            padding: "35px 20px",
          }}
        >
          <div
            aria-hidden="true"
            style={{ fontSize: 34 }}
          >
            📅
          </div>

          <h4
            className="h6 mt-3"
            style={{
              color: C.navy,
              fontWeight: 700,
            }}
          >
            No sessions added yet
          </h4>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            Add a class session to start managing
            its schedule and associated club.
          </p>
        </div>
      )}

      {/* SESSION LIST */}

      {sessions.length > 0 && (
        <div className="row g-3">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="col-12 col-lg-6"
            >
              <SessionCard
                session={session}
                sport={sport}
                onEdit={openEdit}
                onRemove={handleRemove}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}