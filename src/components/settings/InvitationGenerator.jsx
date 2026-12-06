import { useState } from "react";
import { useAppStore } from "../../store/useAppStore";
import { useFirebaseEmulators } from "../../hooks/firebaseConfig";
import { createRegistrationInvitation } from "../../utils/registration";

export default function InvitationGenerator() {
  const user = useAppStore(s => s.user);
  const adminProfile = useAppStore(s => s.adminProfile);
  return <InvitationGeneratorView key={user?.uid} user={user} adminProfile={adminProfile} />;
}

export function InvitationGeneratorView({ user, adminProfile }) {
  const [invitation, setInvitation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  if (!user || adminProfile?.uid !== user.uid || !adminProfile.isSuperAdmin) return null;

  const generate = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    setCopyMessage("");
    try {
      const result = await createRegistrationInvitation();
      setInvitation(result);
    } catch (err) {
      console.error("[invitation] Creation failed", err.code || "unknown");
      setError(err.message || "Could not create an invitation. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(invitation.key);
      setCopyMessage("Key copied. Share it privately.");
    } catch {
      setCopyMessage("Could not copy automatically. Select and copy the key above.");
    }
  };

  return (
    <section className="p-3 mb-3 text-start" style={{ borderRadius: "16px", border: "1px solid #e6e6e6", backgroundColor: "#fff" }}>
      <h4 className="h6 fw-bold" style={{ color: "#b300ff" }}>Tester invitations</h4>
      <p className="small">
        {useFirebaseEmulators
          ? "Using the local Firebase emulators. These keys cannot be used for live registration."
          : "Using the app's live Firebase project. Live registration must remain disabled until security safeguards are in place."}
        {" "}Keys are single-use and expire after 30 days.
      </p>
      <button type="button" className="btn btn-sm" style={{ backgroundColor: "#b300ff", color: "white" }} onClick={generate} disabled={busy}>
        {busy ? "Generating…" : invitation ? "Generate another key" : "Generate invitation key"}
      </button>
      {error && <div className="alert alert-danger mt-2 mb-0" role="alert">{error}</div>}
      {invitation && (
        <div className="mt-3">
          <label htmlFor="invitation-key" className="form-label fw-bold">Invitation key</label>
          <input id="invitation-key" className="form-control" readOnly value={invitation.key} onFocus={event => event.target.select()} />
          <p className="small mt-2 mb-2">
            Expires {new Date(invitation.expiresAt).toLocaleString()}. Copy it now: it will not be shown again after leaving this page or generating another key. Share it privately with the registration address.
          </p>
          <button type="button" className="btn btn-sm app-btn-secondary" onClick={copy}>Copy key</button>
          {copyMessage && <div className="small mt-2" role="status">{copyMessage}</div>}
        </div>
      )}
    </section>
  );
}
