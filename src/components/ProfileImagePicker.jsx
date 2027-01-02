import { useEffect, useId, useRef, useState } from "react";
import {
  getProfileCropFrame,
  moveProfileCrop,
  resizeProfileImage,
  validateProfileImage,
  zoomProfileCrop,
} from "../utils/profileImage";
import useProfileImage from "../hooks/useProfileImage";

export default function ProfileImagePicker({
  imageUrl = "",
  initials = "?",
  label,
  onUpload,
  onRemove,
  size = 160,
  shape = "circle",
  imageType = "photo",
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
  const [imageAspect, setImageAspect] = useState(1);
  const [imageSize, setImageSize] = useState({ width: 1, height: 1 });
  const drag = useRef(null);
  const cropViewport = useRef(null);
  const resolvedImageUrl = useProfileImage(imageUrl);

  useEffect(() => () => {
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
  }, [preview]);
  useEffect(() => () => {
    if (cropUrl?.startsWith("blob:")) URL.revokeObjectURL(cropUrl);
  }, [cropUrl]);
  useEffect(() => {
    if (!pendingFile) return undefined;
    const originalOverflow = document.body.style.overflow;
    const originalOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.overscrollBehavior = originalOverscroll;
    };
  }, [pendingFile]);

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
    setImageAspect(1);
    setImageSize({ width: 1, height: 1 });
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
    if (!event.isPrimary || event.button > 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: x,
      startY: y,
    };
  };

  const moveDrag = (event) => {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    event.preventDefault();
    const width = event.currentTarget.clientWidth || cropViewport.current?.clientWidth;
    const height = event.currentTarget.clientHeight || cropViewport.current?.clientHeight;
    if (!width || !height) return;
    const frame = getProfileCropFrame(imageAspect, 1, zoom);
    const next = moveProfileCrop(
      { x: drag.current.startX, y: drag.current.startY },
      ((event.clientX - drag.current.pointerX) / width) * 100,
      ((event.clientY - drag.current.pointerY) / height) * 100,
      frame
    );
    setX(next.x);
    setY(next.y);
  };

  const endDrag = (event) => {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    drag.current = null;
  };

  const changeZoom = (nextZoom) => {
    drag.current = null;
    const next = zoomProfileCrop(
      { x, y, zoom },
      nextZoom,
      imageSize.width,
      imageSize.height
    );
    setZoom(next.zoom);
    setX(next.x);
    setY(next.y);
  };

  const cropFrame = getProfileCropFrame(imageAspect, 1, zoom);
  const shownImage = preview || resolvedImageUrl;
  const frameRadius = shape === "square" ? 16 : "50%";
  return (
    <div className="text-center">
      <div
        style={{
          width: size,
          height: size,
          margin: "0 auto 12px",
          borderRadius: frameRadius,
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
            alt={`${label} ${imageType}`}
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
          {busy ? "Saving…" : shownImage ? `Change ${imageType}` : `Add ${imageType}`}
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
        Large {imageType}s are automatically resized and compressed after you choose the crop.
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
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 520,
              maxHeight: "calc(100dvh - 32px)",
              overflowY: "auto",
              overscrollBehavior: "contain",
              background: "#fff",
              borderRadius: 18,
              padding: 20,
            }}
          >
            <h3 className="h5 mb-3">Choose the crop</h3>
            <div
              ref={cropViewport}
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onLostPointerCapture={() => { drag.current = null; }}
              style={{
                width: "min(100%, 420px, calc(100dvh - 245px))",
                aspectRatio: "1 / 1",
                margin: "0 auto 18px",
                overflow: "hidden",
                border: "3px solid #b300ff",
                background: "#111827",
                position: "relative",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
                WebkitUserSelect: "none",
                WebkitTouchCallout: "none",
                overscrollBehavior: "contain",
              }}
            >
              <img
                src={cropUrl}
                alt="Crop preview"
                draggable="false"
                onLoad={(event) => {
                  const { naturalWidth, naturalHeight } = event.currentTarget;
                  if (naturalWidth && naturalHeight) {
                    setImageAspect(naturalWidth / naturalHeight);
                    setImageSize({ width: naturalWidth, height: naturalHeight });
                  }
                }}
                style={{
                  position: "absolute",
                  width: `${cropFrame.width}%`,
                  height: `${cropFrame.height}%`,
                  maxWidth: "none",
                  left: `${-((cropFrame.width - 100) * x) / 100}%`,
                  top: `${-((cropFrame.height - 100) * y) / 100}%`,
                  transform: "translateZ(0)",
                  pointerEvents: "none",
                }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    shape === "circle"
                      ? "radial-gradient(circle at center, transparent 0 69.5%, rgba(15,23,42,0.58) 70%)"
                      : "rgba(15,23,42,0.18)",
                  pointerEvents: "none",
                }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 2,
                  borderRadius: shape === "circle" ? "50%" : 14,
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
              onChange={(event) => changeZoom(Number(event.target.value))}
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
