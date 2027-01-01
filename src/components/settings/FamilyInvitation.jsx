import { useState } from "react";
import { reload, sendEmailVerification, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "../../hooks/firebaseConfig";
import { familyRequest } from "../../utils/familyInvitations";
import { useAppStore } from "../../store/useAppStore";

export default function FamilyInvitation({ invitationKey, user, onComplete }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async action => {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (err) {
      setError(err.message || "The invitation could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  const signIn = async () => {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword("");
      setConfirmPassword("");
    } catch {
      throw new Error("Could not sign in. Check your email and password and try again.");
    }
  };

  return <main className="container mt-5 text-start" style={{ maxWidth: "480px" }}>
    <div className="card p-4">
      <h1 className="h3">Join a family</h1>
      <p>Sign in or create an account to accept this family invitation.</p>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {user ? <>
        <p>Signed in as {user.email}</p>
        <p>Your email address must be verified before you can join.</p>
        <button type="button" className="btn btn-primary mb-2" disabled={busy} onClick={() => run(async () => {
          await reload(user);
          await user.getIdToken(true);
          if (!user.emailVerified) throw new Error("Your email address is not verified yet. Open the verification email and try again.");
          await useAppStore.getState().acceptInvite(invitationKey);
          onComplete();
        })}>Accept invitation</button>
        <button type="button" className="btn btn-outline-secondary mb-2" disabled={busy} onClick={() => run(async () => {
          await sendEmailVerification(user);
          setNotice("Verification email sent. Open it, then return here and accept the invitation.");
        })}>Send verification email</button>
        <button type="button" className="btn btn-link" disabled={busy} onClick={() => run(() => signOut(auth))}>Use a different account</button>
      </> : <>
        <form onSubmit={event => {
          event.preventDefault();
          run(async () => {
            if (mode === "register") {
              if (password !== confirmPassword) throw new Error("Passwords do not match.");
              const result = await familyRequest("register", {
                key: invitationKey, email: email.trim(), password, firstName, lastName
              }, true);
              if (result.registered !== true) throw new Error("Account creation could not be confirmed. Try signing in before retrying.");
            }
            await signIn();
          });
        }}>
          {mode === "register" && <>
            <label htmlFor="family-first-name" className="form-label">First name</label>
            <input id="family-first-name" className="form-control mb-2" value={firstName} onChange={event => setFirstName(event.target.value)} required disabled={busy} autoComplete="given-name" />
            <label htmlFor="family-last-name" className="form-label">Last name</label>
            <input id="family-last-name" className="form-control mb-2" value={lastName} onChange={event => setLastName(event.target.value)} required disabled={busy} autoComplete="family-name" />
          </>}
          <label htmlFor="family-email" className="form-label">Email</label>
          <input id="family-email" type="email" className="form-control mb-2" value={email} onChange={event => setEmail(event.target.value)} required disabled={busy} autoComplete="email" />
          <label htmlFor="family-password" className="form-label">Password</label>
          <input id="family-password" type="password" className="form-control mb-2" value={password} onChange={event => setPassword(event.target.value)} required disabled={busy} autoComplete={mode === "register" ? "new-password" : "current-password"} minLength={mode === "register" ? 8 : undefined} />
          {mode === "register" && <>
            <label htmlFor="family-confirm-password" className="form-label">Confirm password</label>
            <input id="family-confirm-password" type="password" className="form-control mb-2" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required disabled={busy} autoComplete="new-password" minLength={8} />
          </>}
          <button type="submit" className="btn btn-primary w-100" disabled={busy}>{mode === "register" ? "Create account" : "Sign in"}</button>
        </form>
        <button type="button" className="btn btn-link mt-2" disabled={busy} onClick={() => {
          setError("");
          setMode(mode === "register" ? "login" : "register");
        }}>{mode === "register" ? "Already have an account? Sign in" : "Need an account? Register"}</button>
      </>}
      <button type="button" className="btn btn-link mt-2" disabled={busy} onClick={onComplete}>Back to home</button>
    </div>
  </main>;
}
