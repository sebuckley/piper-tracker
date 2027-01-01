import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAppStore } from "../../store/useAppStore";
import { workerFetch } from "../../utils/workerFetch";
import { getAdminEnvironment } from "./adminApi";
import Breadcrumb from "../reusable/Breadcrumb";

function relativeActivity(value, now) {
  const timestamp = Number(value);
  if (!Number.isFinite(timestamp) || timestamp <= 0) return "Never recorded";
  const minutes = Math.max(0, Math.floor((now - timestamp) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(timestamp).toLocaleDateString();
}

export default function AdminUsers() {
  const { search } = useLocation();
  const { apiBase } = getAdminEnvironment(search);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [loadedAt] = useState(() => Date.now());
  const user = useAppStore(state => state.user);
  const adminProfile = useAppStore(state => state.adminProfile);
  const isSuperAdmin = Boolean(
    user &&
    adminProfile?.uid === user.uid &&
    adminProfile.isSuperAdmin
  );

  useEffect(() => {
    if (!isSuperAdmin) return;
    let active = true;
    (async () => {
      try {
        const response = await workerFetch(`${apiBase}/api/admin/users`);
        if (!response.ok) throw new Error(`Could not load users (HTTP ${response.status}).`);
        const data = await response.json();
        if (active) setUsers(Array.isArray(data) ? data : []);
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [apiBase, isSuperAdmin]);

  const visible = useMemo(() => {
    return users.filter(item => {
      const lastActive = Number(item.lastActiveAt || 0);
      if (filter === "today") return loadedAt - lastActive <= 24 * 60 * 60 * 1000;
      if (filter === "week") return loadedAt - lastActive <= 7 * 24 * 60 * 60 * 1000;
      if (filter === "inactive") return !lastActive || loadedAt - lastActive > 30 * 24 * 60 * 60 * 1000;
      if (filter === "testers") return item.betaTester;
      return true;
    });
  }, [filter, loadedAt, users]);

  if (!isSuperAdmin) {
    return <div className="container mt-4 alert alert-danger">User activity requires Super Admin access.</div>;
  }

  return (
    <div className="container mt-4" style={{ maxWidth: 1200 }}>
      <Breadcrumb page="User Activity" adminPath={`/settings/admin${search}`} />
      <h2 className="h3 mb-3" style={{ color: "#b300ff", fontWeight: 700 }}>User Activity</h2>
      <div className="d-flex flex-wrap gap-2 mb-3">
        {[
          ["all", "All users"],
          ["today", "Active today"],
          ["week", "Active in 7 days"],
          ["inactive", "Inactive 30+ days"],
          ["testers", "Beta testers"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`btn btn-sm ${filter === value ? "btn-primary" : "app-btn-secondary"}`}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading && <div role="status">Loading user activity…</div>}
      {!loading && (
        <div className="table-responsive border rounded-3 bg-white">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>User</th>
                <th>Family</th>
                <th>Role</th>
                <th>Tester</th>
                <th>Last active</th>
                <th>App version</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(item => (
                <tr key={item.uid}>
                  <td>
                    <strong>{item.name || item.email}</strong>
                    <div className="small text-muted">{item.email}</div>
                  </td>
                  <td className="small text-muted">{item.familyGroupId || "—"}</td>
                  <td>{item.role || "—"}</td>
                  <td>{item.betaTester ? "Yes" : "No"}</td>
                  <td title={item.lastActiveAt ? new Date(Number(item.lastActiveAt)).toLocaleString() : ""}>
                    {relativeActivity(item.lastActiveAt, loadedAt)}
                  </td>
                  <td>{item.lastActiveAppVersion || "—"}</td>
                </tr>
              ))}
              {!visible.length && (
                <tr><td colSpan={6} className="text-center text-muted py-4">No users match this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
