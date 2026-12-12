import { Link } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";

export default function Settings() {
  const user = useAppStore(s => s.user);
  const adminProfile = useAppStore(s => s.adminProfile);
  const isSuperAdmin = user && adminProfile?.uid === user.uid && adminProfile.isSuperAdmin;
  return <SettingsView isSuperAdmin={isSuperAdmin} />;
}

export function SettingsView({ isSuperAdmin }) {
  return (
    <div className="container" style={{ maxWidth: "1200px" }}>

      {/* ⭐ Breadcrumb */}
      <div className="mb-3" style={{ fontSize: "18px", fontWeight: 600, textAlign: "left" }}>
        <span style={{ color: "#1f2a44" }}>Settings</span>
      </div>

      {/* ⭐ Page Title */}
      <h2
        className="h3 mt-3 mb-4 text-center"
        style={{
          color: "#b300ff",
          fontWeight: 700,
          letterSpacing: "0.5px"
        }}
      >
        Settings
      </h2>

      {/* ⭐ Section Header */}
      <h3
        className="h4 mb-3"
        style={{ color: "#1f2a44", fontWeight: 600, textAlign: "left" }}
      >
        Choose a Settings Area
      </h3>

      {/* ⭐ Settings Navigation Card */}
      <div
        style={{
          background: "white",
          border: "1px solid #e6e6e6",
          borderRadius: "16px",
          padding: "20px",
          textAlign: "left"
        }}
      >
        <div className="d-flex flex-column gap-4">

          <div>
            <Link to="/profile" style={{ color: "#b300ff", fontWeight: 600, textDecoration: "none", fontSize: "18px" }}>
              Profile
            </Link>
            <p className="text-muted mt-1 mb-0">View and manage your profile.</p>
          </div>

          {/* Behaviour */}
          <div>
            <Link
              to="/settings/behaviour"
              style={{
                color: "#b300ff",
                fontWeight: 600,
                textDecoration: "none",
                fontSize: "18px"
              }}
            >
              Behaviour Settings
            </Link>
            <p className="text-muted mt-1 mb-0">
              Set up quick-pick templates for behaviour: daily actions and positive habits
              such as helping, good manners, effort and kindness.
            </p>
          </div>

          {/* Achievements */}
          <div>
            <Link
              to="/settings/achievements"
              style={{
                color: "#b300ff",
                fontWeight: 600,
                textDecoration: "none",
                fontSize: "18px"
              }}
            >
              Achievement Settings
            </Link>
            <p className="text-muted mt-1 mb-0">
              Set up quick-pick templates for achievements: milestones and accomplishments
              such as certificates, awards, performances and personal bests.
            </p>
          </div>

          {/* Rewards */}
          <div>
            <Link
              to="/settings/rewards"
              style={{
                color: "#b300ff",
                fontWeight: 600,
                textDecoration: "none",
                fontSize: "18px"
              }}
            >
              Rewards Settings
            </Link>
            <p className="text-muted mt-1 mb-0">
              Create and customise rewards, star values, and how rewards are
              unlocked or redeemed.
            </p>
          </div>

          {/* Device Management */}
          <div>
            <Link
              to="/settings/device"
              style={{
                color: "#b300ff",
                fontWeight: 600,
                textDecoration: "none",
                fontSize: "18px"
              }}
            >
              Device Management
            </Link>
            <p className="text-muted mt-1 mb-0">
              Approve or remove devices and set which devices use Child View,
              so your child can see progress without changing anything.
            </p>
          </div>

          {/* Family Settings */}
          <div>
            <Link
              to="/settings/family"
              style={{
                color: "#b300ff",
                fontWeight: 600,
                textDecoration: "none",
                fontSize: "18px"
              }}
            >
              Family Settings
            </Link>
            <p className="text-muted mt-1 mb-0">
              Invite a partner, grandparent or carer, and choose what each person
              can do (Owner, Editor or Viewer).
            </p>
          </div>

          {/* Child Manager */}
          <div>
            <Link
              to="/settings/child"
              style={{
                color: "#b300ff",
                fontWeight: 600,
                textDecoration: "none",
                fontSize: "18px"
              }}
            >
              Child Manager
            </Link>
            <p className="text-muted mt-1 mb-0">
              Add or edit children, update their profile, set relationships,
              manage avatars, and configure sport preferences.
            </p>
          </div>

          {/* ⭐ Bank Accounts */}
          <div>
            <Link
              to="/settings/bank"
              style={{
                color: "#b300ff",
                fontWeight: 600,
                textDecoration: "none",
                fontSize: "18px"
              }}
            >
              Bank Accounts
            </Link>
            <p className="text-muted mt-1 mb-0">
              Create and manage bank accounts, set account names, currencies,
              and account types (saving or current).
            </p>
          </div>

          {isSuperAdmin && (
            <div>
              <Link to="/settings/tester-invitations" style={{ color: "#b300ff", fontWeight: 600, fontSize: "18px" }}>
                Tester invitations
              </Link>
              <p className="text-muted mt-1 mb-0">Generate a private, single-use invitation key.</p>
            </div>
          )}

          {/* Developer Settings */}
          {import.meta.env.DEV && (
            <div>
              <Link
                to="/settings/admin"
                style={{
                  color: "#b300ff",
                  fontWeight: 600,
                  textDecoration: "none",
                  fontSize: "18px"
                }}
              >
                Admin
              </Link>
              <p className="text-muted mt-1 mb-0">
                Administration of the application.
              </p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
