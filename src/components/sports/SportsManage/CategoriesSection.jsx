import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../../../store/useAppStore";
import { DEFAULT_UI_LABELS } from "../../../utils/DEFAULT_LABELS";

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
  padding: 16,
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
   CATEGORY CARD
========================================================= */

function CategoryCard({
  category,
  onManage,
  onRemove,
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
      {/* HEADER */}
      <div className="d-flex align-items-start gap-3 mb-3">
        <div
          aria-hidden="true"
          style={{
            width: 44,
            height: 44,
            minWidth: 44,
            borderRadius: 12,
            background: C.purpleLight,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
          }}
        >
          📚
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <h4
            className="h6 mb-1"
            style={{
              color: C.navy,
              fontWeight: 700,
              overflowWrap: "anywhere",
            }}
          >
            {category.name}
          </h4>

          {category.description && (
            <p
              className="small mb-0"
              style={{
                color: C.muted,
                lineHeight: 1.5,
              }}
            >
              {category.description}
            </p>
          )}
        </div>
      </div>

      {/* COUNTS */}
      <div className="d-flex flex-wrap gap-2 mb-3">
        <div
          className="d-flex align-items-center gap-2"
          style={{
            background: "#fafafa",
            borderRadius: 10,
            padding: "7px 11px",
          }}
        >
          <span
            style={{
              color: C.purple,
              fontWeight: 700,
            }}
          >
            {routines.length}
          </span>

          <span
            className="small"
            style={{ color: C.muted }}
          >
            Routines
          </span>
        </div>

        <div
          className="d-flex align-items-center gap-2"
          style={{
            background: "#fafafa",
            borderRadius: 10,
            padding: "7px 11px",
          }}
        >
          <span
            style={{
              color: C.purple,
              fontWeight: 700,
            }}
          >
            {skills.length}
          </span>

          <span
            className="small"
            style={{ color: C.muted }}
          >
            Skills
          </span>
        </div>
      </div>

      {/* ACTIONS */}
      <div className="d-flex flex-wrap justify-content-end gap-2 mt-auto">
        <button
          type="button"
          className="btn btn-sm"
          style={secondaryButton}
          onClick={() => onManage(category)}
        >
          Manage
        </button>

        <button
          type="button"
          className="btn btn-sm"
          style={dangerButton}
          onClick={() => onRemove(category)}
        >
          Remove
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function CategoriesSection({ sport }) {
  const addCategory = useAppStore(
    (state) => state.addCategory
  );

  const deleteCategory = useAppStore(
    (state) => state.deleteCategory
  );

  const navigate = useNavigate();

  const [showForm, setShowForm] = useState(false);
  const [newCategoryName, setNewCategoryName] =
    useState("");
  const [error, setError] = useState("");

  const categoryName =
    sport.uiLabels?.categoryName?.trim() ||
    DEFAULT_UI_LABELS.categoryName;

  const categoryPlural =
    sport.uiLabels?.categoryPlural?.trim() ||
    DEFAULT_UI_LABELS.categoryPlural;

  const categories = sport.categories || [];

  /* ---------------------------------------------------------
     ACTIONS
  --------------------------------------------------------- */

  const saveCategory = (event) => {
    event?.preventDefault();

    const name = newCategoryName.trim();

    if (!name) {
      setError(
        `Please enter a ${categoryName.toLowerCase()} name.`
      );
      return;
    }

    addCategory(sport.id, name);

    setNewCategoryName("");
    setShowForm(false);
    setError("");
  };

  const cancelForm = () => {
    setNewCategoryName("");
    setShowForm(false);
    setError("");
  };

  const handleManage = (category) => {
    navigate(
      `/sports/${sport.templateId}/categories/${category.templateId}`
    );
  };

  const handleRemove = (category) => {
    deleteCategory(sport.id, category.id);
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <section
      className="mt-4"
      style={{ marginBottom: 20 }}
    >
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
            {categoryPlural}
          </h3>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            Organise this sport into categories,
            routines and skills.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          style={primaryButton}
          onClick={() => {
            setShowForm(true);
            setError("");
          }}
        >
          + Add {categoryName}
        </button>
      </div>

      {/* ADD FORM */}
      {showForm && (
        <form
          className="mb-4"
          style={card}
          onSubmit={saveCategory}
        >
          <h4
            className="h6 mb-3"
            style={{
              color: C.navy,
              fontWeight: 700,
            }}
          >
            New {categoryName}
          </h4>

          <label
            htmlFor="new-category-name"
            className="form-label fw-semibold"
            style={{ color: C.navy }}
          >
            {categoryName} Name
          </label>

          <input
            id="new-category-name"
            className="form-control mb-3"
            placeholder={`Add a new ${categoryName.toLowerCase()}`}
            value={newCategoryName}
            onChange={(event) => {
              setNewCategoryName(event.target.value);
              setError("");
            }}
            maxLength={100}
            autoFocus
            style={{
              borderRadius: 12,
              borderColor: C.border,
            }}
          />

          {/* VALIDATION */}
          {error && (
            <div
              role="alert"
              className="small mb-3"
              style={{
                background: "#fef2f2",
                color: C.red,
                border: "1px solid #fecaca",
                borderRadius: 10,
                padding: 12,
              }}
            >
              {error}
            </div>
          )}

          {/* FORM ACTIONS */}
          <div className="d-flex flex-wrap justify-content-end gap-2">
            <button
              type="button"
              className="btn"
              style={secondaryButton}
              onClick={cancelForm}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn"
              style={primaryButton}
              disabled={!newCategoryName.trim()}
            >
              Save {categoryName}
            </button>
          </div>
        </form>
      )}

      {/* EMPTY STATE */}
      {categories.length === 0 && (
        <div
          style={{
            ...card,
            textAlign: "center",
            padding: "30px 20px",
          }}
        >
          <div
            aria-hidden="true"
            style={{ fontSize: 32 }}
          >
            📚
          </div>

          <h4
            className="h6 mt-3"
            style={{
              color: C.navy,
              fontWeight: 700,
            }}
          >
            No {categoryPlural.toLowerCase()} added yet
          </h4>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            Add your first {categoryName.toLowerCase()}
            to start organising skills and routines.
          </p>
        </div>
      )}

      {/* CATEGORY LIST */}
      {categories.length > 0 && (
        <div className="row g-3">
          {categories.map((category) => (
            <div
              key={category.id}
              className="col-12 col-lg-6"
            >
              <CategoryCard
                category={category}
                onManage={handleManage}
                onRemove={handleRemove}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}