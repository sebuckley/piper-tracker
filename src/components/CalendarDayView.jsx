import { useState } from "react";
import { getDateKey, getTheme } from "../utils/dates";
import { getDisplayAllDayEvents, getEventCountdownDays, showsCountdown } from "../utils/calendarEvents";
import { getCalendarTypeIcon } from "../utils/calendarDetails";
import CalendarDayActions from "./CalendarDayActions";
import { CalendarEventIcon, CalendarItemEdit, CruiseDayDetails, FlightDetails } from "./CalendarEventDetails";

const EVENTS_PER_PAGE = 3;

function getEventTime(event) {
  if (event.time) return event.time;
  if (event.startTime) return event.startTime;
  if (event.start) {
    const date = new Date(event.start);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    }
  }
  return "23:59";
}

function getCountdownLabel(event, today) {
  const daysUntil = getEventCountdownDays(event, today);
  if (event.sportName || !showsCountdown(event, today, true) ||
      daysUntil == null || daysUntil < 0) return null;
  return daysUntil === 0 ? "Today" : `${daysUntil} ${daysUntil === 1 ? "day" : "days"} remaining`;
}

function DayEventPager({ events, cruiseEvents, selectedDateCategories, today, date, editableItems, onEdit }) {
  const [page, setPage] = useState(0);
  const pageCount = Math.ceil(events.length / EVENTS_PER_PAGE);
  const currentPage = Math.min(page, Math.max(pageCount - 1, 0));
  const firstIndex = currentPage * EVENTS_PER_PAGE;
  const visibleEvents = events.slice(firstIndex, firstIndex + EVENTS_PER_PAGE);
  const allDayEvents = visibleEvents.filter((event) => event.isAllDay);
  const timedEvents = visibleEvents.filter((event) => !event.isAllDay);
  const hasContent =
  allDayEvents.length > 0 ||
  timedEvents.length > 0 ||
  cruiseEvents.length > 0;

  const renderEvent = (event, index) => {
    const theme = getTheme(event, selectedDateCategories);
    const isSport = !!event.sportName;
    const colour = isSport ? event.colour || theme.header : theme.header;
    const isFlight = (event.type || event.originalEventType) === "flight";
    const icon = getCalendarTypeIcon(event) || (event.isAllDay ? theme.icon : null);
    const editAction = <CalendarItemEdit event={event} date={date} editableItems={editableItems} onEdit={onEdit} colour={"white"}/>;
    return event.isAllDay ? (
<div
  key={event.id || index}
  className="calendar-event-card"
  style={{
    background: theme.header,
    color: "#fff",
    borderRadius: "12px",
    padding: "8px",
    fontWeight: 700,
  }}
>
  <div
    style={{
      display: "grid",
      gridTemplateColumns: "40px 1fr 40px",
      gap: "8px",
      alignItems: "center",
      width: "100%",
    }}
  >
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <CalendarEventIcon event={event} fallback={icon} size="40px" />
    </div>

    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        minWidth: 0,
      }}
    >
      <span
        style={{
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          width: "100%",
        }}
      >
        {event.name}
      </span>

      <span
        style={{
          fontSize: "0.85rem",
          opacity: 0.9,
        }}
      >
        All Day
      </span>
    </div>

    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",

      }}
    >
      {editAction}
    </div>
  </div>
</div>
    ) : (
      <div
        key={event.id || index}
        className="calendar-event-card"
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#fff",
          border: "1px solid #e5e7eb",
          borderLeft: `4px solid ${colour}`,
          borderRadius: "12px",
          boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
          overflowWrap: "anywhere",
        }}
      >
        <div className="calendar-day-card-heading" style={{ fontWeight: 700, color: "#1f2a44", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
          <div style={{ fontSize: "28px", lineHeight: 1 }}>
            <CalendarEventIcon event={event} fallback={icon} size="30px" />
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", width: "100%" }}>
            <span>{isSport ? event.sportName : event.name}</span>
            {editAction}
          </div>
        </div>
        {isFlight ? <FlightDetails event={event} /> : (
          <div style={{ fontWeight: 700, color: colour }}>
            {event.source === "timeline" && !event.time ? "Time not set" : getEventTime(event)}
          </div>
        )}
        {isSport && <div style={{ color: "#64748b" }}>{event.clubName}</div>}
        {isSport && event.estimated && <small>Past session estimated from current schedule</small>}
        {isSport && event.attendance && (
          <div>
            {event.attendance.status === "attended" ? "Attended" : "Unable to attend"}
            {event.attendance.reason && <div>Reason: {event.attendance.reason}</div>}
          </div>
        )}
        {!isSport && event.description && (
          <div style={{ color: "#64748b", marginTop: "4px", overflowWrap: "anywhere" }}>{event.description}</div>
        )}
        {!!event.categories?.length && (
          <small style={{ color: "#94a3b8", display: "block", marginTop: "4px" }}>
            {event.categories.join(" • ")}
          </small>
        )}
      </div>
    );
  };

