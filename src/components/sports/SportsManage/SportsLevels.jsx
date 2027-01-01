import { nanoid } from "nanoid";
import { useState, useEffect } from "react";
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
   MAIN COMPONENT
========================================================= */

export default function SportLevelsEditor({
  sport,
  updateSport,
  edit = true,
}) {
  const [editing, setEditing] = useState(false);

  const addLevelToStore = useAppStore(
    (state) => state.addLevel
  );

  const updateLevelInStore = useAppStore(
    (state) => state.updateLevel
  );

  const deleteLevelFromStore = useAppStore(
    (state) => state.deleteLevel
  );

  const [levels, setLevels] = useState(
    sport.levels || []
  );

  /* ---------------------------------------------------------
     SYNC LEVELS WHEN SPORT CHANGES
  --------------------------------------------------------- */

  useEffect(() => {
    setLevels(sport.levels || []);
    setEditing(false);
  }, [sport.id, sport.levels]);

  /* ---------------------------------------------------------
     ADD LEVEL
  --------------------------------------------------------- */

  const addLevel = () => {
    const nextValue =
      levels.length > 0
        ? Math.max(
            ...levels.map(
              (level) => Number(level.value) || 0
            )
          ) + 1
        : 1;

    const label = `Level ${nextValue}`;

    const newLevel = {
      id: nanoid(),
      value: nextValue,
      label,
    };

    setLevels((previous) => [
      ...previous,
      newLevel,
    ]);

    addLevelToStore(sport.id, label);
  };

  /* ---------------------------------------------------------
     UPDATE LEVEL
  --------------------------------------------------------- */

  const updateLevelName = (index, value) => {
    const updated = [...levels];

    updated[index] = {
      ...updated[index],
      label: value,
    };

    setLevels(updated);

    updateLevelInStore(
      sport.id,
      updated[index].id,
      value
    );
  };

  /* ---------------------------------------------------------
     REMOVE LEVEL
  --------------------------------------------------------- */

  const removeLevel = (index) => {
    const level = levels[index];

    if (!level) return;

    deleteLevelFromStore(
      sport.id,
      level.id
    );

    setLevels((previous) =>
      previous.filter(
        (_, currentIndex) =>
          currentIndex !== index
      )
    );
  };

  /* ---------------------------------------------------------
     SAVE / CLOSE
  --------------------------------------------------------- */

  const save = () => {
    updateSport(sport.id, {
      levels,
    });

    setEditing(false);
  };

  const closeEditor = () => {
    // Existing store actions already apply changes.
    // Closing does not undo them.
    setEditing(false);
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <section className="mb-4" style={{ margin: "20px 0" }}>
      {/* HEADER */}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
        <div>
          <h3
            className="h4 mb-1"
            style={{
              color: C.navy,
              fontWeight: 600,
            }}
          >
            {sport.name} Levels
          </h3>

          <p
            className="small mb-0"
            style={{
              color: C.muted,
            }}
          >
            {edit
              ? "Manage the progression levels for this sport."
              : "View the progression levels for this sport."}
          </p>
        </div>

        {edit && !editing && (
          <button
            type="button"
            className="btn btn-sm"
            style={primaryButton}
            onClick={() =>
              setEditing(true)
            }
          >
            + Manage Levels
          </button>
        )}
      </div>

      {/* VIEW MODE */}

      {!editing && (
        <div style={card}>
          {levels.length === 0 ? (
            <div
              className="text-center"
              style={{
                padding: "20px 10px",
              }}
            >
              <div
                aria-hidden="true"
                style={{ fontSize: 32 }}
              >
                📈
              </div>

              <h4
                className="h6 mt-3"
                style={{
                  color: C.navy,
                  fontWeight: 700,
                }}
              >
                No levels added yet
              </h4>

              <p
                className="small mb-0"
                style={{
                  color: C.muted,
                }}
              >
                Add progression levels to organise
                skills and routines.
              </p>
            </div>
          ) : (
            <div className="d-flex flex-wrap gap-2">
              {levels.map((level, index) => (
                <div
                  key={level.id}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 9,
                    padding: "9px 13px",
                    background: C.purpleLight,
                    border: `1px solid ${C.purpleBorder}`,
                    borderRadius: 12,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      color: C.purple,
                      fontWeight: 700,
                      fontSize: 13,
                    }}
                  >
                    {index + 1}.
                  </span>

                  <span
                    style={{
                      color: C.navy,
                      fontWeight: 600,
                      fontSize: 14,
                    }}
                  >
                    {level.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EDIT MODE */}

      {editing && edit && (
        <div style={card}>
          <div className="mb-3">
            <h4
              className="h6 mb-1"
              style={{
                color: C.navy,
                fontWeight: 700,
              }}
            >
              Edit Sport Levels
            </h4>

            <p
              className="small mb-0"
              style={{
                color: C.muted,
              }}
            >
              Add, rename or remove levels.
              Changes are applied as you make them.
            </p>
          </div>

          {/* LEVEL LIST */}

          <div className="d-flex flex-column gap-2 mb-3">
            {levels.map((level, index) => (
              <div
                key={level.id}
                className="d-flex flex-wrap align-items-center gap-2"
                style={{
                  background: "#fafafa",
                  borderRadius: 12,
                  padding: 12,
                }}
              >
                <span
                  className="small fw-semibold"
                  style={{
                    color: C.purple,
                    minWidth: 55,
                  }}
                >
                  {index + 1}.
                </span>

                <input
                  className="form-control"
                  aria-label={`Level ${index + 1} name`}
                  value={level.label}
                  onChange={(event) =>
                    updateLevelName(
                      index,
                      event.target.value
                    )
                  }
                  style={{
                    borderRadius: 12,
                    borderColor: C.border,
                    flex: "1 1 180px",
                    minWidth: 0,
                  }}
                />

                <button
                  type="button"
                  className="btn btn-sm"
                  style={dangerButton}
                  onClick={() =>
                    removeLevel(index)
                  }
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          {/* ADD LEVEL */}

          <button
            type="button"
            className="btn btn-sm mb-4"
            style={secondaryButton}
            onClick={addLevel}
          >
            + Add Another Level
          </button>

          {/* ACTIONS */}

          <div className="d-flex flex-wrap justify-content-end gap-2">
            <button
              type="button"
              className="btn"
              style={secondaryButton}
              onClick={closeEditor}
            >
              Close
            </button>

            <button
              type="button"
              className="btn"
              style={primaryButton}
              onClick={save}
            >
              Save Changes
            </button>
          </div>
        </div>
      )}
    </section>
  );
}