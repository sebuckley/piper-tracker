import { useState } from "react";
import { Link } from "react-router-dom";
import ChildAvatar from "../ChildAvatar";
import { useAppStore } from "@/store/useAppStore";
import { getLocalAuthority } from "@/services/getLocalAuthority";
import { RELATIONSHIP_OPTIONS, resolveRelationship } from "../../utils/relationships";
import ProfileImagePicker from "../ProfileImagePicker";
import { uploadProfileImage, removeProfileImage } from "../../utils/profileImageApi";

export default function ChildManagerCard({ child }) {
  const activeChild = useAppStore(s => s.activeChild);
  const setActiveChild = useAppStore(s => s.setActiveChild);

  const userProfile = useAppStore(s => s.userProfile);
  const familyMembers = useAppStore(s => s.familyMembers);

  const isOwner = useAppStore(s => s.isOwner());
  const isEditor = useAppStore(s => s.isEditor());

  const updateChild = useAppStore(s => s.updateChild);
  const deleteChild = useAppStore(s => s.deleteChild);

  const fullName = `${child.firstName} ${child.lastName}`.trim();
  const isActive = activeChild === child.id;

  const relationships = child.relationships || {};
  const userId = userProfile?.uid;

  // ⭐ LOCAL EDIT STATE
  const [isEditing, setIsEditing] = useState(false);
  const [editFirstName, setEditFirstName] = useState(child.firstName || "");
  const [editLastName, setEditLastName] = useState(child.lastName || "");
  const [editPreferredName, setEditPreferredName] = useState(child.preferredName || "");
  const [editDob, setEditDob] = useState(child.dob || "");
  const [editGender, setEditGender] = useState(child.gender || "");
  const [editSport, setEditSport] = useState(child.preferredSport || "");
  const [editSchoolAuthority, setEditSchoolAuthority ] = useState(
    child.schoolAuthority || ""
  );

  const [childEmail, setChildEmail] = useState(
    child.email || ""
  );

  const [editSchool, setEditSchool] = useState(
    child.school || ""
  );

  const [editSchoolPostCode, setEditSchoolPostCode] = useState(
    child.schoolPostCode || ""
  );

  const calculateAge = dob => {
    if (!dob) return child.age || 0;
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const handleSaveEdit = () => {
    updateChild(child.id, {
      firstName: editFirstName,
      lastName: editLastName,
      preferredName: editPreferredName,
      dob: editDob,
      email: childEmail,
      gender: editGender,
      age: calculateAge(editDob),
      preferredSport: editSport.trim(),
      schoolAuthority: editSchoolAuthority.trim(),
      school: editSchool.trim(),
      schoolPostCode: editSchoolPostCode.trim(),
      relationships: {}
    });
    setIsEditing(false);
  };

  const updateChildAvatar = async (file) => {
    const avatarUrl = await uploadProfileImage("child", child.id, file);
    await updateChild(child.id, { avatarUrl });
  };

  const removeChildAvatar = async () => {
    await removeProfileImage("child", child.id);
    await updateChild(child.id, { avatarUrl: "" });
  };

  return (
    <div
      className="mb-4"
      style={{
        background: "white",
        border: "1px solid #e6e6e6",
        borderRadius: "16px",
        padding: "16px"
      }}
    >
      {/* ⭐ TOP ROW */}
      <div className="d-flex align-items-center gap-3">
        <ChildAvatar size={80} child={child} />

        <div style={{ flexGrow: 1 }}>
          {isActive && (
            <span
              style={{
                background: "#b300ff",
                color: "white",
                borderRadius: "999px",
                padding: "2px 10px",
                fontSize: "12px",
                fontWeight: 600
              }}
            >
              Active
            </span>
          )}

        <div className="text-muted small mt-2">
          Preferred: {child.preferredName || fullName} <br />
          Gender: {child.gender || "Not set"} <br />
          Age: {child.age} <br />
          Email: {child.email || "Not set"} <br />
          Sport: {child.preferredSport || "None"} <br />
          School Local Authority: {child.schoolAuthority || "Not set"} <br />
          School: {child.school || "Not set"} <br />
          School Post Code: {child.schoolPostCode || "Not set"}
        </div>

        <div className="form-check form-switch mb-3">
          <input
            className="form-check-input"
            type="checkbox"
            id={`allow-reward-requests-${child.id}`}
            checked={child.allowRewardRequests !== false}
            disabled={!isOwner && !isEditor}
            onChange={(event) =>
              updateChild(child.id, {
                allowRewardRequests: event.target.checked
              })
            }
          />
          <label
            className="form-check-label"
            htmlFor={`allow-reward-requests-${child.id}`}
          >
            Allow Reward Requests
          </label>
          <div className="small text-muted">
            Pause requests without affecting Stars, rewards or existing pending requests.
          </div>
        </div>

        {(isOwner || isEditor) && (
          <div className="mt-3">
            <ProfileImagePicker
              imageUrl={child.avatarUrl || ""}
              initials={fullName.split(" ").filter(Boolean).map(part => part[0]).join("").slice(0, 2)}
              label={`${child.preferredName || child.firstName || "Child"}'s`}
              size={100}
              onUpload={updateChildAvatar}
              onRemove={removeChildAvatar}
            />
          </div>
        )}
        </div>

        {/* ⭐ ACTION BUTTONS */}
        <div
          className="d-flex flex-column align-items-end gap-2"
          style={{ minWidth: "160px" }}
        >
          <button
            className="btn"
            style={{
              background: "white",
              border: "1px solid #dcdcdc",
              borderRadius: "10px",
              padding: "6px 14px",
              fontWeight: 600,
              color: "#0d6efd"
            }}
            onClick={() => setIsEditing(prev => !prev)}
          >
            {isEditing ? "Close" : "Manage"}
          </button>

          {!isActive && (
            <button
              className="btn"
              style={{
                background: "white",
                border: "1px solid #dcdcdc",
                borderRadius: "10px",
                padding: "6px 14px",
                fontWeight: 600,
                color: "#1f2a44"
              }}
              onClick={() => setActiveChild(child.id)}
            >
              Set Active Child
            </button>
          )}

          <button
            className="btn"
            style={{
              background: "red",
              color: "white",
              borderRadius: "10px",
              padding: "6px 14px",
              fontWeight: 600
            }}
            onClick={() => deleteChild(child.id)}
          >
            Remove
          </button>
        </div>
      </div>

      {/* ⭐ RELATIONSHIPS */}
      <div className="mt-4">
        <h4
          className="h5 mb-3"
          style={{ color: "#1f2a44", fontWeight: 600 }}
        >
          Relationships
        </h4>

        {familyMembers.map(member => {
          const relObj = resolveRelationship(member, child);
          const role = relObj.role || "";
          const knownAs = relObj.knownAs || "";

          const canEdit = isOwner || member.uid === userId;

          return (
            <div key={member.uid} className="row mb-4">
              {/* LEFT COLUMN */}
              <div className="col-12 col-md-6 mb-2">
                <strong style={{ color: "#1f2a44" }}>{member.name}</strong>
                <div className="text-muted small">{member.email}</div>
              </div>

<div
  className="mt-4 pt-3 mb-3"
  style={{
    textAlign: "left",
    borderTop: "1px solid #eee",
  }}
>
  <h5
    className="h6 mb-1"
    style={{
      color: "#1f2a44",
      fontWeight: 700,
    }}
  >
    Child Account Access
  </h5>

  <p className="small text-muted mb-3">
    Optional. Add an email address if this child will have
    their own Piper Tracker login.
  </p>

  <div className="mb-3">
    <label className="form-label">
      Child Email Address
      <span className="text-muted"> (optional)</span>
    </label>

    <input
      type="email"
      className="form-control"
      style={{ borderRadius: "12px" }}
      value={childEmail}
      onChange={(e) => setChildEmail(e.target.value)}
      placeholder="child@email.com"
    />
  </div>

  <div
    style={{
      background: "#f8f9ff",
      border: "1px solid #e5d6ff",
      borderRadius: "12px",
      padding: "12px",
      color: "#555",
      fontSize: "0.9rem",
    }}
  >
    📱 Children can access Piper Tracker in two ways:
    <br /><br />

    • Their own account using an email address
    <br />
    • Child View mode on a shared family device by logging in with your account and changing to Child View mode in { <Link to="/settings/device">Device Management</Link> }

    <br /><br />

    You can set this up later from Settings.
  </div>
</div>

              {/* RIGHT COLUMN */}
              <div className="col-12 col-md-6">
                <select
                  className="form-select mb-2"
                  disabled={!canEdit}
                  style={{ borderRadius: "12px" }}
                  value={role}
                  onChange={e =>
                    updateChild(child.id, {
                      relationships: {
                        ...relationships,
                        [member.uid]: {
                          ...relObj,
                          role: e.target.value
                        }
                      }
                    })
                  }
                >
                  <option value="">Select relationship</option>
                  {RELATIONSHIP_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
                </select>

                <input
                  type="text"
                  className="form-control"
                  disabled={!canEdit}
                  placeholder="Known as (e.g., Nana, Poppa, Grandad Jim)"
                  value={knownAs}
                  onChange={e =>
                    updateChild(child.id, {
                      relationships: {
                        ...relationships,
                        [member.uid]: {
                          ...relObj,
                          knownAs: e.target.value
                        }
                      }
                    })
                  }
                  style={{ borderRadius: "12px" }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* ⭐ INLINE EDIT FORM */}
      {isEditing && (
        <div
          className="mt-3"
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
            Edit Child Details
          </h4>

          <div className="row">
            <div className="col-md-6 mb-3">
              <input
                className="form-control"
                style={{ borderRadius: "12px" }}
                placeholder="First Name"
                value={editFirstName}
                onChange={e => setEditFirstName(e.target.value)}
              />
            </div>

            <div className="col-md-6 mb-3">
              <input
                className="form-control"
                style={{ borderRadius: "12px" }}
                placeholder="Surname"
                value={editLastName}
                onChange={e => setEditLastName(e.target.value)}
              />
            </div>
          </div>

          <label style={{ fontWeight: 600, textAlign: "left" }}>Preferred Name</label>
          <input
            className="form-control mb-3"
            style={{ borderRadius: "12px" }}
            placeholder="Preferred Name"
            value={editPreferredName}
            onChange={e => setEditPreferredName(e.target.value)}
          />

          <label style={{ fontWeight: 600, textAlign: "left" }}>Gender</label>
          <select
            className="form-select mb-3"
            style={{ borderRadius: "12px" }}
            value={editGender}
            onChange={e => setEditGender(e.target.value)}
          >
            <option value="">Gender</option>
            <option value="Girl">Girl</option>
            <option value="Boy">Boy</option>
            <option value="Non-binary">Non-binary</option>
            <option value="Prefer not to say">Prefer not to say</option>
          </select>

          <label style={{ fontWeight: 600, textAlign: "left" }}>Date of Birth</label>
          <input
            className="form-control mb-3"
            style={{ borderRadius: "12px" }}
            type="date"
            value={editDob}
            onChange={e => setEditDob(e.target.value)}
          />

          <label style={{ fontWeight: 600, textAlign: "left" }}>School Local Authority</label>
          <input
            className="form-control mb-3"
            style={{ borderRadius: "12px" }}
            placeholder="School Local Authority"
            list={`town-list-${child.id}`}
            value={editSchoolAuthority}
            onChange={(e) =>
              setEditSchoolAuthority(e.target.value)
            }
          />

          <datalist id={`town-list-${child.id}`}>
            <option value="Doncaster" />
            <option value="Rotherham" />
            <option value="Sheffield" />
            <option value="Barnsley" />
            <option value="Leeds" />
            <option value="Wakefield" />
            <option value="York" />
            <option value="Hull" />
            <option value="Lincoln" />
            <option value="Scunthorpe" />
            <option value="Bawtry" />
            <option value="Mexborough" />
            <option value="Conisbrough" />
            <option value="Thorne" />
            <option value="Goole" />
            <option value="Worksop" />
            <option value="Retford" />
          </datalist>

          <label style={{ fontWeight: 600, textAlign: "left" }}>School</label>
          <input
            className="form-control mb-3"
            style={{ borderRadius: "12px" }}
            placeholder="School"
            value={editSchool}
            onChange={(e) =>
              setEditSchool(e.target.value)
            }
          />
          <label style={{ fontWeight: 600, textAlign: "left" }}>School Postcode</label>

          <input
            className="form-control mb-3"
            placeholder="Postcode"
            value={editSchoolPostCode}
            onChange={(e) =>
              setEditSchoolPostCode(
                e.target.value.toUpperCase()
              )
            }
            onBlur={async () => {
              const authority =
                await getLocalAuthority(
                  editSchoolPostCode
                );

              if (authority) {
                setEditSchoolAuthority(
                  authority
                );
              }
            }}
          />

          <label style={{ fontWeight: 600, textAlign: "left" }}>Preferred Sport</label>
          <input
            className="form-control mb-3"
            style={{ borderRadius: "12px" }}
            placeholder="Preferred Sport"
            value={editSport}
            onChange={e => setEditSport(e.target.value)}
          />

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
              onClick={handleSaveEdit}
            >
              Save Changes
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
              onClick={() => setIsEditing(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
