import { useEffect, useId, useRef, useState } from "react";
import { resizeProfileImage, validateProfileImage } from "../utils/profileImage";

export default function ProfileImagePicker({
  imageUrl = "",
  initials = "?",
  label,
  onUpload,
  onRemove,
  size = 160,
}) {
  const inputId = useId();
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingFile, setPendingFile] = useState(null);
  const [cropUrl, setCropUrl] = useState("");
  const [zoom, setZoom] = useState(1);
  const [x, setX] = useState(50);
  const [y, setY] = useState(50);
  const drag = useRef(null);

  useEffect(() => () => {
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
  }, [preview]);
  useEffect(() => () => {
    if (cropUrl?.startsWith("blob:")) URL.revokeObjectURL(cropUrl);
  }, [cropUrl]);

  const choose = (file) => {
    setError("");
    const validation = validateProfileImage(file);
    if (validation) {
      setError(validation);
      return;
    }
    setPendingFile(file);
    setCropUrl(URL.createObjectURL(file));
    setZoom(1);
    setX(50);
    setY(50);
  };

  const saveCrop = async () => {
    if (!pendingFile) return;
    setBusy(true);
    try {
      const resized = await resizeProfileImage(pendingFile, { x, y, zoom });
      const nextPreview = URL.createObjectURL(resized);
      setPreview(nextPreview);
      await onUpload(resized);
      setPendingFile(null);
      setCropUrl("");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not save the image.");
    } finally {
      setBusy(false);
    }
  };

  const startDrag = (event) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: x,
      startY: y,
    };
  };

  const moveDrag = (event) => {
    if (!drag.current) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const deltaX = ((event.clientX - drag.current.pointerX) / bounds.width) * 100 / zoom;
    const deltaY = ((event.clientY - drag.current.pointerY) / bounds.height) * 100 / zoom;
    setX(Math.max(0, Math.min(100, drag.current.startX - deltaX)));
    setY(Math.max(0, Math.min(100, drag.current.startY - deltaY)));
  };

  const shownImage = preview || imageUrl;
  return (
    <div className="text-center">
      <div
        style={{
          width: size,
          height: size,
          margin: "0 auto 12px",
          borderRadius: "50%",
          overflow: "hidden",
          border: "3px solid #b300ff",
          background: "#ff5ca8",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {shownImage ? (
          <img
            src={shownImage}
            alt={`${label} profile`}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span style={{ color: "#fff", fontSize: size * 0.38, fontWeight: 700 }}>
            {initials}
          </span>
        )}
      </div>
      <input
        id={inputId}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="d-none"
        onChange={(event) => choose(event.target.files?.[0] || null)}
      />
      <div className="d-flex flex-wrap justify-content-center gap-2">
        <button
          type="button"
          className="btn btn-sm app-btn-secondary"
          disabled={busy}
          onClick={() => document.getElementById(inputId)?.click()}
        >
          {busy ? "Saving…" : shownImage ? "Change photo" : "Add photo"}
        </button>
        {shownImage && onRemove && (
          <button
            type="button"
            className="btn btn-sm btn-outline-danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await onRemove();
                setPreview("");
              } catch (removeError) {
                setError(removeError.message || "Could not remove the image.");
              } finally {
                setBusy(false);
              }
            }}
          >
            Remove
          </button>
        )}
      </div>
      {error && <div className="text-danger small mt-2" role="alert">{error}</div>}
      <div className="small text-muted mt-2">
        Large photos are automatically resized and compressed after you choose the crop.
      </div>
      {pendingFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Crop ${label} image`}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 12000,
            background: "rgba(15,23,42,0.72)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div style={{ width: "100%", maxWidth: 520, background: "#fff", borderRadius: 18, padding: 20 }}>
            <h3 className="h5 mb-3">Choose the crop</h3>
            <div
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={() => { drag.current = null; }}
              onPointerCancel={() => { drag.current = null; }}
              style={{
                width: "100%",
                aspectRatio: "1 / 1",
                maxHeight: 420,
                margin: "0 auto 18px",
                overflow: "hidden",
                borderRadius: "50%",
                border: "3px solid #b300ff",
                background: "#111827",
                position: "relative",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
              }}
            >
              <img
                src={cropUrl}
                alt="Crop preview"
                draggable="false"
                style={{
                  width: `${zoom * 100}%`,
                  height: `${zoom * 100}%`,
                  objectFit: "cover",
                  objectPosition: `${x}% ${y}%`,
                  transform: "translateZ(0)",
                  pointerEvents: "none",
                }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  boxShadow: "0 0 0 999px rgba(15,23,42,0.45)",
                  border: "2px solid rgba(255,255,255,0.95)",
                  pointerEvents: "none",
                }}
              />
              <div
                className="small"
                style={{
                  position: "absolute",
                  left: "50%",
                  bottom: 12,
                  transform: "translateX(-50%)",
                  color: "#fff",
                  background: "rgba(15,23,42,0.72)",
                  borderRadius: 999,
                  padding: "5px 10px",
                  pointerEvents: "none",
                  whiteSpace: "nowrap",
                }}
              >
                Drag image to reposition
              </div>
            </div>
            <label className="form-label small fw-semibold" htmlFor={`${inputId}-zoom`}>Zoom</label>
            <input
              id={`${inputId}-zoom`}
              type="range"
              min="1"
              max="3"
              step="0.05"
              value={zoom}
              className="form-range"
              onChange={(event) => setZoom(Number(event.target.value))}
            />
            <div className="d-flex justify-content-end gap-2 mt-3">
              <button
                type="button"
                className="btn app-btn-secondary"
                disabled={busy}
                onClick={() => {
                  setPendingFile(null);
                  setCropUrl("");
                }}
              >
                Cancel
              </button>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={saveCrop}>
                {busy ? "Saving…" : "Save crop"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
