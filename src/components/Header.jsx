import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";
import Avatar from "./Avatar";
import ChildAvatar from "./ChildAvatar";

export default function Header() {
  const logout = useAppStore(s => s.logout);
  const userProfile = useAppStore(s => s.userProfile);
  const isViewer = useAppStore(s => s.isViewer());

  const activeChild = useAppStore(s => s.activeChild);
  const children = useAppStore(s => s.children);

  const child = children.find(c => c.id === activeChild);

  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const avatarUrl =
    userProfile?.avatarUrl ||
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
      userProfile?.firstName || userProfile?.email || "User"
    )}&background=FF5CA8&color=ffffff`;

  return (
<header className="landing-header">
  <div className="landing-header-inner">

    <div className="landing-brand-group">
      <Link
        className="landing-brand"
        to="/"
        aria-label="Piper Tracker home"
      >
        <span
          className="landing-brand-mark"
          aria-hidden="true"
        >
          ✦
        </span>

        Piper Tracker
      </Link>

      <div className="active-child">
        <ChildAvatar
          child={child}
          size={30}
          name={false}
        />

        <span>
          {child?.preferredName || child?.fullName || "Child"}
        </span>
      </div>
    </div>

    <div className="d-none d-md-flex align-items-center gap-3">
      <Avatar size={42} />

      <button
        className="landing-header-login"
        onClick={logout}
      >
        Logout
      </button>
    </div>

    <button
      className="btn d-md-none"
      onClick={() => setMenuOpen(!menuOpen)}
      style={{
        background: "#fff",
        border: "1px solid #e8dbf1",
        borderRadius: "10px"
      }}
    >
      ☰
    </button>
  </div>
</header>
  );
}
