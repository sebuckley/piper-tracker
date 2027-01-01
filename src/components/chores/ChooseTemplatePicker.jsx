import { useMemo, useState } from "react";

import {
  CHORE_CATEGORIES,
  CHORE_TEMPLATES,
  choreTemplateToForm,
} from "../../data/choresTemplates";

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
};

const secondaryButton = {
  background: C.white,
  color: C.navy,
  border: `1px solid ${C.border}`,
  borderRadius: 11,
  padding: "9px 14px",
  fontWeight: 600,
};

export default function ChoreTemplatePicker({
  onSelect,
  onCustom,
  onCancel,
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  /* =========================================================
     FILTER TEMPLATES
  ========================================================= */

  const filteredTemplates = useMemo(() => {
    const query = search.trim().toLowerCase();

    return CHORE_TEMPLATES.filter((template) => {
      const matchesCategory =
        category === "all" ||
        template.category === category;

      const matchesSearch =
        !query ||
        template.title.toLowerCase().includes(query) ||
        template.description.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [search, category]);

  const selectTemplate = (template) => {
    onSelect?.(choreTemplateToForm(template));
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div
      style={{
        background: C.white,
        border: `1px solid ${C.border}`,
        borderRadius: 18,
        padding: 20,
        boxShadow: "0 3px 14px rgba(31,42,68,0.04)",
      }}
    >
      {/* HEADER */}
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h2
            className="h5 mb-1"
            style={{
              color: C.navy,
              fontWeight: 700,
            }}
          >
            Choose a Chore
          </h2>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            Select a suggested chore or create your own.
            You can customise everything before saving.
          </p>
        </div>

        {onCancel && (
          <button
            type="button"
            className="btn btn-sm app-btn-secondary"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>

      {/* SEARCH */}
      <div className="mb-3">
        <label
          htmlFor="chore-template-search"
          className="form-label small fw-semibold"
          style={{ color: C.navy }}
        >
          Search Chores
        </label>

        <input
          id="chore-template-search"
          type="search"
          className="form-control"
          placeholder="Search chores..."
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          style={{
            borderRadius: 12,
            padding: "12px 14px",
            border: `1px solid ${C.border}`,
          }}
        />
      </div>

      {/* CATEGORIES */}
      <div className="mb-4">
        <div
          className="small fw-semibold mb-2"
          style={{ color: C.navy }}
        >
          Categories
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-sm"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
            style={{
              ...secondaryButton,
              ...(category === "all"
                ? {
                    background: C.purpleLight,
                    borderColor: C.purple,
                    color: C.purpleDark,
                  }
                : {}),
            }}
          >
            All
          </button>

          {CHORE_CATEGORIES.map((item) => {
            const selected = category === item.id;

            return (
              <button
                key={item.id}
                type="button"
                className="btn btn-sm"
                aria-pressed={selected}
                onClick={() => setCategory(item.id)}
                style={{
                  ...secondaryButton,
                  ...(selected
                    ? {
                        background: C.purpleLight,
                        borderColor: C.purple,
                        color: C.purpleDark,
                      }
                    : {}),
                }}
              >
                {item.icon} {item.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* RESULTS HEADER */}
      <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
        <h3
          className="h6 mb-0"
          style={{
            color: C.navy,
            fontWeight: 700,
          }}
        >
          Suggested Chores
        </h3>

        <span
          className="small"
          style={{ color: C.muted }}
          aria-live="polite"
        >
          {filteredTemplates.length}{" "}
          {filteredTemplates.length === 1
            ? "chore"
            : "chores"}
        </span>
      </div>

      {/* RESULTS */}
      {filteredTemplates.length === 0 ? (
        <div
          style={{
            background: "#f8fafc",
            border: `1px dashed ${C.border}`,
            borderRadius: 14,
            padding: "30px 15px",
            textAlign: "center",
          }}
        >
          <div
            style={{ fontSize: 30 }}
            aria-hidden="true"
          >
            🔍
          </div>

          <h4
            className="h6 mt-3"
            style={{ color: C.navy }}
          >
            No matching chores
          </h4>

          <p
            className="small mb-3"
            style={{ color: C.muted }}
          >
            Try another search or create your own chore.
          </p>

          <button
            type="button"
            className="btn btn-sm app-btn-secondary"
            onClick={() => {
              setSearch("");
              setCategory("all");
            }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="row g-2">
          {filteredTemplates.map((template) => {
            const categoryInfo = CHORE_CATEGORIES.find(
              (item) => item.id === template.category
            );

            return (
              <div
                key={template.id}
                className="col-12 col-md-6 col-xl-4"
              >
                <button
                  type="button"
                  className="w-100 text-start"
                  onClick={() => selectTemplate(template)}
                  style={{
                    background: C.white,
                    border: `1px solid ${C.border}`,
                    borderRadius: 14,
                    padding: 14,
                    minHeight: 112,
                    height: "100%",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    cursor: "pointer",
                    transition:
                      "border-color 0.15s ease, background 0.15s ease",
                  }}
                  onMouseEnter={(event) => {
                    event.currentTarget.style.borderColor =
                      C.purple;
                    event.currentTarget.style.background =
                      C.purpleLight;
                  }}
                  onMouseLeave={(event) => {
                    event.currentTarget.style.borderColor =
                      C.border;
                    event.currentTarget.style.background =
                      C.white;
                  }}
                >
                  {/* ICON */}
                  <span
                    style={{
                      width: 44,
                      height: 44,
                      flexShrink: 0,
                      borderRadius: 12,
                      background: C.purpleLight,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 24,
                    }}
                    aria-hidden="true"
                  >
                    {template.icon}
                  </span>

                  {/* DETAILS */}
                  <span
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                      minWidth: 0,
                    }}
                  >
                    <span
                      style={{
                        color: C.navy,
                        fontSize: 14,
                        fontWeight: 700,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {template.title}
                    </span>

                    <span
                      style={{
                        color: C.muted,
                        fontSize: 12,
                        lineHeight: 1.5,
                      }}
                    >
                      {template.description}
                    </span>

                    <span
                      style={{
                        color: C.purpleDark,
                        fontSize: 11,
                        fontWeight: 600,
                        marginTop: 3,
                      }}
                    >
                      {categoryInfo?.name || "Chore"}
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* CUSTOM CHORE */}
      <div
        className="mt-4"
        style={{
          background: C.purpleLight,
          border: `1px solid ${C.purpleBorder}`,
          borderRadius: 14,
          padding: 16,
        }}
      >
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <div
              className="fw-semibold mb-1"
              style={{ color: C.navy }}
            >
              ✏️ Can't find the right chore?
            </div>

            <div
              className="small"
              style={{ color: C.muted }}
            >
              Create a custom responsibility with your own
              name, schedule and reward.
            </div>
          </div>

          <button
            type="button"
            className="btn btn-sm"
            style={{
              background: C.purpleDark,
              color: C.white,
              borderRadius: 11,
              padding: "10px 16px",
              fontWeight: 600,
            }}
            onClick={onCustom}
          >
            + Custom Chore
          </button>
        </div>
      </div>
    </div>
  );
}