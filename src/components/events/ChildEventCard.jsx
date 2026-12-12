import { useEffect, useRef } from "react";
import FlightFields from "./FlightFields";
import { clampCalendarDate } from "../../utils/calendarDetails";

export default function ChildEventCard({
  child,
  onUpdate,
  onRemove,
  minDate,
  maxDate,
  selected = false,
}) {
  const cardRef = useRef(null);
  useEffect(() => {
    if (selected) cardRef.current?.scrollIntoView({ block: "center" });
  }, [selected]);
  const update = (
    field,
    value
  ) => {
    onUpdate(
      child.id,
      field,
      value
    );
  };

  return (
    <div
      ref={cardRef}
      style={{
        border: selected ? "2px solid #b300ff" : "1px solid #e5e7eb",
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        background: "#fafafa",
      }}
    >
      <div
        className="d-flex justify-content-between align-items-center mb-3"
      >
        <strong>
          {child.icon}{" "}
          {child.label}
        </strong>

        <button
          type="button"
          className="btn btn-sm btn-outline-danger"
          onClick={() =>
            onRemove(
              child.id
            )
          }
        >
          Remove
        </button>
      </div>

      <div className="row g-3">
        <div className="col-md-6">
          <label>
            Name
          </label>

          <input
            className="form-control"
            value={
              child.name
            }
            onChange={(
              e
            ) =>
              update(
                "name",
                e.target
                  .value
              )
            }
          />
        </div>

        {child.type !== "flight" && <div className="col-md-3">
          <label>
            Date (required)
          </label>

          <input
            type="date"
            required
            className="form-control"
            min={minDate}
            max={maxDate}
            value={
              child.date
            }
            onChange={(
              e
            ) =>
              (() => {
                const date = clampCalendarDate(e.target.value, minDate, maxDate);
                update("date", date);
                if (child.departureDateTime && date) update("departureDateTime", `${date}${child.departureDateTime.slice(10)}`);
              })()
            }
          />
        </div>}

        {child.type === "flight" && (
          <div className="col-12">
            <FlightFields flight={child} minDate={minDate} maxDate={maxDate} updateField={(field, value) => {
              const adjusted = value && field.endsWith("DateTime")
                ? `${clampCalendarDate(value.slice(0, 10), minDate, maxDate)}${value.slice(10)}`
                : field === "flightDepartureDate" || field === "flightArrivalDate"
                ? clampCalendarDate(value, minDate, maxDate)
                : value;
              update(field, adjusted);
              if (field === "flightDepartureDate") update("date", adjusted);
              if (field === "flightDepartureTime") update("time", adjusted);
              if (field === "departureDateTime" && adjusted) {
                update("date", adjusted.slice(0, 10));
                update("time", adjusted.slice(11, 16));
              }
            }} />
          </div>
        )}

        {child.type !== "flight" && <div className="col-md-3">
          <label>
            Time
          </label>

          <input
            type="time"
            className="form-control"
            value={
              child.time
            }
            onChange={(
              e
            ) =>
              (() => {
                update("time", e.target.value);
                if (child.departureDateTime && e.target.value) update("departureDateTime", `${child.departureDateTime.slice(0, 11)}${e.target.value}`);
              })()
            }
          />
        </div>}

        <div className="col-12">
          <label>
            Notes
          </label>

          <textarea
            rows={2}
            className="form-control"
            value={
              child.description
            }
            onChange={(
              e
            ) =>
              update(
                "description",
                e.target
                  .value
              )
            }
          />
        </div>

        <div className="col-12">
          <label htmlFor={`child-countdown-${child.id}`} className="form-label">Countdown visibility</label>
          <select id={`child-countdown-${child.id}`} className="form-select"
            value={child.countdownVisibility || "automatic"}
            onChange={(e) => update("countdownVisibility", e.target.value)}>
            <option value="automatic">Automatic (use the parent countdown)</option>
            <option value="show">Show in countdown</option>
            <option value="hide">Hide from countdown</option>
          </select>
        </div>
      </div>
    </div>
  );
}
