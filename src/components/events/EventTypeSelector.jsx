import { EVENT_TYPES } from "../../data/eventTypes";

export default function EventTypeSelector({
  value,
  onChange,
}) {
  return (
    <div>
      <label>
        Event Type
      </label>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          marginTop: 10,
        }}
      >
        {EVENT_TYPES.map(
          (type) => (
            <button
              key={type.value}
              type="button"
              aria-pressed={value === type.value}
              onClick={() =>
                onChange(
                  type.value
                )
              }
              className={
                value ===
                type.value
                  ? "btn app-btn-primary"
                  : "btn app-btn-secondary"
              }
            >
              {type.icon}{" "}
              {type.label}
            </button>
          )
        )}
      </div>
    </div>
  );
}