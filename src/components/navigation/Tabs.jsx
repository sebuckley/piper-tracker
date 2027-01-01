import { Link, useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

export default function NavigationTabs({ isViewer, mobile = false, onNavigate }) {
  const location = useLocation();
  const [showStarsMenu, setShowStarsMenu] = useState(false);

  const tabs = [
    ["/", "Dashboard"],
    ["/stars", "Stars hub"],
    ["/sports", "Sports & Activities"],
    ["/calendar", "Calendar"],
    ["/bank", "Bank Accounts"],
    ["/chores", "Chores"],
    ["/rewards", "Rewards"],
    ...(!isViewer ? [
      ["/settings", "Settings"],
      ["/profile", "Profile"]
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

          if (path === "/stars") {
            return (
              <div
                key={path}
                style={{
                  position: "relative",
                  display: "flex",
                }}
              >
                <Link
                  to="/stars"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => {
                    setShowStarsMenu(false);
                    onNavigate?.();
                  }}
                  className="btn"
                  style={{
                    background: "#b300ff",
                    color: "#fff",
                    borderTopLeftRadius: "10px",
                    borderBottomLeftRadius: "10px",
                    borderTopRightRadius: 0,
                    borderBottomRightRadius: 0,
                    padding: "10px 16px",
                    fontWeight: 600,
                    border: "2px solid #b300ff",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  ⭐Stars hub
                </Link>

                <button
                  type="button"
                  onClick={() => setShowStarsMenu(!showStarsMenu)}
                  className="btn"
                  style={{
                    background: "#b300ff",
                    color: "#fff",
                    borderTopRightRadius: "10px",
                    borderBottomRightRadius: "10px",
                    borderTopLeftRadius: 0,
                    borderBottomLeftRadius: 0,
                    padding: "10px 12px",
                    border: "2px solid #b300ff",
                    borderLeft: "1px solid rgba(255,255,255,0.3)",
                  }}
                >
                  <ChevronDown size={16} />
                </button>

                {showStarsMenu && (
                  <div
                    style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      marginTop: "6px",
                      minWidth: "220px",
                      background: "#fff",
                      border: "1px solid #ddd",
                      borderRadius: "12px",
                      textAlign: "left",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                      zIndex: 1000,
                    }}
                  >

                    <Link
                      to="/stars/give"
                      className="dropdown-item"
                      style={{
                        padding: "10px 16px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                      onClick={() => {
                        setShowStarsMenu(false);
                        onNavigate?.();
                      }}
                    >
                      ⭐ Give a star
                    </Link>
                    <Link
                      to="/achievement"
                      className="dropdown-item"
                      style={{
                        padding: "10px 16px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                      onClick={() => {
                        setShowStarsMenu(false);
                        onNavigate?.();
                      }}
                    >
                      🏆 Achievement
                    </Link>

                    <Link
                      to="/behaviour"
                      className="dropdown-item"
                      style={{
                        padding: "10px 16px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                      onClick={() => {
                        setShowStarsMenu(false);
                        onNavigate?.();
                      }}
                    >
                      ⭐ Behaviour
                    </Link>

                    <Link
                      to="/stars/sports/feedback"
                      className="dropdown-item"
                      style={{
                        padding: "10px 16px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                      onClick={() => {
                        setShowStarsMenu(false);
                        onNavigate?.();
                      }}
                    >
                      🏅 Sports feedback
                    </Link>
                     <Link
                      to="/rewards"
                      className="dropdown-item"
                      style={{
                        padding: "10px 16px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                      onClick={() => {
                        setShowStarsMenu(false);
                        onNavigate?.();
                      }}
                    >
                      🎁 Rewards
                    </Link>
                  </div>
                )}
              </div>
            );
          }

        return (
          <Link
            key={path}
            to={path}
            onClick={() => {
              setShowStarsMenu(false);
              onNavigate?.();
            }}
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
