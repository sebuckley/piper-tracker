import { useState, useMemo, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAppStore } from "../../store/useAppStore";
import { nanoid } from "nanoid";
import SearchList from "../../components/reusable/SearchList";
import SkillsBrowser from "./skills/SkillsBrowser";
import { DEFAULT_UI_LABELS } from "../../store/slices/sportsSlice";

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
  background: "#fafafa",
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
  padding: "9px 16px",
  fontWeight: 600,
};

const secondaryButton = {
  background: C.white,
  color: C.navy,
  border: `1px solid ${C.border}`,
  borderRadius: 10,
  padding: "9px 16px",
  fontWeight: 600,
};

const dangerButton = {
  background: C.white,
  color: C.red,
  border: "1px solid #f2c5d0",
  borderRadius: 10,
  padding: "7px 13px",
  fontWeight: 600,
};

const inputStyle = {
  borderRadius: 12,
  borderColor: C.border,
};

/* =========================================================
   REUSABLE SECTION
========================================================= */

function BuilderSection({
  title,
  description,
  icon,
  children,
  action,
}) {
  return (
    <section className="mb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div>
          <h3
            className="h4 mb-1"
            style={{
              color: C.navy,
              fontWeight: 600,
            }}
          >
            {icon && (
              <span className="me-2" aria-hidden="true">
                {icon}
              </span>
            )}
            {title}
          </h3>

          {description && (
            <p
              className="small mb-0"
              style={{
                color: C.muted,
                lineHeight: 1.6,
              }}
            >
              {description}
            </p>
          )}
        </div>

        {action}
      </div>

      <div style={card}>{children}</div>
    </section>
  );
}

/* =========================================================
   SPORT TEMPLATE CARD
========================================================= */

