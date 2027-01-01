import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAppStore } from "../../store/useAppStore";
import { workerFetch } from "../../utils/workerFetch";
import { getAdminEnvironment } from "../settings/adminApi";

function dateLabel(value) {
  const date = new Date(Number(value));
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleString();
}

function ScreenshotPreview({ item, apiBase, onClose }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let objectUrl = "";
    let active = true;
    (async () => {
      try {
        const response = await workerFetch(
          `${apiBase}/api/feedback/${encodeURIComponent(item.id)}/screenshot`
        );
        if (!response.ok) throw new Error("The screenshot could not be loaded.");
        objectUrl = URL.createObjectURL(await response.blob());
        if (active) setUrl(objectUrl);
      } catch (loadError) {
        if (active) setError(loadError.message);
      }
    })();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };

  }, [apiBase, item.id]);

  return (
    <div
      data-feedback-overlay="true"
      role="dialog"
      aria-modal="true"
      aria-label="Feedback screenshot"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 12000,
        background: "rgba(15,23,42,0.75)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div style={{ maxWidth: 1100, width: "100%", maxHeight: "92vh", overflow: "auto", background: "#fff", padding: 16, borderRadius: 16 }}>
        <div className="d-flex justify-content-between align-items-center mb-2">
          <strong>{item.screenshotName || "Screenshot"}</strong>
          <button type="button" className="btn btn-sm app-btn-secondary" onClick={onClose}>Close</button>
        </div>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {!error && !url && <div role="status">Loading screenshot…</div>}
        {url && <img src={url} alt="Submitted feedback screenshot" style={{ width: "100%", height: "auto" }} />}
      </div>
    </div>
  );
}

export default function FeedbackAdmin() {
  const { search } = useLocation();
  const { apiBase } = getAdminEnvironment(search);
  const user = useAppStore((state) => state.user);
  const adminProfile = useAppStore((state) => state.adminProfile);
  const isSuperAdmin = Boolean(
    user &&
    adminProfile?.uid === user.uid &&
    adminProfile.isSuperAdmin
  );
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!isSuperAdmin) return;
    let active = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const response = await workerFetch(`${apiBase}/api/feedback`);
        if (!response.ok) throw new Error(`Could not load feedback (HTTP ${response.status}).`);
        const data = await response.json();
        if (active) setItems(Array.isArray(data) ? data : []);
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [apiBase, isSuperAdmin]);

  const save = async (item) => {
    setSavingId(item.id);
    setError("");
    try {
      const response = await workerFetch(
        `${apiBase}/api/feedback/${encodeURIComponent(item.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: item.status,
            adminNotes: item.adminNotes || "",
          }),
        }
      );
      if (!response.ok) throw new Error(`Could not update feedback (HTTP ${response.status}).`);
      const updated = await response.json();
      setItems((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSavingId("");
    }
  };

  const setBetaTester = async (item) => {
    setSavingId(item.id);
    setError("");
    try {
      const response = await workerFetch(
        `${apiBase}/api/feedback/${encodeURIComponent(item.id)}/tester`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ betaTester: !item.betaTester }),
        }
      );
      if (!response.ok) throw new Error(`Could not update tester access (HTTP ${response.status}).`);
      const updated = await response.json();
      setItems(current => current.map(entry =>
        entry.id === updated.id ? updated : entry
      ));
    } catch (updateError) {
      setError(updateError.message);
    } finally {
      setSavingId("");
    }
  };

  if (!isSuperAdmin) {
    return (
      <div className="container mt-4">
        <div className="alert alert-danger" role="alert">Feedback administration requires Super Admin access.</div>
        <Link to="/settings" className="btn app-btn-secondary">Back to Settings</Link>
      </div>
    );
  }

  return (
    <div className="container mt-4" style={{ maxWidth: 1100 }}>
      <div className="mb-3">
        <Link to="/settings">Settings</Link>
        <span className="mx-2">›</span>
        <span>Feedback</span>
      </div>
      <h2 className="h3 mb-4" style={{ color: "#b300ff", fontWeight: 700 }}>Feedback Administration</h2>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading && <div role="status">Loading feedback…</div>}
      {!loading && !items.length && <div className="alert alert-info">No feedback has been submitted.</div>}
      <div className="d-grid gap-3">
        {items.map((item) => (
          <article key={item.id} className="p-3 border rounded-3 bg-white">
            <div className="d-flex flex-wrap justify-content-between gap-2">
              <div>
                <strong>{item.category}</strong>
                <div className="small text-muted">{item.route} · Version {item.appVersion}</div>
                <div className="small text-muted">{dateLabel(item.submittedAt)} · {item.userEmail || item.userId}</div>
              </div>
              <span className="badge text-bg-light">{item.status}</span>
            </div>
            <p className="mt-3 mb-3" style={{ whiteSpace: "pre-wrap" }}>{item.description}</p>
            {item.contactPermission && <div className="small mb-2">Contact permission: yes</div>}
            <button
              type="button"
              className={`btn btn-sm ${item.betaTester ? "btn-outline-secondary" : "app-btn-secondary"} mb-3`}
              disabled={savingId === item.id}
              onClick={() => setBetaTester(item)}
            >
              {item.betaTester ? "Remove beta tester status" : "Mark as beta tester"}
            </button>
            {item.hasScreenshot && (
              <button type="button" className="btn btn-sm app-btn-secondary mb-3" onClick={() => setSelected(item)}>
                View screenshot
              </button>
            )}
            <div className="row g-2 align-items-end">
              <div className="col-md-3">
                <label className="form-label small" htmlFor={`feedback-status-${item.id}`}>Status</label>
                <select
                  id={`feedback-status-${item.id}`}
                  className="form-select"
                  value={item.status}
                  onChange={(event) => setItems((current) => current.map((entry) =>
                    entry.id === item.id ? { ...entry, status: event.target.value } : entry
                  ))}
                >
                  <option value="new">New</option>
                  <option value="in_progress">In progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div className="col-md-7">
                <label className="form-label small" htmlFor={`feedback-notes-${item.id}`}>Internal notes</label>
                <textarea
                  id={`feedback-notes-${item.id}`}
                  className="form-control"
                  rows={2}
                  maxLength={4000}
                  value={item.adminNotes || ""}
                  onChange={(event) => setItems((current) => current.map((entry) =>
                    entry.id === item.id ? { ...entry, adminNotes: event.target.value } : entry
                  ))}
                />
              </div>
              <div className="col-md-2">
                <button
                  type="button"
                  className="btn btn-primary w-100"
                  disabled={savingId === item.id}
                  onClick={() => save(item)}
                >
                  {savingId === item.id ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {selected && <ScreenshotPreview item={selected} apiBase={apiBase} onClose={() => setSelected(null)} />}
    </div>
  );
}
