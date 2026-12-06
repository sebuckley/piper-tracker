export default function ToggleSwitch({
  checked = false,
  onChange,
  label,
  showLabel = true,
  onLabel = "On",
  offLabel = "Off",
  disabled = false,
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: showLabel ? "12px" : "0",
      }}
    >
      {label && showLabel && (
        <span
          style={{
            fontSize: "0.9rem",
            fontWeight: 600,
            color: "#1f2a44",
          }}
        >
          {label}
        </span>
      )}

      <label
        style={{
          position: "relative",
          display: "inline-block",
          width: "52px",
          height: "28px",
          margin: 0,
          cursor: disabled
            ? "not-allowed"
            : "pointer",
          opacity: disabled
            ? 0.6
            : 1,
        }}
      >
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) =>
            onChange?.(
              e.target.checked
            )
          }
          style={{
            opacity: 0,
            width: 0,
            height: 0,
            position: "absolute",
          }}
        />

        <span
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "999px",
            background: checked
              ? "#b300ff"
              : "#d1d5db",
            transition:
              "all 0.2s ease",
          }}
        >
          <span
            style={{
              position: "absolute",
              top: "3px",
              left: checked
                ? "25px"
                : "3px",
              width: "22px",
              height: "22px",
              borderRadius: "50%",
              background: "#fff",
              transition:
                "all 0.2s ease",
              boxShadow:
                "0 1px 3px rgba(0,0,0,0.2)",
            }}
          />
        </span>
      </label>

      <span
        style={{
          fontSize: "0.85rem",
          color: "#64748b",
          minWidth: "70px",
        }}
      >
        {checked
          ? showLabel ? onLabel : ""
          : showLabel ? offLabel : ""}
      </span>
    </div>
  );
}