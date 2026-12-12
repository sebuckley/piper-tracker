import { useEffect, useState } from "react";
import { useAppStore } from "../../store/useAppStore";

export default function AcceptInviteScreen({ invitationKey }) {
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function run() {
      try {
        const ok = await useAppStore.getState().acceptInvite(invitationKey);
        setAccepted(ok);
      } catch (err) {
        setError(err.message || "The invitation could not be accepted.");
      }
    }
    run();
  }, [invitationKey]);

  if (error) return <div className="alert alert-danger" role="alert">{error}</div>;

  if (!accepted) {
    return null; // no invite → skip screen
  }

  return (
    <div className="container mt-5" style={{ maxWidth: "500px" }}>
      <div className="card p-4 shadow-sm text-center">
        <h3 className="mb-3">Welcome to the Family Group</h3>
        <p>Your account has been linked successfully.</p>
        <p>You now have access to shared children and devices.</p>
      </div>
    </div>
  );
}
