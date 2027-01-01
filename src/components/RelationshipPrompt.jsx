import { useState } from "react";
import { useAppStore } from "../store/useAppStore";
import RelationshipFields from "./RelationshipFields";
import { cleanRelationship, hasRelationship, resolveRelationship } from "../utils/relationships";

const skipKey = uid => `piper.relationshipPrompt.skipped.${uid}`;

function wasSkipped(uid) {
  try { return window.localStorage.getItem(skipKey(uid)) === "1"; } catch { return false; }
}


export function RelationshipPromptView({
  value,
  onChange,
  onSave,
  onSkip,
  busy,
  error
}) {
  return (
    <section
      aria-labelledby="relationship-prompt-heading"
      className="mb-4"
      style={{
        background: "white",
        border: "1px solid #e5d6ff",
        borderRadius: "16px",
        padding: "20px",
        textAlign: "left",
        maxWidth: "700px"
      }}
    >
      <div
        className="d-flex justify-content-between align-items-start mb-2"
      >
        <h3
          id="relationship-prompt-heading"
          className="h4 mb-0"
          style={{
            color: "#1f2a44",
            fontWeight: 600
          }}
        >
          Welcome to Piper Tracker
        </h3>

        <button
          type="button"
          aria-label="Dismiss"
          onClick={onSkip}
          disabled={busy}
          style={{
            background: "transparent",
            border: "none",
            color: "#666",
            fontSize: "24px",
            fontWeight: 400,
            cursor: "pointer",
            lineHeight: 1,
            padding: 0,
            marginLeft: "12px"
          }}
        >
          ×
        </button>
      </div>

      <p
        className="mb-3"
        style={{
          color: "#555"
        }}
      >
        How are you known to Piper? This is how you'll appear when you
        award stars or add feedback.
      </p>

      {error && (
        <div
          className="alert alert-danger"
          role="alert"
        >
          {error}
        </div>
      )}

      <RelationshipFields
        idPrefix="relationship-prompt"
        value={value}
        onChange={onChange}
        disabled={busy}
        roleLabel="Your relationship to the children"
        knownAsLabel="What do the children call you?"
      />

      <div className="d-flex gap-2 align-items-center flex-wrap">
        <button
          type="button"
          disabled={busy || !hasRelationship(value)}
          style={{
            backgroundColor: "#b300ff",
            color: "white",
            fontWeight: 600,
            borderRadius: "10px",
            padding: "8px 18px",
            border: "none"
          }}
          onClick={onSave}
        >
          {busy ? "Saving…" : "Save"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onSkip}
          className="btn"
          style={{
            background: "#fff",
            color: "#1f2a44",
            border: "1px solid #dcdcdc",
            borderRadius: "10px",
            padding: "8px 18px",
            fontWeight: 600
          }}
        >
          Set Up Later
        </button>
      </div>
    </section>
  );
}

export default function RelationshipPrompt() {
  const uid = useAppStore(s => s.user?.uid);
  const familyMembers = useAppStore(s => s.familyMembers);
  const children = useAppStore(s => s.children);
  const deviceRoleOverride = useAppStore(s => s.deviceRoleOverride);
  const isChildDevice = useAppStore(s => s.isChildDevice);
  const updateMyRelationship = useAppStore(s => s.updateMyRelationship);

  const [draft, setDraft] = useState({ role: "", knownAs: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dismissed, setDismissed] = useState(false);

  const me = (familyMembers || []).find(member => member.uid === uid);
  // Wait for a child so first-time parents are asked once, as part of adding their first child.
  if (!uid || !me || children.length === 0 || deviceRoleOverride === "viewer" || isChildDevice || dismissed || wasSkipped(uid)) return null;
  if ([...children, null].some(child => hasRelationship(resolveRelationship(me, child)))) return null;

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await updateMyRelationship(cleanRelationship(draft));
      setDismissed(true);
    } catch (err) {
      setError(err.message || "Could not save this. You can also set it in Settings → Children.");
    } finally {
      setBusy(false);
    }
  };

  const skip = () => {
    try { window.localStorage.setItem(skipKey(uid), "1"); } catch { /* storage unavailable: hide for this visit only */ }
    setDismissed(true);
  };

  return <RelationshipPromptView value={draft} onChange={setDraft} onSave={save} onSkip={skip} busy={busy} error={error} />;
}
