import { Link, useLocation } from "react-router-dom";

export default function NavigationTabs({ isViewer, mobile = false, onNavigate }) {
  const location = useLocation();

  const tabs = [
    ["/", "Dashboard"],
    ["/stars", "Stars"],
    ["/sports", "Sports & Activities"],
    ["/calendar", "Calendar"],
    ["/rewards", "Rewards"],
    ["/bank", "Bank Accounts"],
    ...(!isViewer ? [
      ["/settings", "Settings"]
    ] : [])
  ];

  return (
    <nav
      aria-label="Main navigation"
      className={mobile ? "d-flex flex-column gap-2" : "d-flex gap-3 justify-content-center mb-4 flex-wrap"}
      style={{ maxWidth: "1200px", margin: "0 auto" }}
    >
      {tabs.map(([path, label]) => {
        const isActive = location.pathname === path ||
          (path !== "/" && location.pathname.startsWith(`${path}/`)) ||
          (path === "/stars" && ["/behaviour", "/achievement"].includes(location.pathname)) ||
          (path === "/settings" && location.pathname === "/profile") ||
          (path === "/calendar" && location.pathname === "/add-calendar");

        return (
          <Link
            key={path}
            to={path}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className="btn"
            style={{
              backgroundColor: "#ffffff",
              color: isActive ? "#b300ff" : "#1f2a44",
              borderRadius: "10px",
              padding: "10px 20px",
              fontWeight: "600",
              border: isActive ? "2px solid #b300ff" : "1px solid #dcdcdc",
              transition: "0.2s"
            }}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
