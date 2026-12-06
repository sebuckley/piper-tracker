import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { sendPasswordResetEmail } from "firebase/auth";
import { useAppStore } from "@/store/useAppStore";
import { auth, useFirebaseEmulators } from "../hooks/firebaseConfig";

export default function Login() {
  const login = useAppStore(s => s.login);
  const error = useAppStore(s => s.authError);
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.registeredEmail || "");
  const [password, setPassword] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetting, setResetting] = useState(false);

  const resetPassword = async () => {
    if (!email.trim()) {
      setResetError("Enter your email address first.");
      return;
    }
    setResetError("");
    setResetMessage("");
    setResetting(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setResetMessage("If an account exists for that email, a password reset email has been sent.");
    } catch (err) {
      console.error("[Login] Password reset failed:", err.code || "unknown");
      setResetError("Could not send the password reset email. Check your connection and try again.");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="container mt-5" style={{ maxWidth: "400px" }}>
      <div className="card p-4 shadow-sm text-start">
        <Link to="/" className="mb-3">← Back to Piper Tracker</Link>
        <h1 className="h3 mb-3">Log in</h1>
        {useFirebaseEmulators && <div className="alert alert-warning">Local Firebase emulators: test data only.</div>}
        {location.state?.registeredEmail && <div className="alert alert-success" role="status">{location.state.invited ? "Your test account and family are ready. Sign in to continue." : "Local test account and family created. Sign in to continue."}</div>}
        {resetMessage && <div className="alert alert-success" role="status">{resetMessage}</div>}
        {resetError && <div className="alert alert-danger" role="alert">{resetError}</div>}
        {error && <div className="alert alert-danger" role="alert">{error}</div>}

        <form onSubmit={event => { event.preventDefault(); login(email.trim(), password); }}>
          <label className="form-label" htmlFor="login-email">Email</label>
          <input id="login-email" className="form-control mb-3" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} />
          <label className="form-label" htmlFor="login-password">Password</label>
          <input id="login-password" className="form-control mb-3" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
          <button type="submit" className="btn btn-primary w-100">Log in</button>
        </form>
        <button type="button" className="btn btn-link mt-2" onClick={resetPassword} disabled={resetting}>
          {resetting ? "Sending…" : "Forgot your password?"}
        </button>
        {useFirebaseEmulators && <Link className="btn app-btn-secondary w-100 mt-2" to="/local-registration">Register a test family</Link>}
      </div>
    </div>
  );
}
