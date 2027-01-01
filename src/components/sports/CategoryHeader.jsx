import { useState, useEffect } from "react";
import { DEFAULT_UI_LABELS } from "../../utils/DEFAULT_LABELS";

/* =========================================================
   DESIGN
========================================================= */

const C = {
  navy: "#1f2a44",
  purple: "#b300ff",
  purpleLight: "#f9efff",
  border: "#e5e7eb",
  muted: "#64748b",
  white: "#ffffff",
};

const primaryButton = {
  background: C.purple,
  color: C.white,
  border: "1px solid transparent",
  borderRadius: 10,
  padding: "8px 16px",
  fontWeight: 600,
};

const secondaryButton = {
  background: C.white,
  color: C.navy,
  border: `1px solid ${C.border}`,
  borderRadius: 10,
  padding: "8px 16px",
  fontWeight: 600,
};

/* =========================================================
   CATEGORY HEADER
========================================================= */

export default function CategoryHeader({
  sport,
  category,
  updateCategory,
  readOnly = false,
}) {
  const [editing, setEditing] = useState(false);

  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(
    category.description || ""
  );

  const [error, setError] = useState("");

  const categoryLabel =
    sport.uiLabels?.categoryName?.trim() ||
    DEFAULT_UI_LABELS.categoryName;

  /* ---------------------------------------------------------
     SYNC WHEN CATEGORY CHANGES
  --------------------------------------------------------- */

  useEffect(() => {
    setName(category.name);
    setDescription(category.description || "");
    setEditing(false);
    setError("");
  }, [
    category.id,
    category.name,
    category.description,
  ]);

  /* ---------------------------------------------------------
     EDIT
  --------------------------------------------------------- */

  const startEditing = () => {
    if (readOnly) return;

    setName(category.name);
    setDescription(category.description || "");
    setError("");
    setEditing(true);
  };

  const cancelEditing = () => {
    setName(category.name);
    setDescription(category.description || "");
    setError("");
    setEditing(false);
  };

  /* ---------------------------------------------------------
     SAVE
  --------------------------------------------------------- */

  const save = () => {
    if (readOnly) return;

    const cleanName = name.trim();

    if (!cleanName) {
      setError(`${categoryLabel} name is required.`);
      return;
    }

    updateCategory(sport.id, category.id, {
      name: cleanName,
      description: description.trim(),
    });

    setError("");
    setEditing(false);
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div style={{ width: "100%" }}>
      {!editing ? (
        <>
          {/* VIEW MODE */}

          <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
            <div
              style={{
                flex: 1,
                minWidth: 0,
              }}
            >
              <div
                className="small fw-semibold mb-2"
                style={{
                  color: C.muted,
                }}
              >
                {categoryLabel}
              </div>

              <h4
                className="h5 mb-2"
                style={{
                  color: C.purple,
                  fontWeight: 700,
                  overflowWrap: "anywhere",
                }}
              >
                {category.name}
              </h4>

              {category.description ? (
                <p
                  className="mb-0"
                  style={{
                    color: C.muted,
                    lineHeight: 1.6,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {category.description}
                </p>
              ) : (
                <p
                  className="small mb-0"
                  style={{ color: C.muted }}
                >
                  No description added.
                </p>
              )}
            </div>

            {!readOnly && (
              <button
                type="button"
                className="btn btn-sm"
                style={secondaryButton}
                onClick={startEditing}
              >
                ✏️ Edit {categoryLabel}
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {/* EDIT MODE */}

          <div className="mb-3">
            <h4
              className="h5 mb-1"
              style={{
                color: C.navy,
                fontWeight: 700,
              }}
            >
              Edit {categoryLabel}
            </h4>

            <p
              className="small mb-0"
              style={{ color: C.muted }}
            >
              Update the name and description for this category.
            </p>
          </div>

          {/* NAME */}

          <div className="mb-3">
            <label
              htmlFor="category-name"
              className="form-label fw-semibold"
              style={{ color: C.navy }}
            >
              {categoryLabel} Name
            </label>

            <input
              id="category-name"
              className="form-control"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              placeholder={`${categoryLabel} name`}
              maxLength={100}
              style={{
                borderRadius: 12,
                borderColor: C.border,
              }}
            />
          </div>

          {/* DESCRIPTION */}

          <div className="mb-3">
            <label
              htmlFor="category-description"
              className="form-label fw-semibold"
              style={{ color: C.navy }}
            >
              Description
            </label>

            <textarea
              id="category-description"
              className="form-control"
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder="Add a description..."
              rows={3}
              style={{
                borderRadius: 12,
                borderColor: C.border,
                resize: "vertical",
              }}
            />
          </div>

          {/* ERROR */}

          {error && (
            <div
              role="alert"
              className="small mb-3"
              style={{
                color: "#b91c1c",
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
              onClick={cancelEditing}
            >
              Cancel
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
        </>
      )}
    </div>
  );
}