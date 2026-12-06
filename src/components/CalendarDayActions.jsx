import { getDateKey } from "../utils/dates";
import "../styles/calendarActions.css";

export default function CalendarDayActions({ date, onAdd }) {
  if (!onAdd) return null;
  const label = getDateKey(date);
  return (
    <div className="calendar-day-actions" onClick={(event) => event.stopPropagation()}>
      <button type="button" className="btn app-btn-primary calendar-add-action" aria-label={`Add event on ${label}`} onClick={() => onAdd(date)}>+</button>
    </div>
  );
}
