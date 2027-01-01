import { Link } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";
import { requestFeedback } from "../utils/feedback";
import { isSuperAdminUser } from "../utils/adminAccess";
import { useState } from "react";
import InstallAppPrompt from "./InstallAppPrompt";

/* =========================================================
   DESIGN
========================================================= */

const C = {
  navy: "#1f2a44",
  purple: "#b300ff",
  purpleLight: "#f9efff",
  purpleBorder: "#ead5f5",
  white: "#ffffff",
  border: "#e5e7eb",
  muted: "#64748b",
};

/* =========================================================
   SETTINGS CONFIGURATION
========================================================= */

const accountSettings = [
  {
    title: "Profile",
    description: "View and manage your personal profile.",
    icon: "👤",
    to: "/profile",
  },
  {
    title: "Family Settings",
    description:
      "Invite family members and manage Owner, Editor and Viewer permissions.",
    icon: "👨‍👩‍👧",
    to: "/settings/family",
  },
  {
    title: "Child Manager",
    description:
      "Manage children's profiles, avatars, relationships and sport preferences.",
    icon: "🧒",
    to: "/settings/child",
  },
  {
    title: "Device Management",
    description:
      "Approve devices and configure Child View access.",
    icon: "📱",
    to: "/settings/device",
  },
];

const personalisationSettings = [
  {
    title: "Behaviour Settings",
    description:
      "Create quick-pick templates for behaviour, good habits and everyday actions.",
    icon: "⭐",
    to: "/settings/behaviour",
  },
  {
    title: "Achievement Settings",
    description:
      "Manage templates for milestones, certificates, awards and accomplishments.",
    icon: "🏆",
    to: "/settings/achievements",
  },
  {
    title: "Rewards Settings",
    description:
      "Customise rewards, star values and redemption options.",
    icon: "🎁",
    to: "/settings/rewards",
  },
];

const moneySettings = [
  {
    title: "Bank Accounts",
    description:
      "Manage savings and current accounts, currencies and account details.",
    icon: "💷",
    to: "/settings/bank",
  },
];

/* =========================================================
   SETTINGS CARD
========================================================= */

function SettingsCard({ title, description, icon, to, action }) {
  const Tag = action ? "button" : Link;
  const props = action
    ? { type: "button", onClick: action }
    : { to };
  return (
    <Tag
      {...props}
      className="settings-nav-card"
      aria-label={action ? `Open ${title}` : undefined}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 15,
        width: "100%",
        height: "100%",
        padding: 18,
        background: C.white,
        border: `1px solid ${C.border}`,
        borderRadius: 16,
        textDecoration: "none",
        transition:
          "border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease",
      }}
    >
      {/* ICON */}
      <div
        aria-hidden="true"
        style={{
          width: 50,
          height: 50,
          minWidth: 50,
          borderRadius: 14,
          background: C.purpleLight,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 25,
        }}
      >
        {icon}
      </div>

      {/* CONTENT */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          textAlign: "left",
        }}
      >
        <div
          style={{
            color: C.navy,
            fontWeight: 700,
            fontSize: 16,
            marginBottom: 4,
          }}
        >
          {title}
        </div>

        <p
          className="mb-0"
          style={{
            color: C.muted,
            fontSize: 13,
            lineHeight: 1.55,
          }}
        >
          {description}
        </p>
      </div>

      {/* ARROW */}
      <span
        aria-hidden="true"
        style={{
          color: C.purple,
          fontSize: 22,
          fontWeight: 600,
          flexShrink: 0,
        }}
      >
        ›
      </span>
    </Tag>
  );
}

/* =========================================================
   SETTINGS SECTION
========================================================= */

function SettingsSection({
  title,
  description,
  items,
}) {
  if (!items?.length) return null;

  return (
    <section className="mb-4">
      <div className="mb-3">
        <h3
          className="h4 mb-1"
          style={{
            color: C.navy,
            fontWeight: 600,
            textAlign: "left",
          }}
        >
          {title}
        </h3>

        {description && (
          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            {description}
          </p>
        )}
      </div>

      <div className="row g-3">
        {items.map((item) => (
          <div
            key={item.to || item.title}
            className="col-12 col-md-6"
          >
            <SettingsCard {...item} />
          </div>
        ))}
      </div>
    </section>
  );
}

