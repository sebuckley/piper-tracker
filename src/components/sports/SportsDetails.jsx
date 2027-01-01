import { useParams, Link } from "react-router-dom";
import { useAppStore } from "../../store/useAppStore";
import SportLevelsEditor from "./SportsManage/SportsLevels";
import ClubCard from "./SportsManage/ClubCard";
import { DEFAULT_UI_LABELS } from "../../utils/DEFAULT_LABELS";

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
  green: "#15803d",
  greenLight: "#f0fdf4",
  amber: "#b45309",
  amberLight: "#fffbeb",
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
  textDecoration: "none",
};

const secondaryButton = {
  background: C.white,
  color: C.navy,
  border: `1px solid ${C.border}`,
  borderRadius: 10,
  padding: "8px 15px",
  fontWeight: 600,
  textDecoration: "none",
};

/* =========================================================
   DATE HELPERS
========================================================= */

function parseDate(value) {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : value;
  }

  if (typeof value?.toDate === "function") {
    const date = value.toDate();

    return Number.isNaN(date.getTime())
      ? null
      : date;
  }

  if (typeof value?.seconds === "number") {
    const date = new Date(value.seconds * 1000);

    return Number.isNaN(date.getTime())
      ? null
      : date;
  }

  const text = String(value);

  const date = /^\d{4}-\d{2}-\d{2}$/.test(text)
    ? new Date(`${text}T12:00:00`)
    : new Date(text);

  return Number.isNaN(date.getTime())
    ? null
    : date;
}

