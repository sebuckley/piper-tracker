import { useState } from "react";
import { getDateKey, getTheme } from "../utils/dates";
import { getDisplayAllDayEvents, getEventCountdownDays } from "../utils/calendarEvents";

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

function DayEventPager({ events, selectedDateCategories, today }) {
  const [page, setPage] = useState(0);
  const pageCount = Math.ceil(events.length / EVENTS_PER_PAGE);
  const currentPage = Math.min(page, Math.max(pageCount - 1, 0));
  const firstIndex = currentPage * EVENTS_PER_PAGE;
  const visibleEvents = events.slice(firstIndex, firstIndex + EVENTS_PER_PAGE);

  if (!events.length) {
    return <p style={{ margin: 0, color: "#64748b" }}>No activities or events scheduled.</p>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}>
      <div aria-live="polite" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px", alignItems: "stretch" }}>
        {visibleEvents.map((event, index) => {
          const theme = getTheme(event, selectedDateCategories);
          const isSport = !!event.sportName;
          const daysUntil = getEventCountdownDays(event, today);
          const countdownLabel = !isSport && (event.visibility?.countdowns || event.numberOfDaysUntil != null) &&
            daysUntil != null && daysUntil >= 0
            ? daysUntil === 0 ? "Today" : `${daysUntil} ${daysUntil === 1 ? "day" : "days"} remaining`
            : null;
          return event.isAllDay ? (
          <div
            key={index}
            style={{
              background: theme.header,
              color: "#fff",
              padding: "10px 12px",
              borderRadius: "12px",
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              fontWeight: 700,
            }}
          >
            <span style={{ overflowWrap: "anywhere", minWidth: 0 }}>{theme.icon && <span style={{ marginRight: "8px" }}>{theme.icon}</span>}{event.name}</span>
            <span style={{ fontSize: "0.85rem" }}>All Day</span>
            {countdownLabel && <span style={{ fontSize: "0.85rem" }}>{countdownLabel}</span>}
          </div>
        ) : (
          <div
            key={index}
            style={{
              background: "#fff",
              border: "1px solid #e5e7eb",
              borderLeft: `4px solid ${theme.header}`,
              borderRadius: "12px",
              padding: "10px 12px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
              overflowWrap: "anywhere",
            }}
          >
            <div style={{ fontWeight: 700, color: theme.header }}>{getEventTime(event)}</div>
            <div style={{ fontWeight: 700, color: "#1f2a44" }}>{isSport ? event.sportName : event.name}</div>
            {isSport && <div style={{ color: "#64748b" }}>{event.clubName}</div>}
            {!isSport && event.description && (
              <div style={{ color: "#64748b", marginTop: "4px", overflowWrap: "anywhere" }}>{event.description}</div>
            )}
            {!!event.categories?.length && (
              <small style={{ color: "#94a3b8", display: "block", marginTop: "4px" }}>
                {event.categories.join(" • ")}
              </small>
            )}
            {countdownLabel && (
              <div style={{ color: theme.header, fontWeight: 600, marginTop: "4px" }}>
                {countdownLabel}
              </div>
            )}
          </div>
          );
        })}
      </div>
      {pageCount > 1 && (
        <nav aria-label="Day events" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginTop: "auto" }}>
          <button type="button" className="btn btn-sm btn-outline-secondary" aria-label="Previous events" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>
            Previous
          </button>
          <span aria-live="polite">
            {firstIndex + 1}{visibleEvents.length > 1 && `–${firstIndex + visibleEvents.length}`} of {events.length}
          </span>
          <button type="button" className="btn btn-sm btn-outline-secondary" aria-label="Next events" disabled={currentPage === pageCount - 1} onClick={() => setPage(currentPage + 1)}>
            Next
          </button>
        </nav>
      )}
    </div>
  );
}

export default function CalendarToday({
  events = [],
  selectedDate,
  onDateChange,
  selectedDateCategories = [],
  today = new Date()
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
        <button type="button" className="btn btn-sm btn-outline-secondary" aria-label="Previous day" onClick={() => changeDay(-1)}>← Previous</button>
        <button type="button" className="btn btn-sm" style={{ background: "#b300ff", color: "#fff" }} onClick={() => {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          onDateChange(today);
        }}>Today</button>
        <button type="button" className="btn btn-sm btn-outline-secondary" aria-label="Next day" onClick={() => changeDay(1)}>Next →</button>
      </div>

      <div style={{ color: "#b300ff", fontSize: "0.85rem", fontWeight: 700, textTransform: "uppercase" }}>
        Selected Day
      </div>
      <h4 style={{ color: "#1f2a44", fontSize: "1.1rem", margin: "4px 0 12px", textAlign: "center" }}>
        {selectedDate.toLocaleDateString("en-GB", {
          weekday: "long", day: "numeric", month: "long", year: "numeric",
        })}
      </h4>

      <DayEventPager
        key={selectedDateKey}
        events={[...allDayEvents, ...timedEvents]}
        selectedDateCategories={selectedDateCategories}
        today={today}
      />
    </div>
  );
}
