import { Link } from "react-router-dom";

export default function Breadcrumb({ page, adminPath = "/settings/admin" }) {
  return (
    <div className="mb-3">
      <nav
        aria-label="Breadcrumb"
        style={{ fontWeight: 600, fontSize: 18, textAlign: "left" }}
      >
        <Link
          to="/settings"
          style={{ color: "#b300ff", textDecoration: "none" }}
        >
          Settings
        </Link>
        <span style={{ color: "#1f2a44", margin: "0 8px" }}>›</span>
        {page ? (
          <>
            <Link
              to={adminPath}
              style={{ color: "#b300ff", textDecoration: "none" }}
            >
              Admin
            </Link>
            <span style={{ color: "#1f2a44", margin: "0 8px" }}>›</span>
            <span aria-current="page" style={{ color: "#1f2a44" }}>{page}</span>
          </>
        ) : (
          <span aria-current="page" style={{ color: "#1f2a44" }}>Admin</span>
        )}
      </nav>
    </div>
  );
}