function formatDate(value) {
  if (!value) return "";

  const date = parseDate(value);

  if (!date) return String(value);

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/*
 * Preserve existing session visibility behaviour.
 *
 * Sessions without a start date are shown.
 * Sessions with a start date no more than seven
 * days away are shown.
 */
function isWithin7Days(session) {
  if (!session.startDate) return true;

  const start = parseDate(session.startDate);

  if (!start) return false;

  const today = new Date();

  const diff =
    (start - today) / (1000 * 60 * 60 * 24);

  return diff <= 7;
}

/* =========================================================
   SESSION SELECTION HELPERS
========================================================= */

function normaliseSessionSelection(value) {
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
      value.templateId ||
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

function resolveSessionLabels(
  value,
  definitions = []
) {
  const items = normaliseSessionSelection(value);

  const availableDefinitions =
    Array.isArray(definitions)
      ? definitions
      : [];

  return [
    ...new Set(
      items
        .map((item) => {
          const raw =
            typeof item === "object"
              ? item.name ||
                item.label ||
                item.title ||
                item.id ||
                item.templateId
              : item;

          if (!raw) return null;

          const match = availableDefinitions.find(
            (definition) => {
              if (typeof definition === "string") {
                return (
                  String(definition) === String(raw)
                );
              }

              if (!definition) return false;

              return (
                String(definition.id) === String(raw) ||
                String(definition.templateId) ===
                  String(raw) ||
                String(definition.name) === String(raw) ||
                String(definition.label) === String(raw)
              );
            }
          );

          if (!match) return String(raw);

          return typeof match === "string"
            ? match
            : match.name ||
                match.label ||
                match.title ||
                String(raw);
        })
        .filter(Boolean)
    ),
  ];
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({
  label,
  value,
  icon,
}) {
  return (
    <div
      style={{
        ...card,
        height: "100%",
        display: "flex",
        alignItems: "center",
        gap: 14,
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: 48,
          height: 48,
          minWidth: 48,
          borderRadius: 13,
          background: C.purpleLight,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 23,
        }}
      >
        {icon}
      </div>

      <div style={{ minWidth: 0 }}>
        <div
          className="small fw-semibold"
          style={{ color: C.muted }}
        >
          {label}
        </div>

        <div
          style={{
            color: C.navy,
            fontSize: 27,
            fontWeight: 750,
            lineHeight: 1.2,
          }}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   SECTION HEADER
========================================================= */

function SectionHeader({
  title,
  description,
  action,
}) {
  return (
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
      <div>
        <h3
          className="h4 mb-1"
          style={{
            color: C.navy,
            fontWeight: 600,
          }}
        >
          {title}
        </h3>

        {description && (
          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

/* =========================================================
   SESSION BADGES
========================================================= */

function SessionBadges({
  title,
  icon,
  items,
  background,
  border,
  colour,
}) {
  if (!items.length) return null;

  return (
    <div className="mb-3">
      <div
        className="small fw-semibold mb-2"
        style={{
          color: C.navy,
          textAlign: "center",
        }}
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
              justifyContent: "center",
              padding: "6px 12px",
              borderRadius: 20,
              background,
              border: `1px solid ${border}`,
              color: colour,
              fontSize: 12,
              fontWeight: 650,
              overflowWrap: "anywhere",
              textAlign: "center",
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
   SESSION CARD - VIEW ONLY
========================================================= */

function SessionCard({
  session,
  clubs,
  sport,
}) {
  const club = clubs.find(
    (item) =>
      String(item.id) === String(session.clubId)
  );

  const clubName =
    club?.name ||
    session.clubName ||
    "Club not assigned";

  const explicitTypes =
    session.classTypes ??
    session.types ??
    session.activityTypes ??
    session.disciplines ??
    session.classType ??
    session.type;

  const typeDefinitions =
    sport.classTypes ??
    sport.types ??
    sport.activityTypes ??
    sport.disciplines ??
    sport.categories ??
    [];

  const types = resolveSessionLabels(
    explicitTypes !== undefined
      ? explicitTypes
      : session.categories,
    typeDefinitions
  );

  const status = session.status || "live";

  const normalisedStatus = String(status).toLowerCase();

  const statusStyle =
    normalisedStatus === "live"
      ? {
          background: C.greenLight,
          color: C.green,
        }
      : normalisedStatus === "cancelled"
      ? {
          background: C.amberLight,
          color: C.amber,
        }
      : {
          background: C.purpleLight,
          color: C.purple,
        };

  return (
    <div
      style={{
        background: C.white,
        border: `1px solid ${C.purpleBorder}`,
        borderRadius: 18,
        overflow: "hidden",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        boxShadow:
          "0 3px 12px rgba(31,42,68,0.04)",
      }}
    >
      {/* ============================================
          CLUB HEADER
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

          <div
            style={{
              minWidth: 0,
              flex: 1,
            }}
          >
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
              ...statusStyle,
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
          SESSION DETAILS
      ============================================ */}

      <div
        style={{
          padding: 18,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          textAlign: "center",
        }}
      >
        {/* DAY AND TIME */}

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "46px minmax(0, 1fr)",
            alignItems: "center",
            gap: 14,
            width: "100%",
            marginBottom: 16,
          }}
        >
          {/* ICON */}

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

          {/* DAY / TIME / DURATION */}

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
          <div className="w-100">
            <SessionBadges
              title="Class Type(s)"
              icon="🎭"
              items={types}
              background={C.purpleLight}
              border={C.purpleBorder}
              colour={C.purple}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   CATEGORY CARD
========================================================= */

function CategoryCard({
  category,
  sportId,
}) {
  const routines = category.routines || [];
  const skills = category.skills || [];

  return (
    <div
      style={{
        ...card,
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div className="d-flex align-items-center gap-3 mb-3">
        <div
          aria-hidden="true"
          style={{
            width: 46,
            height: 46,
            minWidth: 46,
            borderRadius: 13,
            background: C.purpleLight,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 23,
          }}
        >
          📚
        </div>

        <h4
          className="h6 mb-0"
          style={{
            color: C.navy,
            fontWeight: 700,
          }}
        >
          {category.name}
        </h4>
      </div>

      <div className="d-flex flex-wrap gap-3 mb-3">
        <div
          style={{
            flex: "1 1 100px",
            background: "#fafafa",
            borderRadius: 12,
            padding: 12,
            textAlign: "center",
          }}
        >
          <div
            className="small"
            style={{ color: C.muted }}
          >
            Routines
          </div>

          <div
            style={{
              color: C.purple,
              fontSize: 23,
              fontWeight: 700,
            }}
          >
            {routines.length}
          </div>
        </div>

        <div
          style={{
            flex: "1 1 100px",
            background: "#fafafa",
            borderRadius: 12,
            padding: 12,
            textAlign: "center",
          }}
        >
          <div
            className="small"
            style={{ color: C.muted }}
          >
            Skills
          </div>

          <div
            style={{
              color: C.purple,
              fontSize: 23,
              fontWeight: 700,
            }}
          >
            {skills.length}
          </div>
        </div>
      </div>

      <div className="d-flex justify-content-end mt-auto">
        <Link
          to={`/sports/${sportId}/categories/${
            category.templateId || category.id
          }`}
          className="btn btn-sm"
          style={primaryButton}
        >
          View Category →
        </Link>
      </div>
    </div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function SportsDetails() {
  const isViewer = useAppStore(
    (state) => state.isViewer()
  );

  const { id } = useParams();

  const sports = useAppStore(
    (state) => state.sportsClasses ?? []
  );

  /*
   * Existing closure and event collections.
   * Passed to the shared ClubCard.
   */

  const closureRecords = useAppStore(
    (state) =>
      state.clubClosures ??
      state.providerClosures ??
      state.closures ??
      []
  );

  const eventRecords = useAppStore(
    (state) =>
      state.clubEvents ??
      state.providerEvents ??
      state.events ??
      []
  );

  const sport = sports.find(
    (item) => item.templateId === id
  );

  if (!sport) {
    return (
      <div
        className="container py-4"
        style={{ maxWidth: 1200 }}
      >
        <div className="mb-3">
          <nav
            aria-label="Breadcrumb"
            style={{
              fontWeight: 600,
              fontSize: 18,
              textAlign: "left",
            }}
          >
            <Link
              to="/sports"
              style={{
                color: C.purple,
                textDecoration: "none",
              }}
            >
              Sports & Activities
            </Link>

            <span
              style={{
                color: C.navy,
                margin: "0 6px",
              }}
            >
              ›
            </span>

            <span style={{ color: C.navy }}>
              Sport not found
            </span>
          </nav>
        </div>

        <div
          className="alert alert-warning"
          role="alert"
        >
          Sport not found.
        </div>
      </div>
    );
  }

  const categories = sport.categories || [];
  const clubs = sport.clubs || [];
  const sessions = sport.classSessions || [];

  const visibleClubs = clubs.filter(
    (club) => !club.hidden
  );

  const visibleSessions = sessions.filter(
    isWithin7Days
  );

  const totalRoutines = categories.reduce(
    (total, category) =>
      total + (category.routines || []).length,
    0
  );

  const totalSkills = categories.reduce(
    (total, category) =>
      total +
      (category.skills || []).length +
      (category.routines || []).reduce(
        (routineTotal, routine) =>
          routineTotal +
          (routine.skills || []).length,
        0
      ),
    0
  );

  const labels = {
    ...DEFAULT_UI_LABELS,
    ...(sport.uiLabels || {}),
  };

  const sportId = sport.templateId;

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div
      className="container-fluid py-4 px-3 px-lg-4"
      style={{
        maxWidth: 1440,
        margin: "0 auto",
        color: C.navy,
      }}
    >
      {/* BREADCRUMB */}

      <div className="mb-3">
        <nav
          aria-label="Breadcrumb"
          style={{
            fontWeight: 600,
            fontSize: 18,
            textAlign: "left",
          }}
        >
          <Link
            to="/sports"
            style={{
              color: C.purple,
              textDecoration: "none",
            }}
          >
            Sports & Activities
          </Link>

          <span
            style={{
              color: C.navy,
              margin: "0 6px",
            }}
          >
            ›
          </span>

          <span style={{ color: C.navy }}>
            {sport.name}
          </span>
        </nav>
      </div>

      {/* PAGE TITLE */}

      <h2
        className="h3 mt-3 mb-4 text-center"
        style={{
          color: C.purple,
          fontWeight: 700,
          letterSpacing: "0.5px",
        }}
      >
        {sport.name}
      </h2>

      {/* SPORT OVERVIEW */}

      <section className="mb-4">
        <SectionHeader
          title="Sport Overview"
          description="A quick summary of sessions, categories and progress structure."
        />

        <div className="row g-3 mb-3">
          <div className="col-6 col-lg-3">
            <SummaryCard
              label="Sessions"
              value={sessions.length}
              icon="📅"
            />
          </div>

          <div className="col-6 col-lg-3">
            <SummaryCard
              label={labels.categoryPlural}
              value={categories.length}
              icon="📚"
            />
          </div>

          <div className="col-6 col-lg-3">
            <SummaryCard
              label={labels.routinePlural || "Routines"}
              value={totalRoutines}
              icon="🔄"
            />
          </div>

          <div className="col-6 col-lg-3">
            <SummaryCard
              label="Skills"
              value={totalSkills}
              icon="⭐"
            />
          </div>
        </div>

        {/* ACTIONS */}

        <div className="d-flex flex-wrap justify-content-end gap-2">
          {!isViewer && (
            <Link
              to={`/sports/${sportId}/manage`}
              className="btn btn-sm"
              style={secondaryButton}
            >
              ⚙️ Manage
            </Link>
          )}

          {!isViewer && (
            <Link
              to={`/sports/${sportId}/feedback`}
              className="btn btn-sm"
              style={primaryButton}
            >
              ⭐ Session Feedback
            </Link>
          )}

          <Link
            to={`/sports/${sportId}/history`}
            className="btn btn-sm"
            style={secondaryButton}
          >
            📖 Session History
          </Link>
        </div>
      </section>

      {/* CLUBS / PROVIDERS */}

      <section className="mb-4">
        <SectionHeader
          title={`${sport.name} Clubs / Providers`}
          description="Club details, upcoming closures and the next scheduled event."
        />

        {visibleClubs.length === 0 ? (
          <div
            style={{
              ...card,
              color: C.muted,
              fontSize: 14,
            }}
          >
            No clubs added yet.
          </div>
        ) : (
          <div className="row g-3">
            {visibleClubs.map((club) => (
              <div
                key={club.id}
                className="col-12"
              >
                <ClubCard
                  sport={sport}
                  club={club}
                  mode="view"
                  closureRecords={closureRecords}
                  eventRecords={eventRecords}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* CLASS SESSIONS */}

      <section className="mb-4">
        <SectionHeader
          title="Class Sessions (Next 7 Days)"
          description="Upcoming sessions, clubs and class types."
        />

        {visibleSessions.length === 0 ? (
          <div
            style={{
              ...card,
              color: C.muted,
              fontSize: 14,
            }}
          >
            No upcoming sessions.
          </div>
        ) : (
          <div className="row g-3">
            {visibleSessions.map((session) => (
              <div
                key={session.id}
                className="col-12 col-lg-6"
              >
                <SessionCard
                  session={session}
                  clubs={clubs}
                  sport={sport}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* LEVELS */}

      <section className="mb-4">
        <SectionHeader
          title="Levels"
          description="The stages and progression structure for this sport."
        />

        <SportLevelsEditor
          sport={sport}
          updateSport={() => {}}
          edit={false}
        />
      </section>

      {/* CATEGORIES */}

      <section className="mb-4">
        <SectionHeader
          title={labels.categoryPlural}
          description="Explore the routines and skills organised within each category."
        />

        {categories.length === 0 ? (
          <div
            style={{
              ...card,
              color: C.muted,
              fontSize: 14,
            }}
          >
            No categories added yet.
          </div>
        ) : (
          <div className="row g-3">
            {categories.map((category) => (
              <div
                key={category.id}
                className="col-12 col-lg-6"
              >
                <CategoryCard
                  category={category}
                  sportId={sportId}
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}