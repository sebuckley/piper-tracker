import { useState } from "react";
import { registerInvitedFamily, registerLocalFamily } from "../utils/registration";

export default function Register({ onBack, onRegistered, invited = false }) {
  const [values, setValues] = useState({
    firstName: "", lastName: "", familyName: "", email: "", password: "", confirmPassword: "", invitationKey: ""
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [testingAcknowledged, setTestingAcknowledged] = useState(false);

  const update = event => {
    const { name, value } = event.target;
    setValues(current => ({ ...current, [name]: value }));
  };

  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    const firstName = values.firstName.trim();
    const lastName = values.lastName.trim();
    const familyName = values.familyName.trim();
    const email = values.email.trim();
    if (!firstName || !lastName || !familyName || !email) {
      setError("Enter your name, family name and email.");
      return;
    }
    if (values.password.length < (invited ? 8 : 6)) {
      setError(`Your password must be at least ${invited ? 8 : 6} characters.`);
      return;
    }
    if (values.password !== values.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!testingAcknowledged) {
      setError("Please confirm that you understand this is a test.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      if (invited) {
        await registerInvitedFamily({
          firstName, lastName, familyName, email, password: values.password,
          invitationKey: values.invitationKey.trim(), testingAcknowledged
        });
      } else {
        await registerLocalFamily({ firstName, lastName, familyName, email, password: values.password });
      }
      onRegistered(email);
    } catch (err) {
      console.error("[Registration] Registration failed", err.code || "unknown");
      setError(invited
        ? err.message || "Registration failed. Contact the person who invited you."
        : err.code === "auth/network-request-failed" || err.code === "unavailable"
        ? "Cannot connect to the local Firebase emulators. Start Auth and Firestore, then try again."
        : err.message || "Registration failed. Check that the local Firebase emulators are running, then try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container mt-5" style={{ maxWidth: "480px" }}>
      <div className="card p-4 shadow-sm text-start">
        <h1 className="h3 mb-3" style={{ color: "#b300ff" }}>Join the Piper Tracker test</h1>
        <p className="mb-3">Thanks for helping test Piper Tracker! The app is still being developed, so you may find bugs or features that change.</p>
        <p className="mb-3">Please share any problems, ideas or suggestions with the person who invited you. For now, feedback can be given in conversation.</p>
        {!invited && <div className="alert alert-warning">Local test only: this creates an account and family in the Firebase emulators, not the live system.</div>}
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <form onSubmit={submit}>
          {[
            ...(invited ? [{ name: "invitationKey", label: "Invitation key", autoComplete: "off" }] : []),
            { name: "firstName", label: "First name", autoComplete: "given-name" },
            { name: "lastName", label: "Last name", autoComplete: "family-name" },
            { name: "familyName", label: "Family name", autoComplete: "off" },
            { name: "email", label: "Email", type: "email", autoComplete: "email" },
            { name: "password", label: "Password", type: "password", autoComplete: "new-password", minLength: invited ? 8 : 6 },
            { name: "confirmPassword", label: "Confirm password", type: "password", autoComplete: "new-password", minLength: invited ? 8 : 6 }
          ].map(field => (
            <div className="mb-3" key={field.name}>
              <label className="form-label fw-bold" htmlFor={`register-${field.name}`}>{field.label}</label>
              <input
                className="form-control"
                id={`register-${field.name}`}
                name={field.name}
                type={field.type || "text"}
                autoComplete={field.autoComplete}
                minLength={field.minLength}
                required
                value={values[field.name]}
                onChange={update}
                disabled={busy}
              />
            </div>
          ))}
          <div className="form-check mb-3">
            <input
              className="form-check-input"
              type="checkbox"
              id="register-testing-acknowledgment"
              checked={testingAcknowledged}
              onChange={event => setTestingAcknowledged(event.target.checked)}
              disabled={busy}
              required
            />
            <label className="form-check-label" htmlFor="register-testing-acknowledgment">
              I understand this is a test and that feedback about my experience is requested.
            </label>
          </div>
          <button type="submit" className="btn w-100" style={{ backgroundColor: "#b300ff", color: "white", fontWeight: 600, borderRadius: "10px" }} disabled={busy}>
            {busy ? "Creating family…" : "Create account and family"}
          </button>
          <button type="button" className="btn app-btn-secondary w-100 mt-2" onClick={onBack} disabled={busy}>Back to login</button>
        </form>
      </div>
    </div>
  );
}
