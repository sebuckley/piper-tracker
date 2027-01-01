import { useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";
import Avatar from "./Avatar";
import ChildSwitcher from "./ChildSwitcher";
import NavigationTabs from "./navigation/Tabs";

export default function Header() {
  const logout = useAppStore(s => s.logout);
  const isViewer = useAppStore(s => s.isViewer());

  const activeChild = useAppStore(s => s.activeChild);
  const children = useAppStore(s => s.children);

  const child = children.find(c => c.id === activeChild);
  const setActiveChild = useAppStore(s => s.setActiveChild);

  const handleChildSelect = (child) => {
    setActiveChild(child.id);
  };

  const location = useLocation();
  const [openAt, setOpenAt] = useState(null);
  const menuOpen = openAt === location.key;
  const menuButton = useRef(null);



  return (
<header className="landing-header" onKeyDown={(event) => {
  if (event.key === "Escape" && menuOpen) {
    setOpenAt(null);
    menuButton.current?.focus();
  }
}}>
  <div className="landing-header-inner">

    <div className="landing-brand-group">
      <Link
        className="landing-brand"
        to="/"
        aria-label="Piper Tracker home"
        onClick={() => setOpenAt(null)}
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
        <ChildSwitcher
          children={children}
          activeChild={child}
          onChildSelect={handleChildSelect}
        />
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
      type="button"
      ref={menuButton}
      className="btn d-md-none"
      aria-label="Menu"
      aria-expanded={menuOpen}
      aria-controls="mobile-navigation"
      onClick={() => setOpenAt(menuOpen ? null : location.key)}
      style={{
        background: "#fff",
        border: "1px solid #e8dbf1",
        borderRadius: "10px"
      }}
    >
      ☰
    </button>
  </div>
  <div id="mobile-navigation" className="d-md-none" hidden={!menuOpen} style={{ padding: "0 22px 16px" }}>
    <NavigationTabs isViewer={isViewer} mobile onNavigate={() => setOpenAt(null)} />
    <button type="button" className="landing-header-login w-100 mt-2" onClick={() => {
      setOpenAt(null);
      logout();
    }}>
      Logout
    </button>
  </div>
</header>
  );
}
