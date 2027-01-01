import { useState } from "react";
import ClubForm from "./ClubForm";
import ClubSearchAdd from "./ClubSearchAdd";
import ClubCard from "./ClubCard";
import { useAppStore } from "../../../store/useAppStore";

/* =========================================================
   DESIGN
========================================================= */

const C = {
  navy: "#1f2a44",
  purple: "#b300ff",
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
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function ClubsSection({ sport }) {
  /* ---------------------------------------------------------
     STORE
  --------------------------------------------------------- */

  const hideClub = useAppStore(
    (state) => state.hideClub
  );

  /* ---------------------------------------------------------
     LOCAL STATE
  --------------------------------------------------------- */

  const [editingClub, setEditingClub] = useState(null);
  const [showForm, setShowForm] = useState(false);

  /* ---------------------------------------------------------
     CLUBS
  --------------------------------------------------------- */

  const visibleClubs = (sport.clubs || []).filter(
    (club) => !club.hidden
  );

  /* ---------------------------------------------------------
     ACTIONS
  --------------------------------------------------------- */

  const openAdd = () => {
    setEditingClub(null);
    setShowForm(true);
  };

  const openEdit = (club) => {
    setEditingClub(club);
    setShowForm(true);
  };

  const closeForm = () => {
    setEditingClub(null);
    setShowForm(false);
  };

  const handleRemove = (club) => {
    hideClub(sport.id, club.id);
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <section className="mt-4">
      {/* ============================================
          SECTION HEADER
      ============================================ */}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
        <div>
          <h3
            className="h4 mb-1"
            style={{
              color: C.navy,
              fontWeight: 600,
            }}
          >
            {sport.name} Clubs / Providers
          </h3>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            Manage clubs, contact information,
            events and closures.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          style={primaryButton}
          onClick={openAdd}
        >
          + Add Club(s)
        </button>
      </div>

      {/* ============================================
          ADD / EDIT FORM
      ============================================ */}

      {showForm && (
        <div className="mb-4">
          {editingClub ? (
            <ClubForm
              key={editingClub.id}
              sport={sport}
              editingClub={editingClub}
              close={closeForm}
            />
          ) : (
            <ClubSearchAdd
              sport={sport}
              close={closeForm}
            />
          )}
        </div>
      )}

      {/* ============================================
          EMPTY STATE
      ============================================ */}

      {visibleClubs.length === 0 && (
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
            🏟️
          </div>

          <h4
            className="h6 mt-3"
            style={{
              color: C.navy,
              fontWeight: 700,
            }}
          >
            No clubs added yet
          </h4>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            Add a club or provider to manage
            its information, events and closures.
          </p>
        </div>
      )}

      {/* ============================================
          CLUB LIST
      ============================================ */}

      {visibleClubs.length > 0 && (
        <div className="d-flex flex-column gap-3">
          {visibleClubs.map((club) => (
            <ClubCard
              key={club.id}
              sport={sport}
              club={club}
              mode="edit"
              onEdit={openEdit}
              onRemove={handleRemove}
            />
          ))}
        </div>
      )}
    </section>
  );
}