return (
  <div className="calendar-day-content"
style={{
  minHeight: "470px",
  maxHeight: "470px",
  overflow: "hidden",
}}
  >
    <div
      aria-live="polite"
      className="calendar-event-rows"
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        justifyContent: "center",
  
      }}
    >
      {allDayEvents.length > 0 && (
        <div className="calendar-all-day-section">
          <div
            className={`calendar-event-grid calendar-all-day-grid${
              allDayEvents.length === 1
                ? " calendar-all-day-grid--single"
                : ""
            }`}
            style={{
              "--calendar-columns": allDayEvents.length,
            }}
          >
            {allDayEvents.map(renderEvent)}
          </div>
        </div>
      )}

      {cruiseEvents.length > 0 && (
        <div className="calendar-cruise-section">
          <CruiseDayDetails
            events={cruiseEvents}
            dateKey={getDateKey(date)}
            date={date}
            editableItems={editableItems}
            onEdit={onEdit}
          />
        </div>
      )}

      <div
        className="calendar-activities-section"
  style={{
    height: "220px",
    overflow: "hidden",
  }}
      >
        {timedEvents.length > 0 && (
          <div className="calendar-event-grid calendar-timed-grid">
            {timedEvents.map(renderEvent)}
          </div>
        )}

        {!events.length && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              gap: "16px",
              minHeight: "220px",
            }}
          >
            <div
              style={{
                fontSize: "48px",
                lineHeight: 1,
              }}
            >
              📅
            </div>

            <div>
              <div
                style={{
                  fontWeight: 700,
                  color: "#1f2a44",
                  fontSize: "1rem",
                }}
              >
                Nothing planned today
              </div>

              <div
                style={{
                  color: "#64748b",
                  marginTop: "4px",
                }}
              >
                Enjoy the free time or add something new.
              </div>
            </div>

            <button
              type="button"
              className="btn app-btn-primary"
              onClick={() => onAdd?.(date)}
            >
              + Add Event
            </button>
          </div>
        )}
      </div>
    </div>

    <div className="calendar-countdowns-section">
      {visibleEvents.map((event, index) => {
        const label = getCountdownLabel(event, today);

        return (
          label && (
            <div
              key={index}
              style={{
                color: getTheme(
                  event,
                  selectedDateCategories
                ).header,
                fontWeight: 600,
              }}
            >
              {event.name}: <span>{label}</span>
            </div>
          )
        );
      })}
    </div>

    <div className="calendar-pagination-section">
      {pageCount > 1 && (
        <nav
          aria-label="Day events"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <button
            type="button"
            className="btn btn-sm app-btn-secondary"
            aria-label="Previous events"
            disabled={currentPage === 0}
            onClick={() =>
              setPage(currentPage - 1)
            }
          >
            Previous
          </button>

          <span aria-live="polite">
            {firstIndex + 1}
            {visibleEvents.length > 1 &&
              `–${firstIndex + visibleEvents.length}`}{" "}
            of {events.length}
          </span>

          <button
            type="button"
            className="btn btn-sm app-btn-secondary"
            aria-label="Next events"
            disabled={
              currentPage === pageCount - 1
            }
            onClick={() =>
              setPage(currentPage + 1)
            }
          >
            Next
          </button>
        </nav>
      )}
    </div>
  </div>
);
}

export default function CalendarToday({
  events = [],
  title,
  selectedDate,
  onDateChange,
  selectedDateCategories = [],
  today = new Date(),
  onAdd,
  onEdit,
  editableItems = [],
}) {
  const selectedDateKey = getDateKey(selectedDate);
  const todaysEvents = events.filter((event) => getDateKey(event.date) === selectedDateKey);
  const allDayEvents = getDisplayAllDayEvents(
    todaysEvents.filter((event) => event.isAllDay),
    selectedDateCategories
  );
  const timedEvents = todaysEvents
    .filter((event) => !event.isAllDay)
    .sort((a, b) => {
      const [aH, aM] = getEventTime(a).split(":").map(Number);
      const [bH, bM] = getEventTime(b).split(":").map(Number);
      return aH * 60 + aM - (bH * 60 + bM);
    });
  const theme = allDayEvents[0] ? getTheme(allDayEvents[0], selectedDateCategories) : null;

  const changeDay = (offset) => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + offset);
    onDateChange(next);
  };

  return (
    <div
      style={{
        background: theme?.background || "#fff",
        border: `2px solid ${theme?.border || "#e5e7eb"}`,
        borderRadius: "16px",
        padding: "16px",
        marginBottom: "24px",
        minHeight: "300px",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
        <button type="button" className="btn btn-sm app-btn-secondary" aria-label="Previous day" onClick={() => changeDay(-1)}>← Previous</button>
        <button type="button" className="btn btn-sm app-btn-primary" onClick={() => {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          onDateChange(today);
        }}>Today</button>
        <button type="button" className="btn btn-sm app-btn-secondary" aria-label="Next day" onClick={() => changeDay(1)}>Next →</button>
      </div>

      <div style={{ color: "#b300ff", fontSize: "0.85rem", fontWeight: 700, textTransform: "uppercase", textAlign: "center" }}>
        Selected Day
      </div>
      <h4 style={{ color: "#1f2a44", fontSize: "1.1rem", margin: "4px 0 12px", textAlign: "center" }}>
        {selectedDate.toLocaleDateString("en-GB", {
          weekday: "long", day: "numeric", month: "long", year: "numeric",
        })}
      </h4>

      <CalendarDayActions date={selectedDate} onAdd={onAdd} />
      <DayEventPager
        key={selectedDateKey}
        events={[...allDayEvents, ...timedEvents]}
        cruiseEvents={todaysEvents}
        selectedDateCategories={selectedDateCategories}
        today={today}
        date={selectedDate}
        editableItems={editableItems}
        onEdit={onEdit}
      />
    </div>
  );
}