/* =========================================================
   MAIN SETTINGS PAGE
========================================================= */

export default function Settings() {
  const user = useAppStore((s) => s.user);
  const adminProfile = useAppStore(
    (s) => s.adminProfile
  );

  const isSuperAdmin = isSuperAdminUser(user, adminProfile);

  return (
    <SettingsView isSuperAdmin={isSuperAdmin} />
  );
}

/* =========================================================
   SETTINGS VIEW
========================================================= */

export function SettingsView({ isSuperAdmin }) {
  const administrationSettings = [];
  const [showInstallHelp, setShowInstallHelp] = useState(false);

  if (isSuperAdmin) {
    administrationSettings.push(
      {
        title: "Tester Invitations",
        description:
          "Generate private, single-use invitation keys for testers.",
        icon: "✉️",
        to: "/settings/tester-invitations",
      }
    );
  }

  if (isSuperAdmin) {
    administrationSettings.push({
      title: "Admin",
      description:
        "Review approvals, feedback and application submissions.",
      icon: "⚙️",
      to: "/settings/admin",
    });
  }

  return (
    <div
      className="container py-4"
      style={{
        maxWidth: 1200,
        color: C.navy,
      }}
    >
      {/* HOVER AND KEYBOARD STYLES */}
      <style>
        {`
          .settings-nav-card:hover {
            border-color: ${C.purple} !important;
            box-shadow: 0 4px 14px rgba(31, 42, 68, 0.06);
            transform: translateY(-2px);
          }

          .settings-nav-card:focus-visible {
            outline: 3px solid ${C.purple};
            outline-offset: 3px;
          }

          @media (prefers-reduced-motion: reduce) {
            .settings-nav-card {
              transition: none !important;
            }

            .settings-nav-card:hover {
              transform: none;
            }
          }
        `}
      </style>

      {/* BREADCRUMB */}
      <div
        className="mb-3"
        style={{
          fontSize: 18,
          fontWeight: 600,
          textAlign: "left",
        }}
      >
        <span style={{ color: C.navy }}>
          Settings
        </span>
      </div>

      {/* PAGE TITLE */}
      <h2
        className="h3 mt-3 mb-4 text-center"
        style={{
          color: C.purple,
          fontWeight: 700,
          letterSpacing: "0.5px",
        }}
      >
        Settings
      </h2>

      {/* INTRODUCTION */}
      <div className="mb-4">
        <h3
          className="h4 mb-2"
          style={{
            color: C.navy,
            fontWeight: 600,
          }}
        >
          Manage Your Settings
        </h3>

        <p
          className="mb-0"
          style={{
            color: C.muted,
            lineHeight: 1.6,
          }}
        >
          Personalise Piper Tracker, manage your
          family and configure how the app works.
        </p>
      </div>

      {/* ACCOUNT & FAMILY */}
      <SettingsSection
        title="👨‍👩‍👧 Account & Family"
        description="Manage profiles, family access and connected devices."
        items={accountSettings}
      />

      <SettingsSection
        title="💬 Help & Feedback"
        description="Share a problem, idea or suggestion with the Piper Tracker team."
        items={[{
          title: "Send Feedback",
          description: "Open the feedback form without leaving this page.",
          icon: "💬",
          action: requestFeedback,
        }]}
      />

      <SettingsSection
        title="📲 Install Piper Tracker"
        description="Keep a shortcut on this device even if the dashboard prompt was dismissed."
        items={[{
          title: "Install to Device",
          description: "Show installation steps for this phone, tablet or computer.",
          icon: "📲",
          action: () => setShowInstallHelp(true),
        }]}
      />
      {showInstallHelp && (
        <InstallAppPrompt forceVisible initiallyExpanded />
      )}

      {/* PERSONALISATION */}
      <SettingsSection
        title="✨ Personalisation"
        description="Configure behaviour, achievements and rewards."
        items={personalisationSettings}
      />

      {/* MONEY */}
      <SettingsSection
        title="💷 Money & Accounts"
        description="Manage children's accounts and money settings."
        items={moneySettings}
      />

      {/* ADMINISTRATION */}
      {administrationSettings.length > 0 && (
        <SettingsSection
          title="⚙️ Administration"
          description="Manage testing and development settings."
          items={administrationSettings}
        />
      )}
    </div>
  );
}