import { Link } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";

export default function FamilySettings() {
  const familyGroupId = useAppStore(s => s.familyGroupId);
  const familyMembers = useAppStore(s => s.familyMembers);

  if (!familyGroupId) return <div className="container"><h3>Loading family group…</h3></div>;

  return (
    <div className="container text-start" style={{ maxWidth: "900px" }}>
      <div className="mb-3"><Link to="/settings">Settings</Link> / Family Settings</div>
      <h2 className="h3 mb-4">Family Settings</h2>
      <div className="alert alert-info">Family invitations and membership changes are temporarily unavailable.</div>
      <h3 className="h4">Family Members</h3>
      {familyMembers.length === 0 && <p>No family members found.</p>}
      {familyMembers.map(member => (
        <div className="card p-3 mb-3" key={member.uid}>
          <strong>{member.name || member.email}</strong>
          <span>{member.role}</span>
        </div>
      ))}
    </div>
  );
}
