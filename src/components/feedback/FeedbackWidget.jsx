import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { workerFetch } from "../../utils/workerFetch";
import { DEV_API_BASE, PRODUCTION_API_BASE } from "../../config/api";
import { useFirebaseEmulators } from "../../hooks/firebaseConfig";
import { APP_VERSION } from "../../config/app";
import { captureRoute, validateScreenshot } from "../../utils/feedback";
import { useAppStore } from "../../store/useAppStore";

function Overlay({ onClose, children }) {
  return (
    <div
      data-feedback-overlay="true"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.55)",
        zIndex: 12000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      {children}
    </div>
  );
}

export default function FeedbackWidget() {
  const location = useLocation();
  const userProfile = useAppStore(state => state.userProfile);
  const adminProfile = useAppStore(state => state.adminProfile);
  const user = useAppStore(state => state.user);
  const showFloatingButton = Boolean(
    userProfile?.betaTester ||
    (user && adminProfile?.uid === user.uid && adminProfile.isSuperAdmin)
  );
  const fileInput = useRef(null);
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const [capturedRoute, setCapturedRoute] = useState("/");
  const [category, setCategory] = useState("problem");
  const [description, setDescription] = useState("");
  const [contactPermission, setContactPermission] = useState(false);
  const [screenshot, setScreenshot] = useState(null);
  const [capturing, setCapturing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const screenshotUrl = useMemo(
    () => screenshot ? URL.createObjectURL(screenshot) : "",
    [screenshot]
  );

  useEffect(() => {
    return () => {
      if (screenshotUrl) URL.revokeObjectURL(screenshotUrl);
    };
  }, [screenshotUrl]);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    dialog.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !submitting && !capturing) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, submitting, capturing]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const openFromSettings = () => {
      setCapturedRoute(captureRoute(location.pathname));
      setOpen(true);
      setSent(false);
      setError("");
    };
    window.addEventListener("piper-open-feedback", openFromSettings);
    return () => window.removeEventListener("piper-open-feedback", openFromSettings);
  }, [location.pathname]);

  const openFeedback = () => {
    setCapturedRoute(captureRoute(location.pathname));
    setOpen(true);
    setSent(false);
    setError("");
  };

  const closeFeedback = () => {
    if (submitting || capturing) return;
    setOpen(false);
  };

  const chooseScreenshot = (file) => {
    const validation = validateScreenshot(file);
    if (validation) {
      setError(validation);
      return;
    }
    setScreenshot(file || null);
    setError("");
  };

  const captureScreen = async () => {
    setCapturing(true);
    setError("");
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(document.body, {
        useCORS: true,
        scale: Math.min(window.devicePixelRatio || 1, 1.5),
        onclone: (documentClone) => {
          documentClone
            .querySelectorAll("[data-feedback-overlay='true']")
            .forEach((node) => {
              node.style.visibility = "hidden";
            });
        },
      });
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.82)
      );
      if (!blob) throw new Error("The screenshot could not be created.");
      const file = new File([blob], "piper-tracker-screenshot.webp", {
        type: "image/webp",
      });
      const validation = validateScreenshot(file);
      if (validation) throw new Error(validation);
      setScreenshot(file);
    } catch (captureError) {
      setError(
        captureError instanceof Error
          ? captureError.message
          : "Unable to capture this screen. Upload a screenshot instead."
      );
    } finally {
      setCapturing(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    const message = description.trim();
    if (!message) {
      setError("Please describe your feedback.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const form = new FormData();
      form.set("category", category);
      form.set("description", message);
      form.set("route", capturedRoute);
      form.set("appVersion", APP_VERSION);
      form.set("contactPermission", String(contactPermission));
      if (screenshot) form.set("screenshot", screenshot);

      const apiBase = useFirebaseEmulators ? DEV_API_BASE : PRODUCTION_API_BASE;
      const response = await workerFetch(`${apiBase}/api/feedback`, {
        method: "POST",
        body: form,
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "Feedback could not be sent. Please try again.");
      }

      setDescription("");
      setScreenshot(null);
      setContactPermission(false);
      setSent(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Feedback could not be sent. Your description is still here."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {showFloatingButton && <button
        type="button"
        className="btn btn-sm"
        aria-label="Open feedback form"
        aria-haspopup="dialog"
        data-feedback-overlay="true"
        onClick={openFeedback}
        style={{
          position: "fixed",
          right: 16,
          bottom: 16,
          zIndex: 1050,
          background: "#1f2a44",
          color: "#fff",
          borderRadius: 999,
          padding: "10px 15px",
          boxShadow: "0 6px 20px rgba(31,42,68,0.24)",
          fontWeight: 650,
        }}
      >
        💬 Feedback
      </button>}

      {open && (
        <Overlay onClose={closeFeedback}>
          <section
            ref={dialog}
            role="dialog"
            tabIndex={-1}
            aria-modal="true"
            aria-labelledby="feedback-title"
            style={{
              width: "100%",
              maxWidth: 620,
              maxHeight: "92vh",
              overflowY: "auto",
              background: "#fff",
              borderRadius: 18,
              boxShadow: "0 24px 70px rgba(15,23,42,0.28)",
              padding: 24,
            }}
          >
            <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
              <div>
                <h2 id="feedback-title" className="h4 mb-1" style={{ color: "#1f2a44" }}>
                  Share feedback
                </h2>
                <p className="small mb-0 text-muted">
                  Captured page: <strong>{capturedRoute}</strong>
                </p>
              </div>
              <button
                type="button"
                className="btn btn-sm app-btn-secondary"
                aria-label="Close feedback form"
                onClick={closeFeedback}
                disabled={submitting || capturing}
              >
                ✕
              </button>
            </div>

            {sent ? (
              <div className="alert alert-success" role="status">
                <strong>Thank you.</strong> Your feedback was submitted.
                <button
                  type="button"
                  className="btn btn-sm btn-success ms-2"
                  onClick={closeFeedback}
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={submit}>
                <label htmlFor="feedback-category" className="form-label fw-semibold">
                  What kind of feedback is this?
                </label>
                <select
                  id="feedback-category"
                  className="form-select mb-3"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  disabled={submitting}
                >
                  <option value="problem">Report a problem</option>
                  <option value="improvement">Suggest an improvement</option>
                  <option value="positive">Share positive feedback</option>
                  <option value="help">Request help</option>
                </select>

                <label htmlFor="feedback-description" className="form-label fw-semibold">
                  Description
                </label>
                <textarea
                  id="feedback-description"
                  className="form-control mb-3"
                  rows={5}
                  maxLength={4000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Tell us what happened or what would help..."
                  required
                  disabled={submitting}
                />

                <div
                  className="mb-3 p-3"
                  style={{ background: "#f8fafc", border: "1px solid #e5e7eb", borderRadius: 12 }}
                >
                  <div className="fw-semibold mb-1">Screenshot (optional)</div>
                  <p className="small text-muted mb-2">
                    Screenshots may include children's names or other private family information.
                    Review the preview and remove it if it contains anything you do not want to share.
                  </p>
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="d-none"
                    onChange={(event) => chooseScreenshot(event.target.files?.[0] || null)}
                  />
                  <div className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-sm app-btn-secondary"
                      onClick={captureScreen}
                      disabled={capturing || submitting}
                    >
                      {capturing ? "Capturing…" : "Capture this screen"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm app-btn-secondary"
                      onClick={() => fileInput.current?.click()}
                      disabled={capturing || submitting}
                    >
                      Upload screenshot
                    </button>
                    {screenshot && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => setScreenshot(null)}
                        disabled={submitting}
                      >
                        Remove screenshot
                      </button>
                    )}
                  </div>
                  {screenshotUrl && (
                    <img
                      src={screenshotUrl}
                      alt="Screenshot preview"
                      className="mt-3"
                      style={{
                        display: "block",
                        width: "100%",
                        maxHeight: 240,
                        objectFit: "contain",
                        borderRadius: 10,
                        border: "1px solid #d1d5db",
                        background: "#fff",
                      }}
                    />
                  )}
                </div>

                <div className="form-check mb-3">
                  <input
                    id="feedback-contact"
                    type="checkbox"
                    className="form-check-input"
                    checked={contactPermission}
                    onChange={(event) => setContactPermission(event.target.checked)}
                    disabled={submitting}
                  />
                  <label htmlFor="feedback-contact" className="form-check-label">
                    It is okay to contact me about this feedback.
                  </label>
                </div>

                {error && <div className="alert alert-danger" role="alert">{error}</div>}
                <button type="submit" className="btn btn-primary" disabled={submitting || capturing}>
                  {submitting ? "Sending…" : "Send feedback"}
                </button>
              </form>
            )}
          </section>
        </Overlay>
      )}
    </>
  );
}
