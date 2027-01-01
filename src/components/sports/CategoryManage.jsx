import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAppStore } from "../../store/useAppStore";

import RoutinesSection from "./skills/routines/RoutinesSection";
import SkillsSection from "./skills/SkillsSection";
import CategoryHeader from "./CategoryHeader";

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

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function CategoryManage() {
  const { sportId, categoryId } = useParams();

  const isViewer = useAppStore(
    (state) => state.isViewer()
  );

  const sportsClasses = useAppStore(
    (state) => state.sportsClasses ?? []
  );

  const addSkill = useAppStore(
    (state) => state.addSkill
  );

  const addRoutine = useAppStore(
    (state) => state.addRoutine
  );

  const deleteSkill = useAppStore(
    (state) => state.deleteSkill
  );

  const deleteRoutine = useAppStore(
    (state) => state.deleteRoutine
  );

  const updateCategory = useAppStore(
    (state) => state.updateCategory
  );

  /* ---------------------------------------------------------
     SPORT & CATEGORY
  --------------------------------------------------------- */

  const sport = sportsClasses.find(
    (item) => item.templateId === sportId
  );

  const category = sport?.categories?.find(
    (item) => item.templateId === categoryId
  );

  /* ---------------------------------------------------------
     SKILL FORM STATE
  --------------------------------------------------------- */

  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState("1");
  const [newSkillDescription, setNewSkillDescription] = useState("");
  const [newSkillLink, setNewSkillLink] = useState("");

  /* ---------------------------------------------------------
     ROUTINE FORM STATE
  --------------------------------------------------------- */

  const [newRoutineName, setNewRoutineName] = useState("");
  const [newRoutineLevel, setNewRoutineLevel] = useState("1");

  /* ---------------------------------------------------------
     ACTIONS
  --------------------------------------------------------- */

  const handleAddSkill = () => {
    if (!sport || !category || isViewer) return;

    if (!newSkillName.trim()) {
      alert("Skill name is required.");
      return;
    }

    addSkill(sport.id, category.id, {
      name: newSkillName.trim(),
      level: parseInt(newSkillLevel, 10),
      description: newSkillDescription.trim(),
      link: newSkillLink.trim(),
    });

    setNewSkillName("");
    setNewSkillLevel("1");
    setNewSkillDescription("");
    setNewSkillLink("");
  };

  const handleAddRoutine = () => {
    if (!sport || !category || isViewer) return;

    if (!newRoutineName.trim()) {
      alert("Routine name is required.");
      return;
    }

    addRoutine(
      sport.id,
      category.id,
      newRoutineName.trim(),
      parseInt(newRoutineLevel, 10)
    );

    setNewRoutineName("");
    setNewRoutineLevel("1");
  };

  /* ---------------------------------------------------------
     NOT FOUND
  --------------------------------------------------------- */

  if (!sport || !category) {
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
              Category not found
            </span>
          </nav>
        </div>

        <div
          className="alert alert-warning"
          role="alert"
        >
          This sport or category could not be found.
        </div>
      </div>
    );
  }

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

          <Link
            to={`/sports/${sport.templateId}`}
            style={{
              color: C.purple,
              textDecoration: "none",
            }}
          >
            {sport.name}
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
            {category.name}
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
        {isViewer
          ? category.name
          : `Manage ${category.name}`}
      </h2>

      {/* CATEGORY OVERVIEW */}
      <section className="mb-4">
        <div className="mb-3">
          <h3
            className="h4 mb-1"
            style={{
              color: C.navy,
              fontWeight: 600,
            }}
          >
            Category Details
          </h3>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            {isViewer
              ? "Explore this category and its progression structure."
              : "Manage the category information and progression structure."}
          </p>
        </div>

        <div style={card}>
          <CategoryHeader
            sport={sport}
            category={category}
            updateCategory={updateCategory}
            readOnly={isViewer}
          />
        </div>
      </section>

      {/* SKILLS */}
      <section className="mb-4">
        <div className="mb-3">
          <h3
            className="h4 mb-1"
            style={{
              color: C.navy,
              fontWeight: 600,
            }}
          >
            Skills
          </h3>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            {isViewer
              ? "View the skills associated with this category."
              : "Add, review and manage the skills associated with this category."}
          </p>
        </div>

        <div style={card}>
          <SkillsSection
            sport={sport}
            category={category}
            addSkill={handleAddSkill}
            deleteSkill={deleteSkill}
            readOnly={isViewer}
            newSkillName={newSkillName}
            setNewSkillName={setNewSkillName}
            newSkillLevel={newSkillLevel}
            setNewSkillLevel={setNewSkillLevel}
            newSkillDescription={newSkillDescription}
            setNewSkillDescription={setNewSkillDescription}
            newSkillLink={newSkillLink}
            setNewSkillLink={setNewSkillLink}
          />
        </div>
      </section>

      {/* ROUTINES */}
      <section className="mb-4">
        <div className="mb-3">
          <h3
            className="h4 mb-1"
            style={{
              color: C.navy,
              fontWeight: 600,
            }}
          >
            Routines
          </h3>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            {isViewer
              ? "View the routines associated with this category."
              : "Create and manage routines using the skills in this category."}
          </p>
        </div>

        <div style={card}>
          <RoutinesSection
            sport={sport}
            category={category}
            addRoutine={handleAddRoutine}
            deleteRoutine={deleteRoutine}
            readOnly={isViewer}
            newRoutineName={newRoutineName}
            setNewRoutineName={setNewRoutineName}
            newRoutineLevel={newRoutineLevel}
            setNewRoutineLevel={setNewRoutineLevel}
          />
        </div>
      </section>
    </div>
  );
}