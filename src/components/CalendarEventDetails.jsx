import { flightDetails, getCruiseDayEvents } from "../utils/calendarDetails";
import CogIcon from "./reusable/icons/cog";
import ClubLogo from "./ClubLogo";

export function CalendarEventIcon({ event, fallback, size="40px" }) {
  if (event.clubLogo || event.clubIcon) {
    const numericSize = Number.parseInt(size, 10) || 40;
    return (
      <ClubLogo
        reference={event.clubLogo}
        icon={event.clubIcon}
        name={event.clubName}
        size={numericSize}
      />
    );
  }
  const icon = event.image || event.icon || fallback;
  if (!icon) return null;
  return typeof icon === "string" && (icon.startsWith("./") || icon.startsWith("http"))
    ? <img className="calendar-event-icon" src={icon} alt="" style={{ width: size, height: size, borderRadius: "10px" }} />
    : <span aria-hidden="true" style={{ fontSize: size }}>{icon}</span>;
}

export function CalendarItemEdit({ event, date, editableItems, onEdit, colour }) {
  const item = editableItems?.find((candidate) => candidate.key === event.id);
  if (!item || !onEdit) return null;
  return (
    <button type="button" className="card-action" aria-label={`Edit ${item.label}`} title="Edit event"
      onClick={(click) => { click.stopPropagation(); onEdit(date, [item]); }}>
      <CogIcon size={16} color={colour || "currentColor"} />
    </button>
  );
}

export function CruiseDayDetails({ events, dateKey, date, editableItems, onEdit, showEdit = true }) {
  return getCruiseDayEvents(events, dateKey).map((event) => {
    const day = event.cruiseDays[dateKey];
    const icon = day.isSeaDay ? "🌊" : "📍";
    const label = day.isSeaDay ? "At Sea" : day.port;
    return (
      <div key={event.id} className="calendar-item-heading calendar-cruise-detail">
        {showEdit ? <span title={`${icon} ${label}`}>{icon} {label}</span> : (
          <span className="calendar-cruise-label" title={label}>
            <span className="calendar-cruise-icon" aria-hidden="true">{icon}</span><span>{label}</span>
          </span>
        )}
        {showEdit && <CalendarItemEdit event={event} date={date} editableItems={editableItems} onEdit={onEdit} />}
      </div>
    );
  });
}

export function FlightDetails({ event }) {
  if ((event.type || event.originalEventType) !== "flight") return null;
  const details = flightDetails(event);
  return (
    <div>
      <div>✈️ {details.airline}{event.flightNumber ? ` ${event.flightNumber}` : ""}</div>
      {details.route && <div>{details.route}</div>}
      {details.time && <div>{details.time}</div>}
    </div>
  );
}
