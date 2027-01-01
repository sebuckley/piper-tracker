import { useEffect, useId, useState } from "react";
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

  useEffect(() => () => {
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
  }, [preview]);

  const choose = async (file) => {
    setError("");
    const validation = validateProfileImage(file);
    if (validation) {
      setError(validation);
      return;
    }
    setBusy(true);
    try {
      const resized = await resizeProfileImage(file);
      const nextPreview = URL.createObjectURL(resized);
      setPreview(nextPreview);
      await onUpload(resized);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not save the image.");
    } finally {
      setBusy(false);
    }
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
        Large photos are automatically cropped to a square and compressed before upload.
      </div>
    </div>
  );
}
