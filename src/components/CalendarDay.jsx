import { DAY_THEMES, getThemeType } from "../utils/dates";
import { flightDetails, getCalendarTypeIcon, getCruiseDayEvents } from "../utils/calendarDetails";
import CalendarDayActions from "./CalendarDayActions";
import { CalendarEventIcon, CalendarItemEdit, CruiseDayDetails } from "./CalendarEventDetails";

export default function CalendarDay({
  day,
  primaryEvent = null,
  onDateChange,
  selectedDateCategories = [],
  onAdd,
  onEdit,
  editableItems = [],
}) {
  const theme = DAY_THEMES[primaryEvent ? getThemeType(primaryEvent, selectedDateCategories) : "default"] || DAY_THEMES.default;
  const summaryEvent = primaryEvent || day.items[0];
  const summaryType = summaryEvent?.type || summaryEvent?.originalEventType;
  const summaryIcon = summaryEvent ? getCalendarTypeIcon(summaryEvent) || theme.icon : theme.icon;
  const summaryName = summaryEvent?.sportName || summaryEvent?.name;
  const location = summaryEvent?.location || summaryEvent?.destination ||
    (summaryType === "flight" ? flightDetails(summaryEvent).route : "");
  const cruiseDays = getCruiseDayEvents(day.dayEvents || [], day.dateKey);
  const mainCruise = cruiseDays.find((event) => event.id === primaryEvent?.id) || cruiseDays[0];
  const otherCruises = cruiseDays.filter((event) => event !== mainCruise);

  return (
    <div
      className="calendar-week-day"
      onClick={() => onDateChange?.(new Date(day.date))}
      style={{ background: theme.background, border: `2px solid ${theme.border}` }}
    >
      <div className="calendar-week-day-header" style={{ background: theme.header }}>
        <div style={{ fontWeight: 700 }}>{day.name}</div>
        <div style={{ opacity: 0.8, fontSize: 14 }}>
          {day.date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
        </div>
      </div>
      <div className="calendar-week-summary">
        <div className="calendar-week-summary-actions">
          <CalendarDayActions date={day.date} onAdd={onAdd} />
        </div>
        <div className="calendar-week-icon-area">
          {summaryEvent && <div className="calendar-week-icon"><CalendarEventIcon event={summaryEvent} fallback={summaryIcon} size="60px" /></div>}
        </div>
        <div className="calendar-week-title-area" style={{ color: theme.text }}>
          {summaryEvent && <span className="calendar-week-title" title={summaryName}>{summaryName}</span>}
        </div>
        <div className="calendar-week-summary-edit">
          {summaryEvent && <CalendarItemEdit event={summaryEvent} date={day.date} editableItems={editableItems} onEdit={onEdit} />}
        </div>
        <div className="calendar-week-location-area">
          {location && <div className="calendar-week-location" title={location} style={{ color: theme.text }}>{location}</div>}
          {mainCruise && <CruiseDayDetails events={[mainCruise]} dateKey={day.dateKey} showEdit={false} />}
        </div>
      </div>
      <div className="calendar-week-activities">
        <CruiseDayDetails events={otherCruises} dateKey={day.dateKey} showEdit={false} />
        {day.items.length === 0 ? (
          <div className="calendar-week-empty">No activities</div>
        ) : day.items.map((item, index) => {
          const type = item.type || item.originalEventType;
          const icon = getCalendarTypeIcon(item);
          const time = type === "flight" ? flightDetails(item).time : item.time;
          return (
            <div key={item.id || `${item.name}-${index}`} className="calendar-week-activity"
              style={{ borderLeftColor: item.colour || "#b300ff" }}>
<div
  className="calendar-week-activity-heading"
  style={{
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "2px",
  }}
>
  <CalendarEventIcon event={item} fallback={icon} size="30px" />

  <div
    title={item.sportName || item.name}
    style={{
      textAlign: "center",
      fontSize: "0.75rem",
      lineHeight: "1.1",
      fontWeight: 600,

      display: "-webkit-box",
      WebkitLineClamp: 2,
      WebkitBoxOrient: "vertical",

      overflow: "hidden",
      textOverflow: "ellipsis",

      maxHeight: "2.2em",
      wordBreak: "break-word",
    }}
  >
    {item.sportName || item.name}
  </div>

  <CalendarItemEdit
    event={item}
    date={day.date}
    editableItems={editableItems}
    onEdit={onEdit}
  />
</div>
              {time && <div className="calendar-week-activity-time" style={{ color: item.colour || "#b300ff" }}>{time}</div>}
              {item.estimated && <small>Estimated past session</small>}
              {item.attendance && <div>
                {item.attendance.status === "attended" ? "Attended" : "Unable to attend"}
                {item.attendance.reason && <div>Reason: {item.attendance.reason}</div>}
              </div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
