import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { INVITATION_NOT_EMAILED, ROLE_DESCRIPTIONS, ROLE_LABELS } from "../../utils/uxCopy";
import RelationshipFields from "../RelationshipFields";
import { cleanRelationship, resolveRelationship } from "../../utils/relationships";

export default function FamilySettings() {
  const familyGroupId = useAppStore(s => s.familyGroupId);
  const familyMembers = useAppStore(s => s.familyMembers);
  const isOwner = useAppStore(s => s.isOwner());
  const uid = useAppStore(s => s.user?.uid);
  const activeChildRecord = useAppStore(s => s.children.find(child => child.id === s.activeChild));
  const inviteFamilyMember = useAppStore(s => s.inviteFamilyMember);
  const listFamilyInvitations = useAppStore(s => s.listFamilyInvitations);
  const revokeFamilyInvitation = useAppStore(s => s.revokeFamilyInvitation);
  const updateFamilyMemberRole = useAppStore(s => s.updateFamilyMemberRole);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("viewer");
  const [relationship, setRelationship] = useState({ role: "", knownAs: "" });
  const [invitations, setInvitations] = useState([]);
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [showChildAccess, setShowChildAccess] = useState(false);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [showPendingInvitations, setShowPendingInvitations] = useState(false);

  useEffect(() => {
    if (!isOwner || !familyGroupId) return;
    let active = true;
    listFamilyInvitations().then(result => {
      if (active) setInvitations(result.invitations);
    }).catch(err => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, [isOwner, familyGroupId, listFamilyInvitations]);

  const run = async action => {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (err) {
      setError(err.message || "The family action could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  const refreshInvitations = async () => {
    const result = await listFamilyInvitations();
    setInvitations(result.invitations);
  };

  if (!familyGroupId) return <div className="container"><h3>Loading family group…</h3></div>;

  return (
    <div className="container text-start" style={{ maxWidth: "900px" }}>

<div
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
  <span style={{ color: "#1f2a44" }}>Family settings</span>
</div>
      


<h2
  className="h3 mt-3 mb-4 text-center"
  style={{
    color: "#b300ff",
    fontWeight: 700,
    letterSpacing: "0.5px",
  }}
>
  Family Settings
</h2>



      <p className="mb-4" style={{ color: "#555" }}>
        Invite a partner, grandparent or carer to help celebrate achievements and track progress.
      </p>
      <div className="mb-4" style={{ background: "white", border: "1px solid #e6e6e6", borderRadius: "16px", padding: "16px" }}>
        <h3 className="h5 mb-2" style={{ color: "#1f2a44", fontWeight: 600 }}>What each role can do</h3>
        <ul className="mb-0 ps-3">
          {Object.keys(ROLE_LABELS).map(key => (
            <li key={key}><strong>{ROLE_LABELS[key]}</strong> – {ROLE_DESCRIPTIONS[key]}</li>
          ))}
        </ul>
      </div>

<div className="mb-4">
  <div className="d-flex justify-content-between align-items-center mb-3">
    <h3
      className="h4"
      style={{
        color: "#1f2a44",
        fontWeight: 600,
        marginBottom: 0,
      }}
    >
      Child Access
    </h3>

    <button
      type="button"
      className="btn"
      style={{
     background: "#fff",
            border: "1px solid #ccc",
            borderRadius: "10px",
            padding: "6px 14px",
            fontWeight: 600,
      }}
      onClick={() => setShowChildAccess(!showChildAccess)}
    >
      {showChildAccess ? "Hide" : "Learn More"}
    </button>
  </div>

  {showChildAccess && (
    <div
      style={{
        background: "white",
        border: "1px solid #e6e6e6",
        borderRadius: "16px",
        padding: "16px",
      }}
    >
      <p style={{ color: "#555", marginBottom: "16px" }}>
        Children can access Piper Tracker in two different ways.
      </p>

      <div className="mb-3">
        <strong>📧 Child Account</strong>
        <div style={{ color: "#666", marginTop: "4px" }}>
          A child can have their own email address and login. They will
          see a child-friendly version of Piper Tracker designed for them.
        </div>
      </div>

      <div className="mb-3">
        <strong>📱 Child View</strong>
        <div style={{ color: "#666", marginTop: "4px" }}>
          Use a parent account on a shared tablet, phone or family
          device and enable Child View for a safe child-friendly
          experience.
        </div>
      </div>

      <div className="d-flex flex-wrap gap-2">
        <Link
          to="/settings/child"
          className="btn"
          style={{
            background: "#b300ff",
            color: "#fff",
            borderRadius: "10px",
            padding: "6px 14px",
            fontWeight: 600,
            border: "none",
          }}
        >
          Manage Child Accounts
        </Link>

        <Link
          to="/settings/child?add=true"
          className="btn"
          style={{
            background: "#fff",
            color: "#1f2a44",
            border: "1px solid #ccc",
            borderRadius: "10px",
            padding: "6px 14px",
            fontWeight: 600,
          }}
        >
          Add Child
        </Link>
      </div>
    </div>
  )}
</div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
{isOwner && (
  <>
    <div className="mb-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3
          className="h4"
          style={{
            color: "#1f2a44",
            fontWeight: 600,
            marginBottom: 0,
          }}
        >
          Invite Family Member
        </h3>

        <button
          type="button"
          className="btn"
          style={{
            background: "#b300ff",
            color: "#fff",
            borderRadius: "10px",
            padding: "6px 14px",
            fontWeight: 600,
            border: "none",
          }}
          onClick={() => setShowInviteForm(!showInviteForm)}
        >
          {showInviteForm ? "Hide" : "Invite"}
        </button>
      </div>

      {showInviteForm && (
        <div
          style={{
            background: "#fff",
            border: "1px solid #e6e6e6",
            borderRadius: "16px",
            padding: "16px",
          }}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();

              run(async () => {
                const invitation = await inviteFamilyMember(
                  email,
                  role,
                  cleanRelationship(relationship)
                );

                if (
                  typeof invitation.key !== "string" ||
                  !/^[A-Za-z0-9_-]{43}$/.test(invitation.key)
                ) {
                  throw new Error(
                    "The invitation service returned an invalid response."
                  );
                }

                setLink(
                  `${window.location.origin}${window.location.pathname}#/family-invite/${invitation.key}`
                );

                setEmail("");
                setRelationship({
                  role: "",
                  knownAs: "",
                });

                await refreshInvitations();

                setShowInviteForm(false);
              });
            }}
          >
            <label
              htmlFor="family-invite-email"
              className="form-label fw-bold"
            >
              Email address
            </label>

            <input
              id="family-invite-email"
              type="email"
              className="form-control mb-3"
              style={{ borderRadius: "12px" }}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={busy}
            />

            <label
              htmlFor="family-invite-role"
              className="form-label fw-bold"
            >
              Role
            </label>

            <select
              id="family-invite-role"
              className="form-select mb-2"
              style={{ borderRadius: "12px" }}
              value={role}
              onChange={(event) => setRole(event.target.value)}
              disabled={busy}
              aria-describedby="family-invite-role-help"
            >
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
            </select>

            <p
              id="family-invite-role-help"
              className="small text-muted mb-3"
            >
              <strong>{ROLE_LABELS[role]}:</strong>{" "}
              {ROLE_DESCRIPTIONS[role]}
            </p>

            <p className="small text-muted mb-3">
              Optional: tell us who you're inviting so they're named
              properly from their first visit. They can change this
              when they join.
            </p>

            <RelationshipFields
              idPrefix="family-invite"
              value={relationship}
              onChange={setRelationship}
              disabled={busy}
              roleLabel="Their relationship to your child"
              knownAsLabel="What does your child call them?"
            />

            <p className="small text-muted mt-3">
              {INVITATION_NOT_EMAILED}
            </p>

            <button
              type="submit"
              disabled={busy}
              className="btn"
              style={{
                background: "#b300ff",
                color: "#fff",
                borderRadius: "10px",
                padding: "6px 14px",
                fontWeight: 600,
                border: "none",
              }}
            >
              Create Invitation
            </button>
          </form>
        </div>
      )}
    </div>

    {link && (
      <div
        className="mb-4"
        style={{
          background: "#fff",
          border: "1px solid #e6e6e6",
          borderRadius: "16px",
          padding: "16px",
        }}
      >
        <label
          htmlFor="family-invite-link"
          className="form-label fw-bold"
        >
          Copy this invitation link
        </label>

        <p className="small text-muted">
          Send this link using WhatsApp, email or another messaging
          app. It is not emailed automatically and will not be shown
          again after leaving this page.
        </p>

        <input
          id="family-invite-link"
          className="form-control mb-3"
          style={{ borderRadius: "12px" }}
          readOnly
          value={link}
          onFocus={(event) => event.target.select()}
        />

        <button
          type="button"
          className="btn"
          style={{
            background: "#fff",
            border: "1px solid #ccc",
            borderRadius: "10px",
            padding: "6px 14px",
            fontWeight: 600,
          }}
          onClick={() =>
            run(async () => {
              await navigator.clipboard.writeText(link);
              setNotice("Invitation link copied.");
            })
          }
          disabled={busy}
        >
          Copy Link
        </button>
      </div>
    )}

    <div className="mb-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3
          className="h4"
          style={{
            color: "#1f2a44",
            fontWeight: 600,
            marginBottom: 0,
          }}
        >
          Pending Invitations
        </h3>

        <button
          type="button"
          className="btn"
          style={{
            background: "#fff",
            border: "1px solid #ccc",
            borderRadius: "10px",
            padding: "6px 14px",
            fontWeight: 600,
          }}
          onClick={() =>
            setShowPendingInvitations(!showPendingInvitations)
          }
        >
          {showPendingInvitations
            ? "Hide"
            : `${invitations.length} Pending`}
        </button>
      </div>

      {showPendingInvitations && (
        <>
          {invitations.length === 0 && (
            <p>No pending invitations.</p>
          )}

          {invitations.map((invitation) => (
            <div
              key={invitation.id}
              className="mb-3"
              style={{
                background: "#fff",
                border: "1px solid #e6e6e6",
                borderRadius: "16px",
                padding: "16px",
              }}
            >
              <div
                style={{
                  color: "#1f2a44",
                  marginBottom: "12px",
                }}
              >
                <strong>{invitation.email}</strong>
                {invitation.relationship
                  ? ` (${invitation.knownAs || invitation.relationship})`
                  : ""}
                <br />

                <span
                  style={{
                    color: "#666",
                    fontSize: "0.9rem",
                  }}
                >
                  {invitation.role} • Expires{" "}
                  {new Date(
                    invitation.expiresAt
                  ).toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                className="btn"
                style={{
                  background: "#dc3545",
                  color: "#fff",
                  borderRadius: "10px",
                  padding: "6px 14px",
                  fontWeight: 600,
                  border: "none",
                }}
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await revokeFamilyInvitation(
                      invitation.id
                    );
                    await refreshInvitations();
                    setNotice("Invitation revoked.");
                  })
                }
              >
                Revoke
              </button>
            </div>
          ))}
        </>
      )}
    </div>
  </>
)}

<h3
  className="h4"
  style={{
    color: "#1f2a44",
    fontWeight: 600,
  }}
>
  Family Members
</h3>

{familyMembers.length === 0 && (
  <p>No family members found.</p>
)}

{familyMembers.map((member) => (
  <div
    key={member.uid}
    className="mb-3"
    style={{
      background: "#fff",
      border: "1px solid #e6e6e6",
      borderRadius: "16px",
      padding: "16px",
    }}
  >
    <strong>{member.name || member.email}</strong>

    {(() => {
      const rel = resolveRelationship(
        member,
        activeChildRecord
      );

      const label = [
        rel.role,
        rel.knownAs && `known as ${rel.knownAs}`,
      ]
        .filter(Boolean)
        .join(" · ");

      return label ? (
        <div className="small text-muted mt-1">
          {label}
        </div>
      ) : null;
    })()}

    <div
      style={{
        color: "#666",
        marginTop: "6px",
      }}
    >
      {member.role}
    </div>

    {isOwner && member.uid !== uid && (
      <div className="d-flex gap-2 mt-3">
        <select
          className="form-select"
          value={member.role}
          disabled={busy}
          onChange={(event) => {
            const nextRole = event.target.value;

            run(async () => {
              await updateFamilyMemberRole(
                member.uid,
                nextRole
              );

              setNotice("Member role updated.");
            });
          }}
        >
          <option value="owner">Owner</option>
          <option value="editor">Editor</option>
          <option value="viewer">Viewer</option>
        </select>

        <button
          type="button"
          className="btn"
          style={{
            background: "#dc3545",
            color: "#fff",
            borderRadius: "10px",
            padding: "6px 14px",
            fontWeight: 600,
            border: "none",
          }}
          disabled={busy}
          onClick={() => {
            if (
              !window.confirm(
                `Remove ${member.name || member.email} from this family?`
              )
            )
              return;

            run(async () => {
              await updateFamilyMemberRole(
                member.uid,
                "remove"
              );

              setNotice("Member removed.");
            });
          }}
        >
          Remove
        </button>
      </div>
    )}
  </div>
))}
    </div>
  );
}
