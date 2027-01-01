import { useState, useEffect } from "react";
import { useAppStore } from "../../store/useAppStore";
import { Link } from "react-router-dom";
import ChildAvatar from "../ChildAvatar";
import ChildManagerCard from "./ChildManagerCard";
import RelationshipFields from "../RelationshipFields";
import {
  buildNewChildRelationships, cleanRelationship, hasRelationship, resolveRelationship
} from "../../utils/relationships";


export default function ChildManager({ onboarding = false, onContinue }) {
  const {
    children,
    activeChild,
    setActiveChild,
    addChild,
    familyMembers,
    userProfile,
    updateMyRelationship,
  } = useAppStore();

  const myUid = userProfile?.uid;
  const me = (familyMembers || []).find(member => member.uid === myUid);
  const knownRelationship = [...children.map(child => resolveRelationship(me, child)), resolveRelationship(me, null)]
    .find(hasRelationship) || { role: "", knownAs: "" };
  const [mineDraft, setMineDraft] = useState(null);
  const myRelationship = mineDraft ?? knownRelationship;

  const [showAddForm, setShowAddForm] = useState(() => onboarding && children.length === 0);
  const [addError, setAddError] = useState("");
  const [adding, setAdding] = useState(false);

  // ADD FORM STATE
  const [newFirstName, setNewFirstName] = useState("");
  const [newLastName, setNewLastName] = useState("");
  const [newPreferredName, setNewPreferredName] = useState("");
  const [newDob, setNewDob] = useState("");
  const [newGender, setNewGender] = useState("");
  const [newSport, setNewSport] = useState("");

  const calculateAge = (dob) => {
    if (!dob) return 0;
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const handleAddChild = async () => {
    if (!newFirstName.trim()) return;
    if (adding) return;
    setAddError("");
    setAdding(true);
    try {
      const childId = await addChild({
        firstName: newFirstName.trim(),
        lastName: newLastName.trim(),
        preferredName: newPreferredName.trim(),
        gender: newGender,
        dob: newDob,
        age: calculateAge(newDob),
        avatarUrl: null,
        preferredSport: newSport.trim(),
        relationships: buildNewChildRelationships({
          members: familyMembers, children, mine: myRelationship, myUid
        })
      });
      if (onboarding) setActiveChild(childId);
      if (hasRelationship(myRelationship) && JSON.stringify(cleanRelationship(myRelationship)) !== JSON.stringify(knownRelationship)) {
        updateMyRelationship(cleanRelationship(myRelationship)).catch(error =>
          console.warn("[Child setup] Could not save the family-level relationship:", error));
      }

      setShowAddForm(false);
      setMineDraft(null);
      setNewFirstName("");
      setNewLastName("");
      setNewPreferredName("");
      setNewDob("");
      setNewGender("");
      setNewSport("");
    } catch (error) {
      console.error("[Child setup] Could not add child:", error);
      setAddError("Could not create the child and tracker. Check that the tracker service and Firebase are available, then try again.");
    } finally {
      setAdding(false);
    }
  };

useEffect(() => {
  const params = new URLSearchParams(window.location.hash.split("?")[1]);

  if (params.get("add") === "true") {
    setShowAddForm(true);
  }
}, []);

  return (
    <div className="container" style={{ maxWidth: "1200px" }}>

      {/* ⭐ Breadcrumb */}
      {!onboarding && <div
        className="mb-3"
        style={{ fontSize: "18px", fontWeight: 600, textAlign: "left" }}
      >
        <Link
          to="/settings"
          style={{
            color: "#b300ff",
            fontWeight: 600,
            textDecoration: "none"
          }}
        >
          Settings
        </Link>
        <span style={{ color: "#1f2a44", margin: "0 8px" }}>/</span>
        <span style={{ color: "#1f2a44" }}>Children</span>
      </div>}

     

      {/* ⭐ Page Title */}
      <h2
        className="h3 mt-3 mb-4 text-center"
        style={{
          color: "#b300ff",
          fontWeight: 700,
          letterSpacing: "0.5px"
        }}
      >
        {onboarding ? "Welcome to Piper Tracker" : "Manage Children"}
      </h2>

      {onboarding && (
        <div
          className="mb-4"
          style={{
            background: "#f8f9ff",
            border: "1px solid #e5d6ff",
            borderRadius: "16px",
            padding: "20px",
            maxWidth: "700px",
            margin: "0 auto 24px auto",
            textAlign: "left"
          }}
        >
          <h3 className="h5" style={{ color: "#1f2a44", fontWeight: 700, marginBottom: "10px" }}>
            Let's set up your child
          </h3>
          <p style={{ color: "#555", marginBottom: "18px" }}>
            Piper Tracker helps families celebrate achievements, encourage positive behaviour
            and track important moments.
          </p>
          <div className="row">
            <div className="col-md-6">
              <p style={{ marginBottom: "10px" }}>🏆 Celebrate achievements</p>
              <p style={{ marginBottom: "10px" }}>⭐ Reward positive behaviour</p>
              <p style={{ marginBottom: "10px" }}>⚽ Record sports and activity feedback</p>
            </div>
            <div className="col-md-6">
              <p style={{ marginBottom: "10px" }}>📅 Organise family events</p>
              <p style={{ marginBottom: "10px" }}>🎯 Count down to exciting occasions</p>
              <p style={{ marginBottom: "10px" }}>👨‍👩‍👧‍👦 Share progress with family members</p>
            </div>
          </div>
          <div style={{ marginTop: "16px", paddingTop: "16px", borderTop: "1px solid #e5d6ff", color: "#666", fontSize: "0.95rem" }}>
            Start by adding your first child. You can always add more children later.
          </div>
        </div>
      )}

      {/* ⭐ Section Header + Add Button */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3
          className="h4"
          style={{ color: "#1f2a44", fontWeight: 600 }}
        >
          {children.length === 0 ? "Add Your First Child" : "Your Children"}
        </h3>

        <button
          className="btn"
          style={{
            background: "#b300ff",
            color: "white",
            borderRadius: "10px",
            padding: "6px 14px",
            fontWeight: 600
          }}
          onClick={() => setShowAddForm(true)}
          disabled={showAddForm}
        >
          + Add Child
        </button>
      </div>

      {/* ⭐ Add Child Form */}
      {showAddForm && (
        <div
          className="mb-4"
          style={{
            background: "white",
            border: "1px solid #e6e6e6",
            borderRadius: "16px",
            padding: "16px"
          }}
        >
          <h4
            className="h5 mb-3"
            style={{ color: "#1f2a44", fontWeight: 600 }}
          >
            Add Child
          </h4>
          {addError && <div className="alert alert-danger" role="alert">{addError}</div>}

          <div className="row" style={{ textAlign: "left" }}>
            <div className="col-md-6 mb-3">
              <label className="form-label fw-bold" htmlFor="new-child-first-name">First name</label>
              <input
                id="new-child-first-name"
                className="form-control"
                style={{ borderRadius: "12px" }}
                value={newFirstName}
                onChange={(e) => setNewFirstName(e.target.value)}
              />
            </div>

            <div className="col-md-6 mb-3">
              <label className="form-label" htmlFor="new-child-surname">Surname <span className="text-muted">(optional)</span></label>
              <input
                id="new-child-surname"
                className="form-control"
                style={{ borderRadius: "12px" }}
                value={newLastName}
                onChange={(e) => setNewLastName(e.target.value)}
              />
            </div>
          </div>

          <div className="mb-3" style={{ textAlign: "left" }}>
            <label className="form-label" htmlFor="new-child-preferred-name">Preferred name <span className="text-muted">(optional)</span></label>
            <input
              id="new-child-preferred-name"
              className="form-control"
              style={{ borderRadius: "12px" }}
              value={newPreferredName}
              onChange={(e) => setNewPreferredName(e.target.value)}
              aria-describedby="new-child-preferred-name-help"
            />
            <div id="new-child-preferred-name-help" className="form-text">The name shown in the app, such as a nickname.</div>
          </div>

          <div className="mb-3" style={{ textAlign: "left" }}>
            <label className="form-label" htmlFor="new-child-gender">Gender <span className="text-muted">(optional)</span></label>
            <select
              id="new-child-gender"
              className="form-select"
              style={{ borderRadius: "12px" }}
              value={newGender}
              onChange={(e) => setNewGender(e.target.value)}
            >
              <option value="">Select…</option>
              <option value="Girl">Girl</option>
              <option value="Boy">Boy</option>
              <option value="Non-binary">Non-binary</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>

          <div className="mb-3" style={{ textAlign: "left" }}>
            <label className="form-label" htmlFor="new-child-dob">Date of Birth <span className="text-muted">(optional)</span></label>
            <input
              id="new-child-dob"
              className="form-control"
              style={{ borderRadius: "12px" }}
              type="date"
              value={newDob}
              onChange={(e) => setNewDob(e.target.value)}
              aria-describedby="new-child-dob-help"
            />
            <div id="new-child-dob-help" className="form-text">Used to personalise age-related activities and milestones.</div>
          </div>

          <div className="mb-3" style={{ textAlign: "left" }}>
            <label className="form-label" htmlFor="new-child-sport">Preferred sport <span className="text-muted">(optional)</span></label>
            <input
              id="new-child-sport"
              className="form-control"
              style={{ borderRadius: "12px" }}
              value={newSport}
              onChange={(e) => setNewSport(e.target.value)}
            />
          </div>

          <div className="mt-4 pt-3 mb-3" style={{ textAlign: "left", borderTop: "1px solid #eee" }}>
            <h5 className="h6 mb-1" style={{ color: "#1f2a44", fontWeight: 700 }}>About you</h5>
            <p className="small text-muted mb-3">
              {hasRelationship(knownRelationship)
                ? "We've filled this in from what you told us before. Change it if you need to."
                : "So Piper Tracker feels like family, tell us who you are to this child. You can change this later in Settings."}
            </p>
            <RelationshipFields idPrefix="new-child" value={myRelationship} onChange={setMineDraft} />
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button
              className="btn"
              style={{
                background: "#b300ff",
                color: "white",
                borderRadius: "10px",
                padding: "6px 14px",
                fontWeight: 600
              }}
              onClick={handleAddChild}
              disabled={adding || !newFirstName.trim()}
            >
              {adding ? "Saving child…" : "Save Child"}
            </button>

            <button
              className="btn"
              style={{
                background: "white",
                border: "1px solid #ccc",
                borderRadius: "10px",
                padding: "6px 14px",
                fontWeight: 600
              }}
              onClick={() => setShowAddForm(false)}
              disabled={adding}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ⭐ Child Cards */}
      {onboarding ? (
        <>
        
          {children.length > 1 && (
            <div className="mb-4">
              <h3
                className="h5 mb-3"
                style={{
                  color: "#1f2a44",
                  fontWeight: 700,
                }}
              >
                Choose who you'd like to open the tracker for
              </h3>

              <p
                style={{
                  color: "#666",
                  marginBottom: "20px",
                }}
              >
                Select the child you'd like to start with. You can switch children at any
                time once you're inside the app.
              </p>

              <div className="d-flex flex-column gap-3">
                {children.map((child) => {
                  const selected = activeChild === child.id;

                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => setActiveChild(child.id)}
                      disabled={adding}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        background: selected ? "#f8edff" : "#fff",
                        border: selected
                          ? "2px solid #b300ff"
                          : "1px solid #e5e5e5",
                        borderLeft: selected
                          ? "6px solid #b300ff"
                          : "6px solid #d9b3ff",
                        borderRadius: "16px",
                        padding: "16px",
                        cursor: "pointer",
                        transition: "all 0.2s ease"
                      }}
                    >
                      <div className="d-flex align-items-center justify-content-between">
                        <div className="d-flex align-items-center gap-3">
                          <ChildAvatar
                            child={child}
                            name={false}
                            size={60}
                          />

                          <div>
                            <div
                              style={{
                                fontSize: "1rem",
                                fontWeight: 700,
                                color: "#1f2a44",
                              }}
                            >
                              {child.preferredName ||
                                `${child.firstName} ${child.lastName}`.trim()}
                            </div>

                            <div
                              style={{
                                fontSize: "0.9rem",
                                color: "#666",
                                marginTop: "4px",
                              }}
                            >
                              Open tracker for this child
                            </div>

                            {child.preferredSport && (
                              <div
                                style={{
                                  color: "#b300ff",
                                  fontSize: "0.85rem",
                                  fontWeight: 600,
                                  marginTop: "6px",
                                }}
                              >
                                ⚽ {child.preferredSport}
                              </div>
                            )}
                          </div>
                        </div>

                        {selected && (
                          <div
                            style={{
                              width: "36px",
                              height: "36px",
                              borderRadius: "50%",
                              background: "#b300ff",
                              color: "#fff",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            ✓
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {children.length === 1 && (
              <div
                className="mb-4"
              style={{
                background: "#f8edff",
                border: "2px solid #b300ff",
                borderLeft: "6px solid #b300ff",
                borderRadius: "16px",
                padding: "16px",
              }}
            >
              <div className="d-flex align-items-center gap-3">
                <ChildAvatar
                  child={children[0]}
                  name={false}
                  size={60}
                />

                <div>
                  <div
                    style={{
                      fontWeight: 700,
                      color: "#1f2a44",
                    }}
                  >
                    {children[0].preferredName ||
                      `${children[0].firstName} ${children[0].lastName}`.trim()}
                  </div>

                  <div
                    style={{
                      color: "#666",
                      fontSize: "0.9rem",
                    }}
                  >
                    Tracker will open for this child
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="mb-4">
          <button
            className="btn btn-primary"
            onClick={onContinue}
            disabled={!children.some(child => child.id === activeChild) || adding || showAddForm}
          >
            Continue to app
          </button>
          </div>

        </>
      ) : children.map(child => (
        <ChildManagerCard key={child.id} child={child} />
      ))}
    </div>

    
  );
}
