import { Link, Navigate } from "react-router-dom";
import { useAppStore } from "../../store/useAppStore";
import InvitationGenerator from "./InvitationGenerator";

export default function TesterInvitations() {
  const user = useAppStore(s => s.user);
  const adminProfile = useAppStore(s => s.adminProfile);
  if (!user || adminProfile?.uid !== user.uid || !adminProfile.isSuperAdmin) {
    return <Navigate to="/settings" replace />;
  }

  return (
    <div className="container" style={{ maxWidth: "800px" }}>
      <Link to="/settings">Settings</Link>
      <h2 className="h3 mt-3 mb-4">Tester invitations</h2>
      <InvitationGenerator />
    </div>
  );
}
