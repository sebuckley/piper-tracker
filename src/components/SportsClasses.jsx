import { Link } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";
import { DEFAULT_UI_LABELS } from "../utils/DEFAULT_LABELS";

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
   SUMMARY ITEM
========================================================= */

function SummaryItem({ label, value }) {
  return (
    <div
      style={{
        flex: "1 1 100px",
        minWidth: 0,
        background: "#fafafa",
        borderRadius: 12,
        padding: "11px 8px",
        textAlign: "center",
      }}
    >
      <div
        className="small"
        style={{
          color: C.muted,
          fontSize: 12,
          lineHeight: 1.4,
          marginBottom: 5,
          overflowWrap: "anywhere",
        }}
      >
        {label}
      </div>

      <div
        style={{
          color: C.purple,
          fontSize: 24,
          fontWeight: 700,
          lineHeight: 1.2,
        }}
      >
        {value}
      </div>
    </div>
  );
}

/* =========================================================
   SPORT CARD
========================================================= */

function SportCard({ sport, isViewer }) {
  const categories = sport.categories || [];
  const sessions = sport.classSessions || [];

  const totalRoutines = categories.reduce(
    (total, category) =>
      total + (category.routines || []).length,
    0
  );

  // Preserve the existing calculation:
  // category skills plus routine steps.
  const totalSkills = categories.reduce(
    (total, category) => {
      const routineSteps = (
        category.routines || []
      ).reduce(
        (routineTotal, routine) =>
          routineTotal +
          (routine.steps?.length || 0),
        0
      );

      return (
        total +
        (category.skills || []).length +
        routineSteps
      );
    },
    0
  );

  const categoryLabel =
    sport.uiLabels?.categoryName?.trim() ||
    DEFAULT_UI_LABELS.categoryName;

  const routineLabel =
    sport.uiLabels?.routinePlural?.trim() ||
    DEFAULT_UI_LABELS.routinePlural;

  const sportId = sport.templateId;

  console.log(sport);

  return (
    <div
      style={{
        ...card,
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* SPORT HEADER */}
      <div className="d-flex align-items-center gap-3 mb-3">
        <div
          aria-hidden="true"
          style={{
            width: 50,
            height: 50,
            minWidth: 50,
            borderRadius: 14,
            background: C.purpleLight,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 25,
          }}
        >
          {sport.emoji || sport.icon || "🏅"}
        </div>

        <div style={{ minWidth: 0 }}>
          <h3
            className="h5 mb-1"
            style={{
              color: C.navy,
              fontWeight: 700,
              overflowWrap: "anywhere",
            }}
          >
            {sport.name}
          </h3>

          <span
            className="small"
            style={{ color: C.muted }}
          >
            Sport / Activity
          </span>
        </div>
      </div>

      {/* SUMMARY */}
      <div className="d-flex flex-wrap gap-2 mb-4">
        <SummaryItem
          label="Sessions"
          value={sessions.length}
        />

        <SummaryItem
          label={categoryLabel}
          value={categories.length}
        />

        <SummaryItem
          label={routineLabel}
          value={totalRoutines}
        />

        <SummaryItem
          label="Skills"
          value={totalSkills}
        />
      </div>

      {/* ACTIONS */}
      <div className="d-flex flex-wrap justify-content-end gap-2 mt-auto">
        <Link
          to={`/sports/${sportId}`}
          className="btn btn-sm"
          style={primaryButton}
        >
          View Details
        </Link>

        {!isViewer && (
          <Link
            to={`/sports/${sportId}/feedback`}
            className="btn btn-sm"
            style={secondaryButton}
          >
            Add Feedback
          </Link>
        )}

        <Link
          to={`/sports/${sportId}/history`}
          className="btn btn-sm"
          style={secondaryButton}
        >
          History
        </Link>

        {!isViewer && (
          <Link
            to={`/sports/${sportId}/manage`}
            className="btn btn-sm"
            style={secondaryButton}
          >
            Manage
          </Link>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function SportsClasses() {
  const sports = useAppStore(
    (state) => state.sportsClasses ?? []
  );

  const isViewer = useAppStore(
    (state) => state.isViewer()
  );

  return (
    <div
      className="container py-4"
      style={{
        maxWidth: 1200,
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
          <span style={{ color: C.navy }}>
            Sports & Activities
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
        Sports & Activities
      </h2>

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
            All Sports / Activities
          </h3>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            View sports, track progress and manage activities.
          </p>
        </div>

        {!isViewer && (
          <Link
            to="/sports/add"
            className="btn"
            style={primaryButton}
          >
            + Add New Sport / Activity
          </Link>
        )}
      </div>

      {/* EMPTY STATE */}
      {sports.length === 0 && (
        <div
          style={{
            ...card,
            textAlign: "center",
            padding: "40px 20px",
          }}
        >
          <div
            aria-hidden="true"
            style={{ fontSize: 38 }}
          >
            🏅
          </div>

          <h3
            className="h5 mt-3"
            style={{
              color: C.navy,
              fontWeight: 700,
            }}
          >
            No sports added yet
          </h3>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            {isViewer
              ? "No sports or activities are available yet."
              : "Add your first sport or activity to start tracking progress."}
          </p>
        </div>
      )}

      {/* SPORTS GRID */}
      {sports.length > 0 && (
        <div className="row g-3">
          {sports.map((sport) => (
            <div
              key={sport.id}
              className="col-12 col-lg-6"
            >
              <SportCard
                sport={sport}
                isViewer={isViewer}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}