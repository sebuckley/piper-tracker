import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAdminApprovals } from "./useAdminApprovals";
import InvitationGenerator from "./InvitationGenerator";
import Breadcrumb from "../reusable/Breadcrumb";

const pendingPaths = [
  "/api/pending/sports", "/api/pending/skills", "/api/pending/routines",
  "/api/pending/clubs", "/api/pending/club-updates", "/api/pending/categories",
  "/api/pending/rewards", "/api/feedback", "/api/admin/users"
];

export default function AdminPanel() {
  const navigate = useNavigate();
  const [loadedAt] = useState(() => Date.now());
  const { environment, apiBase, query, adminLink, data, error, retry } = useAdminApprovals(pendingPaths);
  const counts = data ? {
    sports: data[0].length, skills: data[1].length, routines: data[2].length,
    clubs: data[3].length + data[4].length, categories: data[5].length, rewards: data[6].length,
    feedback: data[7].filter(item => item.status === "new").length,
    activeUsers: data[8].filter(item => loadedAt - Number(item.lastActiveAt || 0) <= 24 * 60 * 60 * 1000).length
  } : { sports: "—", skills: "—", routines: "—", clubs: "—", categories: "—", rewards: "—", feedback: "—", activeUsers: "—" };

  return (
    <div className="container mt-4">

      <Breadcrumb adminPath={adminLink} />

      {/* ⭐ Page Title */}
      <h2
        className="h3 mt-3 mb-4"
        style={{ color: "#b300ff", fontWeight: 700, letterSpacing: "0.5px" }}
      >
        Admin Panel
      </h2>

      {import.meta.env.DEV && <div className={`alert ${environment === "production" ? "alert-warning" : "alert-info"} text-start`}>
        <label htmlFor="admin-environment" className="form-label fw-bold">Approval environment</label>
        <select
          id="admin-environment"
          className="form-select"
          value={environment}
          onChange={event => navigate(`?environment=${event.target.value}`)}
        >
          {!environment && <option value="" disabled>Select an environment</option>}
          <option value="development">Development</option>
          <option value="production">Production</option>
        </select>
        <div className="small mt-2">
          Approval lists, approvals and rejections use {apiBase}.
          {environment === "production" ? " Changes affect live production data." : " The local development Worker must be running on this device."}
          {" "}Developer tools and template editing still use the app's normal API.
        </div>
      </div>}
      {!import.meta.env.DEV && (
        <div className="alert alert-warning text-start">
          Administration actions use the production Worker and affect live data.
        </div>
      )}
      {error && <div className="alert alert-danger" role="alert">{error} <button type="button" className="btn btn-sm btn-outline-danger" onClick={retry}>Retry</button></div>}
      {!data && !error && <div role="status" className="mb-3">Loading approval counts…</div>}

      {/* ⭐ Stats Overview */}
      <div className="row mb-4">
        <div className="col-6 col-md-3 mb-3">
          <div className="p-3" style={{
            borderRadius: "16px",
            border: "1px solid #e6e6e6",
            backgroundColor: "#ffffff",
            textAlign: "center"
          }}>
            <div style={{ fontSize: "32px", fontWeight: 700, color: "#b300ff" }}>
              {counts.sports}
            </div>
            <div style={{ color: "#1f2a44", fontWeight: 600 }}>
              Pending Sports
            </div>
          </div>
        </div>

        <div className="col-6 col-md-3 mb-3">
          <div className="p-3" style={{
            borderRadius: "16px",
            border: "1px solid #e6e6e6",
            backgroundColor: "#ffffff",
            textAlign: "center"
          }}>
            <div style={{ fontSize: "32px", fontWeight: 700, color: "#b300ff" }}>
              {counts.skills}
            </div>
            <div style={{ color: "#1f2a44", fontWeight: 600 }}>
              Pending Skills
            </div>
          </div>
        </div>

        <div className="col-6 col-md-3 mb-3">
          <div className="p-3" style={{
            borderRadius: "16px",
            border: "1px solid #e6e6e6",
            backgroundColor: "#ffffff",
            textAlign: "center"
          }}>
            <div style={{ fontSize: "32px", fontWeight: 700, color: "#b300ff" }}>
              {counts.routines}
            </div>
            <div style={{ color: "#1f2a44", fontWeight: 600 }}>
              Pending Routines
            </div>
          </div>
        </div>

        <div className="col-6 col-md-3 mb-3">
          <div className="p-3" style={{
            borderRadius: "16px",
            border: "1px solid #e6e6e6",
            backgroundColor: "#ffffff",
            textAlign: "center"
          }}>
            <div style={{ fontSize: "32px", fontWeight: 700, color: "#b300ff" }}>
              {counts.clubs}
            </div>
            <div style={{ color: "#1f2a44", fontWeight: 600 }}>
              Pending Clubs
            </div>
          </div>
        </div>
      </div>

      {/* ⭐ Tools & Management */}
      <h3
        className="h4 mb-3"
        style={{ color: "#1f2a44", fontWeight: 600 }}
      >
        Tools & Management
      </h3>

      <InvitationGenerator />

      {import.meta.env.DEV && <div className="p-3 mb-3"
        style={{
          borderRadius: "16px",
          border: "1px solid #e6e6e6",
          backgroundColor: "#ffffff"
        }}
      >
        <strong style={{ color: "#b300ff", fontSize: "16px" }}>
          Developer Tools
        </strong>

        <div className="d-flex justify-content-end mt-2">
          <Link
            to="/settings/admin/dev"
            className="btn btn-sm"
            style={{
              backgroundColor: "#b300ff",
              color: "white",
              fontWeight: 600,
              borderRadius: "10px",
              padding: "6px 14px",
              textDecoration: "none"
            }}
          >
            Open Dev Tools
          </Link>
        </div>
      </div>}

      <div className="p-3 mb-3"
        style={{ borderRadius: "16px", border: "1px solid #e6e6e6", backgroundColor: "#ffffff" }}
      >
        <div className="d-flex justify-content-between align-items-center gap-3">
          <div>
            <strong style={{ color: "#b300ff", fontSize: "16px" }}>💬 Feedback</strong>
            <div className="small text-muted mt-1">
              {counts.feedback} new submission{counts.feedback === 1 ? "" : "s"}
            </div>

            <div className="p-3 mb-3"
              style={{ borderRadius: "16px", border: "1px solid #e6e6e6", backgroundColor: "#ffffff" }}
            >
              <div className="d-flex justify-content-between align-items-center gap-3">
                <div>
                  <strong style={{ color: "#b300ff", fontSize: "16px" }}>👥 User Activity</strong>
                  <div className="small text-muted mt-1">
                    {counts.activeUsers} active in the last 24 hours
                  </div>
                </div>
                <Link
                  to={`/settings/admin/users${query}`}
                  className="btn btn-sm"
                  style={{ backgroundColor: "#b300ff", color: "white", fontWeight: 600, borderRadius: "10px" }}
                >
                  View Users
                </Link>
              </div>
            </div>
          </div>
          <Link
            to={`/settings/admin/feedback${query}`}
            className="btn btn-sm"
            style={{ backgroundColor: "#b300ff", color: "white", fontWeight: 600, borderRadius: "10px" }}
          >
            Manage Feedback
          </Link>
        </div>
      </div>

      {/* ⭐ Approvals */}
      <div className="p-3 mb-3"
        style={{
          borderRadius: "16px",
          border: "1px solid #e6e6e6",
          backgroundColor: "#ffffff"
        }}
      >
        <strong style={{ color: "#b300ff", fontSize: "16px" }}>
          Approvals
        </strong>

        <div className="d-flex flex-wrap gap-2 mt-2">
          <Link
            to={`/settings/admin/approve-sports${query}`}
            className="btn btn-sm"
            style={{
              backgroundColor: "#b300ff",
              color: "white",
              fontWeight: 600,
              borderRadius: "10px",
              padding: "6px 14px",
              textDecoration: "none"
            }}
          >
            Approve Sports ({counts.sports})
          </Link>

          <Link
            to={`/settings/admin/approveskills${query}`}
            className="btn btn-sm"
            style={{
              backgroundColor: "#b300ff",
              color: "white",
              fontWeight: 600,
              borderRadius: "10px",
              padding: "6px 14px",
              textDecoration: "none"
            }}
          >
            Approve Skills ({counts.skills})
          </Link>

          <Link
            to={`/settings/admin/approveroutines${query}`}
            className="btn btn-sm"
            style={{
              backgroundColor: "#b300ff",
              color: "white",
              fontWeight: 600,
              borderRadius: "10px",
              padding: "6px 14px",
              textDecoration: "none"
            }}
          >
            Approve Routines ({counts.routines})
          </Link>

          <Link
            to={`/settings/admin/approvecategories${query}`}
            className="btn btn-sm"
            style={{
              backgroundColor: "#b300ff",
              color: "white",
              fontWeight: 600,
              borderRadius: "10px",
              padding: "6px 14px",
              textDecoration: "none"
            }}
          >
            Approve Categories ({counts.categories})
          </Link>

          <Link
            to={`/settings/admin/approverewards${query}`}
            className="btn btn-sm"
            style={{
              backgroundColor: "#b300ff",
              color: "white",
              fontWeight: 600,
              borderRadius: "10px",
              padding: "6px 14px",
              textDecoration: "none"
            }}
          >
            Approve Rewards ({counts.rewards ?? 0})
          </Link>

          <Link
            to={`/settings/admin/approveclubs${query}`}
            className="btn btn-sm"
            style={{
              backgroundColor: "#b300ff",
              color: "white",
              fontWeight: 600,
              borderRadius: "10px",
              padding: "6px 14px",
              textDecoration: "none"
            }}
          >
            Approve Clubs ({counts.clubs})
          </Link>
        </div>
      </div>

      {import.meta.env.DEV && <div className="p-3 mb-3"
        style={{
          borderRadius: "16px",
          border: "1px solid #e6e6e6",
          backgroundColor: "#ffffff"
        }}
      >
        <strong style={{ color: "#b300ff", fontSize: "16px" }}>
          Global Templates
        </strong>

        <div className="d-flex justify-content-end mt-2">
          <Link
            to="/settings/admin/templates"
            className="btn btn-sm"
            style={{
              backgroundColor: "#b300ff",
              color: "white",
              fontWeight: 600,
              borderRadius: "10px",
              padding: "6px 14px",
              textDecoration: "none"
            }}
          >
            Open templates list
          </Link>
        </div>
      </div>}

    </div>
  );
}
