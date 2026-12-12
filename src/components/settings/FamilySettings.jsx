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
      <div className="mb-3"><Link to="/settings">Settings</Link> / Family Settings</div>
      <h2 className="h3 mb-2">Family Settings</h2>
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
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {isOwner && <>
        <h3 className="h4">Invite a family member</h3>
        <form className="mb-3" onSubmit={event => {
          event.preventDefault();
          run(async () => {
            const invitation = await inviteFamilyMember(email, role, cleanRelationship(relationship));
            if (typeof invitation.key !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(invitation.key)) {
              throw new Error("The invitation service returned an invalid response.");
            }
            setLink(`${window.location.origin}${window.location.pathname}#/family-invite/${invitation.key}`);
            setEmail("");
            setRelationship({ role: "", knownAs: "" });
            await refreshInvitations();
          });
        }}>
          <label htmlFor="family-invite-email" className="form-label">Email address</label>
          <input id="family-invite-email" type="email" className="form-control mb-2" value={email} onChange={event => setEmail(event.target.value)} required disabled={busy} />
          <label htmlFor="family-invite-role" className="form-label">Role</label>
          <select id="family-invite-role" className="form-select mb-2" value={role} onChange={event => setRole(event.target.value)} disabled={busy} aria-describedby="family-invite-role-help">
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
          </select>
          <p id="family-invite-role-help" className="small text-muted mb-2">
            <strong>{ROLE_LABELS[role]}:</strong> {ROLE_DESCRIPTIONS[role]}
          </p>
          <p className="small text-muted mb-2">
            Optional: tell us who you're inviting so they're named properly from their first visit. They can change this when they join.
          </p>
          <RelationshipFields
            idPrefix="family-invite"
            value={relationship}
            onChange={setRelationship}
            disabled={busy}
            roleLabel="Their relationship to your child"
            knownAsLabel="What does your child call them?"
          />
          <p className="small text-muted mb-2">{INVITATION_NOT_EMAILED}</p>
          <button type="submit" className="btn btn-primary" disabled={busy}>Create invitation</button>
        </form>
        {link && <div className="alert alert-info">
          <label htmlFor="family-invite-link" className="form-label">Copy this link and send it yourself using WhatsApp, email or another messaging app. It is not emailed automatically, and it will not be shown again after leaving this page.</label>
          <input id="family-invite-link" className="form-control mb-2" readOnly value={link} onFocus={event => event.target.select()} />
          <button type="button" className="btn btn-secondary" onClick={() => run(async () => {
            await navigator.clipboard.writeText(link);
            setNotice("Invitation link copied.");
          })} disabled={busy}>Copy link</button>
        </div>}
        <h3 className="h4">Pending invitations</h3>
        {invitations.length === 0 && <p>No pending invitations.</p>}
        {invitations.map(invitation => <div className="card p-3 mb-2" key={invitation.id}>
          <span>{invitation.email}{invitation.relationship ? ` (${invitation.knownAs || invitation.relationship})` : ""} — {invitation.role} — Expires {new Date(invitation.expiresAt).toLocaleString()}</span>
          <button type="button" className="btn btn-outline-danger mt-2" disabled={busy} onClick={() => run(async () => {
            await revokeFamilyInvitation(invitation.id);
            await refreshInvitations();
            setNotice("Invitation revoked.");
          })}>Revoke</button>
        </div>)}
      </>}
      <h3 className="h4">Family Members</h3>
      {familyMembers.length === 0 && <p>No family members found.</p>}
      {familyMembers.map(member => (
        <div className="card p-3 mb-3" key={member.uid}>
          <strong>{member.name || member.email}</strong>
          {(() => {
            const rel = resolveRelationship(member, activeChildRecord);
            const label = [rel.role, rel.knownAs && `known as ${rel.knownAs}`].filter(Boolean).join(" · ");
            return label ? <span className="small text-muted">{label}</span> : null;
          })()}
          <span>{member.role}</span>
          {isOwner && member.uid !== uid && <div className="d-flex gap-2 mt-2">
            <select className="form-select" aria-label={`Role for ${member.name || member.email}`} value={member.role} disabled={busy} onChange={event => {
              const nextRole = event.target.value;
              run(async () => {
                await updateFamilyMemberRole(member.uid, nextRole);
                setNotice("Member role updated.");
              });
            }}>
              <option value="owner">Owner</option>
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
            <button type="button" className="btn btn-outline-danger" disabled={busy} onClick={() => {
              if (!window.confirm(`Remove ${member.name || member.email} from this family?`)) return;
              run(async () => {
                await updateFamilyMemberRole(member.uid, "remove");
                setNotice("Member removed.");
              });
            }}>Remove</button>
          </div>}
        </div>
      ))}
    </div>
  );
}