function SportTemplateCard({
  sport,
  onAdd,
  disabled,
}) {
  return (
    <div
      style={{
        ...card,
        height: "100%",
        display: "flex",
        alignItems: "center",
        gap: 15,
      }}
    >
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

      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            color: C.navy,
            fontWeight: 700,
            fontSize: 16,
            overflowWrap: "anywhere",
          }}
        >
          {sport.name}
        </div>

        <div
          className="small"
          style={{ color: C.muted }}
        >
          {(sport.levels || []).length} levels ·{" "}
          {(sport.categories || []).length} categories
        </div>
      </div>

      <button
        type="button"
        className="btn btn-sm"
        style={primaryButton}
        disabled={disabled}
        onClick={() => onAdd(sport.id)}
      >
        Add
      </button>
    </div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function AddSports() {
  const addSportFromTemplate = useAppStore(
    (state) => state.addSportFromTemplate
  );

  const addCustomSport = useAppStore(
    (state) => state.addCustomSport
  );

  const defaultSports = useAppStore(
    (state) => state.defaultSports ?? []
  );

const location = useLocation();
const navigate = useNavigate();

const returnToMarketplace = location.state?.marketplaceReturn;
const marketplaceDraftId = location.state?.marketplaceDraftId;

  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [customName, setCustomName] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [levels, setLevels] = useState([
    { id: nanoid(), value: 1, label: "Beginner" },
    { id: nanoid(), value: 2, label: "Intermediate" },
    { id: nanoid(), value: 3, label: "Advanced" },
  ]);

  const [categories, setCategories] = useState([
    {
      id: nanoid(),
      name: "General",
      skills: [],
      routines: [],
    },
  ]);

  const [uiLabels, setUiLabels] = useState({
    ...DEFAULT_UI_LABELS,
  });

  const [newLabelFields, setNewLabelFields] = useState({});
  const [rules, setRules] = useState({});

  const [levelSearch, setLevelSearch] = useState("");
  const [categorySearch, setCategorySearch] = useState("");

  const formRef = useRef(null);
  const navigationTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (navigationTimer.current) {
        clearTimeout(navigationTimer.current);
      }
    };
  }, []);

  /* ---------------------------------------------------------
     LABEL OPTIONS
  --------------------------------------------------------- */

  const labelSets = useMemo(() => {
    const sets = [];

    defaultSports.forEach((sport) => {
      const labels = sport.uiLabels;

      if (!labels) return;

      if (labels.routineName || labels.categoryName) {
        sets.push(labels);
      } else {
        Object.values(labels).forEach((value) => {
          if (value && typeof value === "object") {
            sets.push(value);
          }
        });
      }
    });

    sets.push(DEFAULT_UI_LABELS);

    return sets;
  }, [defaultSports]);

  const labelOptions = useMemo(() => {
    const options = {};

    Object.keys(DEFAULT_UI_LABELS).forEach((key) => {
      options[key] = [
        ...new Set(
          labelSets
            .map((labels) => labels[key])
            .filter(Boolean)
        ),
      ].sort();
    });

    return options;
  }, [labelSets]);

  const handleLabelSelect = (key, value) => {
    if (value === "__new__") {
      setNewLabelFields((previous) => ({
        ...previous,
        [key]: true,
      }));

      setUiLabels((previous) => ({
        ...previous,
        [key]: "",
      }));

      return;
    }

    setNewLabelFields((previous) => ({
      ...previous,
      [key]: false,
    }));

    setUiLabels((previous) => {
      const next = {
        ...previous,
        [key]: value,
      };

      const pairKey = {
        routineName: "routinePlural",
        categoryName: "categoryPlural",
      }[key];

      const matchingSet =
        pairKey &&
        labelSets.find(
          (labels) => labels[key] === value
        );

      if (
        matchingSet &&
        !newLabelFields[pairKey]
      ) {
        next[pairKey] = matchingSet[pairKey];
      }

      return next;
    });
  };

  /* ---------------------------------------------------------
     ROUTINE RULES
  --------------------------------------------------------- */

  const getRule = (level) =>
    rules[level.id] ?? { min: 3, max: 5 };

  const setRule = (level, field, raw) => {
    const value =
      raw === ""
        ? ""
        : Math.max(0, parseInt(raw, 10) || 0);

    setRules((previous) => ({
      ...previous,
      [level.id]: {
        ...(previous[level.id] ?? { min: 3, max: 5 }),
        [field]: value,
      },
    }));
  };

  /* ---------------------------------------------------------
     REUSABLE TEMPLATE POOLS
  --------------------------------------------------------- */

  const allLevels = useMemo(
    () =>
      defaultSports.flatMap((sport) =>
        (sport.levels || []).map((level) => ({
          id: level.id || nanoid(),
          value: level.value ?? 1,
          label: level.label || "",
          sourceSport: sport.name || "Unknown",
        }))
      ),
    [defaultSports]
  );

  const allCategories = useMemo(
    () =>
      defaultSports.flatMap((sport) =>
        (sport.categories || []).map((category) => ({
          id: category.id || nanoid(),
          name: category.name || "",
          description: category.description || "",
          skills: Array.isArray(category.skills)
            ? category.skills
            : [],
          routines: Array.isArray(category.routines)
            ? category.routines
            : [],
          sourceSport: sport.name || "Unknown",
        }))
      ),
    [defaultSports]
  );

  const allSkills = useMemo(
    () =>
      defaultSports.flatMap((sport) =>
        (sport.categories || []).flatMap((category) =>
          (category.skills || []).map((skill) => ({
            id: skill.id || nanoid(),
            name: skill.name || "",
            level: skill.level ?? 1,
            description: skill.description || "",
            link: skill.link || "",
            sourceSport: sport.name || "Unknown",
            categoryName: category.name || "Unknown",
          }))
        )
      ),
    [defaultSports]
  );

  /* ---------------------------------------------------------
     TEMPLATE SEARCH
  --------------------------------------------------------- */

  const filteredTemplates = useMemo(
    () =>
      defaultSports.filter((sport) =>
        String(sport.name || "")
          .toLowerCase()
          .includes(search.trim().toLowerCase())
      ),
    [defaultSports, search]
  );

  const shouldShowCustomSuggestion =
    search.trim().length > 0 &&
    filteredTemplates.length === 0;

  /* ---------------------------------------------------------
     NAVIGATION
  --------------------------------------------------------- */

  const returnToSports = () => {
    navigationTimer.current = setTimeout(() => {
      navigate("/sports");
    }, 1200);
  };

  const openCustomForm = (name = "") => {
    setCustomName(name);
    setShowAddForm(true);
    setFeedback("");
    setError("");

    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const closeCustomForm = () => {
    setShowAddForm(false);
    setError("");
  };

  /* ---------------------------------------------------------
     ADD TEMPLATE
  --------------------------------------------------------- */

  const handleAddTemplate = async (templateId) => {
    if (saving) return;

    const template = defaultSports.find(
      (sport) => sport.id === templateId
    );

    if (!template) {
      setError("Sport template not found.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const result = await addSportFromTemplate(templateId);

      if (result?.ok === false || result === false) {
        throw new Error(
          result?.error || "Unable to add this sport."
        );
      }

      setFeedback(
        `"${template.name}" added. Returning to Sports & Activities...`
      );

      returnToSports();
    } catch (err) {
      setError(err?.message || "Unable to add this sport.");
      setSaving(false);
    }
  };

  /* ---------------------------------------------------------
     IMPORT LEVELS
  --------------------------------------------------------- */

  const importLevelsFromSport = (sportId) => {
    const sport = defaultSports.find(
      (item) => item.id === sportId
    );

    if (!sport?.levels) return;

    setLevels(
      sport.levels.map((level, index) => ({
        id: nanoid(),
        value: index + 1,
        label: level.label,
      }))
    );

    setRules({});
  };

  /* ---------------------------------------------------------
     IMPORT CATEGORIES
  --------------------------------------------------------- */

  const importCategoriesFromSport = (sportId) => {
    const sport = defaultSports.find(
      (item) => item.id === sportId
    );

    if (!sport?.categories) return;

    setCategories(
      sport.categories.map((category) => ({
        id: nanoid(),
        name: category.name,
        skills: [],
        routines: [],
      }))
    );
  };

  /* ---------------------------------------------------------
     LEVEL MANAGEMENT
  --------------------------------------------------------- */

  const addLevel = () => {
    setLevels((previous) => [
      ...previous,
      {
        id: nanoid(),
        value: previous.length + 1,
        label: "",
      },
    ]);
  };

  const updateLevel = (id, label) => {
    setLevels((previous) =>
      previous.map((level) =>
        level.id === id
          ? { ...level, label }
          : level
      )
    );
  };

  const removeLevel = (id) => {
    setLevels((previous) =>
      previous
        .filter((level) => level.id !== id)
        .map((level, index) => ({
          ...level,
          value: index + 1,
        }))
    );

    setRules((previous) => {
      const next = { ...previous };
      delete next[id];
      return next;
    });
  };

  /* ---------------------------------------------------------
     CATEGORY MANAGEMENT
  --------------------------------------------------------- */

  const addCategory = (name = "") => {
    setCategories((previous) => [
      ...previous,
      {
        id: nanoid(),
        name,
        skills: [],
        routines: [],
      },
    ]);
  };

  const updateCategory = (id, updates) => {
    setCategories((previous) =>
      previous.map((category) =>
        category.id === id
          ? { ...category, ...updates }
          : category
      )
    );
  };

  const removeCategory = (id) => {
    setCategories((previous) =>
      previous.filter((category) => category.id !== id)
    );
  };

  /* ---------------------------------------------------------
     SAVE CUSTOM SPORT
  --------------------------------------------------------- */

  const handleSaveCustomSport = async () => {
    if (saving) return;

    const name = customName.trim();

    if (!name) {
      setError("Please enter a sport name.");
      return;
    }

    if (levels.some((level) => !level.label.trim())) {
      setError("Please give every level a name.");
      return;
    }

    if (categories.some((category) => !category.name.trim())) {
      setError("Please give every category a name.");
      return;
    }

    setSaving(true);
    setError("");

    const routineRules = {};

    levels.forEach((level) => {
      const rule = getRule(level);

      const min = Math.max(
        0,
        Number.parseInt(rule.min, 10) || 0
      );

      const max = Math.max(
        min,
        Number.parseInt(rule.max, 10) || min
      );

      routineRules[level.value] = {
        min,
        max,
      };
    });

    const cleanLabels = Object.fromEntries(
      Object.entries(DEFAULT_UI_LABELS).map(
        ([key, fallback]) => [
          key,
          uiLabels[key]?.trim() || fallback,
        ]
      )
    );

    const newSport = {
      id: name.toLowerCase().replace(/\s+/g, "_"),
      name,
      levels: levels.map((level, index) => ({
        ...level,
        value: index + 1,
      })),
      uiLabels: cleanLabels,
      routineRules,
      categories: categories.map((category) => ({
        ...category,
        routines: [],
      })),
    };

    try {
      const result = await addCustomSport(newSport);

      if (result?.ok === false || result === false) {
        throw new Error(
          result?.error || "Unable to save this sport."
        );
      }

      setFeedback(
        `Sport "${name}" added. Returning to Sports & Activities...`
      );

      if (returnToMarketplace && marketplaceDraftId) {
        navigate(
          `/marketplace/edit/${marketplaceDraftId}`,
          { replace: true }
        );

        return;
      }

      returnToSports();
      
    } catch (err) {
      setError(err?.message || "Unable to save this sport.");
      setSaving(false);
    }
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div
      className="container py-4"
      style={{
        maxWidth: 1200,
        color: C.navy,
      }}
    >
      {/* PAGE-SPECIFIC STYLES */}
      <style>
        {`
          .add-sports-template-card {
            transition: border-color 0.15s ease;
          }

          .add-sports-template-card:hover {
            border-color: ${C.purpleBorder};
          }

          .add-sports-input:focus {
            border-color: ${C.purple};
            box-shadow: 0 0 0 0.2rem rgba(179, 0, 255, 0.1);
          }

          @media (prefers-reduced-motion: reduce) {
            .add-sports-template-card {
              transition: none;
            }
          }
        `}
      </style>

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
            Add Sport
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
        Add a Sport
      </h2>

      {/* INTRODUCTION */}
      <div className="mb-4">
        <h3
          className="h4 mb-2"
          style={{
            color: C.navy,
            fontWeight: 600,
          }}
        >
          Choose How to Get Started
        </h3>

        <p
          className="mb-0"
          style={{ color: C.muted }}
        >
          Add a sport from the existing catalogue,
          or build your own with custom levels,
          categories and skills.
        </p>
      </div>

      {/* TEMPLATE SECTION */}
      <section className="mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
          <div>
            <h3
              className="h4 mb-1"
              style={{
                color: C.navy,
                fontWeight: 600,
              }}
            >
              🏅 Sport Templates
            </h3>

            <p
              className="small mb-0"
              style={{ color: C.muted }}
            >
              Choose an existing sport to add it quickly.
            </p>
          </div>

          <button
            type="button"
            className="btn"
            style={primaryButton}
            onClick={() => openCustomForm()}
            disabled={saving}
          >
            + Create Custom Sport
          </button>
        </div>

        {/* SEARCH */}
        <div style={card} className="mb-3">
          <label
            htmlFor="sport-template-search"
            className="form-label fw-semibold"
          >
            Search Sports
          </label>

          <input
            id="sport-template-search"
            className="form-control add-sports-input"
            placeholder="Search sports..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            style={inputStyle}
          />
        </div>

        {/* TEMPLATE GRID */}
        {filteredTemplates.length > 0 ? (
          <div className="row g-3">
            {filteredTemplates.map((sport) => (
              <div
                key={sport.id}
                className="col-12 col-md-6"
              >
                <SportTemplateCard
                  sport={sport}
                  onAdd={handleAddTemplate}
                  disabled={saving}
                />
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              ...card,
              textAlign: "center",
              padding: "30px 20px",
            }}
          >
            <div
              aria-hidden="true"
              style={{ fontSize: 34 }}
            >
              🔎
            </div>

            <h4
              className="h6 mt-2"
              style={{ color: C.navy }}
            >
              No matching sports found
            </h4>

            <p
              className="small"
              style={{ color: C.muted }}
            >
              You can create a custom sport instead.
            </p>

            {shouldShowCustomSuggestion && (
              <button
                type="button"
                className="btn"
                style={primaryButton}
                onClick={() =>
                  openCustomForm(search.trim())
                }
              >
                + Create "{search.trim()}"
              </button>
            )}
          </div>
        )}
      </section>

      {/* CUSTOM BUILDER */}
      {showAddForm && (
        <div ref={formRef}>
          <div
            className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3"
          >
            <h3
              className="h4 mb-0"
              style={{
                color: C.navy,
                fontWeight: 600,
              }}
            >
              ✨ Custom Sport Builder
            </h3>

            <button
              type="button"
              className="btn app-btn-secondary"
              style={secondaryButton}
              onClick={closeCustomForm}
              disabled={saving}
            >
              Cancel
            </button>
          </div>

          {/* BASIC DETAILS */}
          <BuilderSection
            title="Sport Details"
            icon="📝"
            description="Start with the name of your sport."
          >
            <label
              htmlFor="custom-sport-name"
              className="form-label fw-semibold"
            >
              Sport Name
            </label>

            <input
              id="custom-sport-name"
              className="form-control add-sports-input"
              placeholder="Enter sport name"
              value={customName}
              onChange={(event) =>
                setCustomName(event.target.value)
              }
              style={inputStyle}
            />

            {/* PREVIEW */}
            <div
              className="mt-3"
              style={{
                background: C.purpleLight,
                border: `1px solid ${C.purpleBorder}`,
                borderRadius: 12,
                padding: 15,
              }}
            >
              <div
                className="small fw-semibold mb-2"
                style={{ color: C.purple }}
              >
                PREVIEW
              </div>

              <div className="small mb-1">
                <strong>Name:</strong>{" "}
                {customName || "Untitled Sport"}
              </div>

              <div className="small mb-1">
                <strong>Levels:</strong>{" "}
                {levels.map((level) => level.label).join(", ")}
              </div>

              <div className="small">
                <strong>
                  {uiLabels.categoryPlural?.trim() ||
                    DEFAULT_UI_LABELS.categoryPlural}
                  :
                </strong>{" "}
                {categories
                  .map((category) => category.name)
                  .join(", ")}
              </div>
            </div>
          </BuilderSection>

          {/* LEVELS */}
          <BuilderSection
            title="Levels"
            icon="📈"
            description="Define the stages children progress through, such as grades, belts or ability levels."
            action={
              <button
                type="button"
                className="btn btn-sm"
                style={primaryButton}
                onClick={addLevel}
              >
                + Add Level
              </button>
            }
          >
            <label className="form-label fw-semibold">
              Import Levels
            </label>

            <select
              className="form-select mb-3"
              style={inputStyle}
              defaultValue=""
              onChange={(event) => {
                importLevelsFromSport(event.target.value);
                event.target.value = "";
              }}
            >
              <option value="">
                Import levels from...
              </option>

              {defaultSports.map((sport) => (
                <option
                  key={sport.id}
                  value={sport.id}
                >
                  {sport.name}
                </option>
              ))}
            </select>

            <SearchList
              items={allLevels}
              search={levelSearch}
              onSearch={setLevelSearch}
              labelKey="label"
              sourceKey="sourceSport"
              onAdd={(item) =>
                setLevels((previous) => [
                  ...previous,
                  {
                    id: nanoid(),
                    value: previous.length + 1,
                    label: item.label,
                  },
                ])
              }
            />

            <div className="d-flex flex-column gap-3 mt-3">
              {levels.map((level, index) => (
                <div
                  key={level.id}
                  style={{
                    ...card,
                    background: C.background,
                  }}
                >
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <span
                      className="small fw-semibold"
                      style={{ color: C.purple }}
                    >
                      LEVEL {index + 1}
                    </span>

                    <button
                      type="button"
                      className="btn btn-sm"
                      style={dangerButton}
                      onClick={() =>
                        removeLevel(level.id)
                      }
                    >
                      Delete
                    </button>
                  </div>

                  <label
                    htmlFor={`level-${level.id}`}
                    className="form-label fw-semibold"
                  >
                    Level Name
                  </label>

                  <input
                    id={`level-${level.id}`}
                    className="form-control mb-3"
                    style={inputStyle}
                    value={level.label}
                    onChange={(event) =>
                      updateLevel(
                        level.id,
                        event.target.value
                      )
                    }
                  />

                  <div className="row g-3">
                    <div className="col-12 col-sm-6">
                      <label
                        htmlFor={`min-${level.id}`}
                        className="form-label small fw-semibold"
                      >
                        Min{" "}
                        {uiLabels.routineName?.trim() ||
                          DEFAULT_UI_LABELS.routineName}{" "}
                        Skills
                      </label>

                      <input
                        id={`min-${level.id}`}
                        type="number"
                        min="0"
                        className="form-control"
                        style={inputStyle}
                        value={getRule(level).min}
                        onChange={(event) =>
                          setRule(
                            level,
                            "min",
                            event.target.value
                          )
                        }
                      />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label
                        htmlFor={`max-${level.id}`}
                        className="form-label small fw-semibold"
                      >
                        Max Skills
                      </label>

                      <input
                        id={`max-${level.id}`}
                        type="number"
                        min="0"
                        className="form-control"
                        style={inputStyle}
                        value={getRule(level).max}
                        onChange={(event) =>
                          setRule(
                            level,
                            "max",
                            event.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </BuilderSection>

          {/* LABELS */}
          <BuilderSection
            title="Labels"
            icon="🏷️"
            description="Choose the terminology used throughout this sport."
          >
            <div className="row g-3">
              {[
                ["routineName", "Routine (singular)"],
                ["routinePlural", "Routine (plural)"],
                ["categoryName", "Category (singular)"],
                ["categoryPlural", "Category (plural)"],
              ].map(([key, label]) => (
                <div
                  className="col-12 col-sm-6"
                  key={key}
                >
                  <label
                    htmlFor={`label-${key}`}
                    className="form-label small fw-semibold"
                  >
                    {label}
                  </label>

                  <select
                    id={`label-${key}`}
                    className="form-select"
                    style={inputStyle}
                    value={
                      newLabelFields[key]
                        ? "__new__"
                        : uiLabels[key]
                    }
                    onChange={(event) =>
                      handleLabelSelect(
                        key,
                        event.target.value
                      )
                    }
                  >
                    {[
                      ...new Set(
                        [
                          ...labelOptions[key],
                          uiLabels[key],
                        ].filter(Boolean)
                      ),
                    ].map((option) => (
                      <option
                        key={option}
                        value={option}
                      >
                        {option}
                      </option>
                    ))}

                    <option value="__new__">
                      + Add new...
                    </option>
                  </select>

                  {newLabelFields[key] && (
                    <input
                      className="form-control mt-2"
                      style={inputStyle}
                      value={uiLabels[key]}
                      placeholder={`New ${label.toLowerCase()}`}
                      onChange={(event) =>
                        setUiLabels((previous) => ({
                          ...previous,
                          [key]: event.target.value,
                        }))
                      }
                    />
                  )}
                </div>
              ))}
            </div>
          </BuilderSection>

          {/* CATEGORIES */}
          <BuilderSection
            title={
              uiLabels.categoryPlural?.trim() ||
              DEFAULT_UI_LABELS.categoryPlural
            }
            icon="📚"
            description="Organise skills and routines into groups. Import existing category names or create your own."
            action={
              <button
                type="button"
                className="btn btn-sm"
                style={primaryButton}
                onClick={() => addCategory()}
              >
                + Add Category
              </button>
            }
          >
            <label className="form-label fw-semibold">
              Import{" "}
              {uiLabels.categoryPlural?.trim() ||
                DEFAULT_UI_LABELS.categoryPlural}
            </label>

            <select
              className="form-select mb-3"
              style={inputStyle}
              defaultValue=""
              onChange={(event) => {
                importCategoriesFromSport(
                  event.target.value
                );
                event.target.value = "";
              }}
            >
              <option value="">
                Import from...
              </option>

              {defaultSports.map((sport) => (
                <option
                  key={sport.id}
                  value={sport.id}
                >
                  {sport.name}
                </option>
              ))}
            </select>

            <SearchList
              items={allCategories}
              search={categorySearch}
              onSearch={setCategorySearch}
              labelKey="name"
              sourceKey="sourceSport"
              onAdd={(item) =>
                addCategory(item.name)
              }
            />

            {categorySearch.trim() !== "" &&
              !allCategories.some(
                (category) =>
                  category.name.toLowerCase() ===
                  categorySearch.trim().toLowerCase()
              ) && (
                <button
                  type="button"
                  className="btn btn-sm mt-3"
                  style={primaryButton}
                  onClick={() =>
                    addCategory(categorySearch.trim())
                  }
                >
                  + Add "{categorySearch.trim()}"
                </button>
              )}

            <div className="d-flex flex-column gap-3 mt-3">
              {categories.map((category, index) => (
                <div
                  key={category.id}
                  style={{
                    ...card,
                    background: C.background,
                  }}
                >
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <span
                      className="small fw-semibold"
                      style={{ color: C.purple }}
                    >
                      CATEGORY {index + 1}
                    </span>

                    <button
                      type="button"
                      className="btn btn-sm"
                      style={dangerButton}
                      onClick={() =>
                        removeCategory(category.id)
                      }
                    >
                      Delete
                    </button>
                  </div>

                  <label
                    htmlFor={`category-${category.id}`}
                    className="form-label fw-semibold"
                  >
                    Category Name
                  </label>

                  <input
                    id={`category-${category.id}`}
                    className="form-control mb-3"
                    style={inputStyle}
                    value={category.name}
                    onChange={(event) =>
                      updateCategory(
                        category.id,
                        {
                          name: event.target.value,
                        }
                      )
                    }
                  />

                  <SkillsBrowser
                    title="Skills (optional)"
                    skills={category.skills}
                    levels={levels}
                    suggestions={allSkills}
                    pageSize={5}
                    onAddSuggestion={(item) =>
                      updateCategory(category.id, {
                        skills: [
                          ...category.skills,
                          {
                            id: nanoid(),
                            name: item.name,
                            level: item.level || 1,
                            description:
                              item.description || "",
                            link: item.link || "",
                          },
                        ],
                      })
                    }
                    onAddSkill={(payload) =>
                      updateCategory(category.id, {
                        skills: [
                          ...category.skills,
                          {
                            id: nanoid(),
                            ...payload,
                            level:
                              parseInt(payload.level, 10) ||
                              1,
                          },
                        ],
                      })
                    }
                    onRemove={(skill) =>
                      updateCategory(category.id, {
                        skills: category.skills.filter(
                          (item) =>
                            item.id !== skill.id
                        ),
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </BuilderSection>

          {/* SAVE ACTIONS */}
          <div
            className="d-flex flex-wrap justify-content-end gap-2 mb-4"
          >
            <button
              type="button"
              className="btn app-btn-secondary"
              style={secondaryButton}
              onClick={closeCustomForm}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="button"
              className="btn"
              style={primaryButton}
              onClick={handleSaveCustomSport}
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : "Save Sport"}
            </button>
          </div>
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="mb-3"
          style={{
            ...card,
            borderColor: "#f2c5d0",
            color: C.red,
          }}
        >
          {error}
        </div>
      )}

      {/* SUCCESS */}
      {feedback && (
        <div
          role="status"
          className="mb-3"
          style={{
            ...card,
            borderColor: C.purpleBorder,
            color: C.navy,
            fontWeight: 600,
          }}
        >
          {feedback}
        </div>
      )}
    </div>
  );
}