import { useState } from "react";
import { useAppStore } from "../../store/useAppStore";

export default function RewardRequestToggle({
  childId,
  compact = false,
}) {
  const child = useAppStore(
    (state) => state.children?.find((item) => item.id === childId)
  );
  const activeChild = useAppStore((state) => state.activeChild);
  const isViewer = useAppStore((state) => state.isViewer());
  const updateChild = useAppStore((state) => state.updateChild);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const enabled = child?.allowRewardRequests !== false;

  if (!child) return null;

  const toggle = async (event) => {
    if (isViewer || saving) return;
    setSaving(true);
    setError("");
    try {
      await updateChild(childId, {
        allowRewardRequests: event.target.checked,
      });
    } catch (toggleError) {
      setError(
        toggleError instanceof Error
          ? toggleError.message
          : "Could not update reward requests."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={compact ? "mb-3" : "p-3 mb-3"}
      style={compact ? {} : {
        background: "#f8f9ff",
        border: "1px solid #e5d6ff",
        borderRadius: 12,
      }}
    >
      <div className="form-check form-switch">
        <input
          className="form-check-input"
          type="checkbox"
          id={`allow-reward-requests-${childId}`}
          checked={enabled}
          disabled={isViewer || saving}
          onChange={toggle}
        />
        <label
          className="form-check-label fw-semibold"
          htmlFor={`allow-reward-requests-${childId}`}
        >
          Allow Reward Requests
        </label>
      </div>
      <div className="small text-muted mt-1">
        {enabled
          ? "Children can request affordable rewards."
          : "Requests are paused; Stars and pending requests are unchanged."}
        {!compact && childId === activeChild && (
          <span> This setting applies to the active child.</span>
        )}
      </div>
      {error && <div className="small text-danger mt-1">{error}</div>}
    </div>
  );
}
