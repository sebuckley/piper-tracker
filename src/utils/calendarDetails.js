import { getDateKey, normaliseDate } from "./dates";
import { CHILD_EVENT_TYPES, EVENT_TYPES } from "../data/eventTypes";

export function calendarDateKey(value) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = normaliseDate(value);
  return date ? getDateKey(date) : "";
}

export function clampCalendarDate(value, start, end) {
  if (!value) return value;
  if (start && value < start) return start;
  if (end && value > end) return end;
  return value;
}

export function flightDetails(item) {
  const departure = item.departureDateTime || "";
  const arrival = item.arrivalDateTime || "";
  return {
    airline: item.airline || item.name || item.label || "Flight",
    route: [item.departureAirport, item.arrivalAirport].filter(Boolean).join(" → "),
    time: [departure.slice(11, 16) || item.time, arrival.slice(11, 16) || item.flightArrivalTime].filter(Boolean).join(" - "),
  };
}

export function getCalendarTypeIcon(event) {
  const type = event.type || event.originalEventType || event.eventType;
  if (type === "sport") return "🏅";
  return CHILD_EVENT_TYPES.find((entry) => entry.value === type)?.icon ||
    EVENT_TYPES.find((entry) => entry.value === type)?.icon;
}

export function getCruiseDayEvents(events, dateKey) {
  return events.filter((event) => {
    const day = event.cruiseDays?.[dateKey];
    return event.source === "custom" && event.isCruise && (day?.isSeaDay || day?.port?.trim());
  });
}

export function holidayRanges(events) {
  const ranges = new Map();
  for (const event of events) {
    if (!["custom", "imported"].includes(event.source) || !event.originalEventId) continue;
    const categories = [event.category, ...(event.categories || [])];
    const family = event.source === "custom" &&
      [event.originalEventType, ...categories].some((value) => ["holiday", "weekendAway"].includes(value));
    const school = event.source === "imported" && categories.includes("schoolHoliday") &&
      (event.inferred || /\b(?:holiday|half[\s-]*term|school (?:break|closed))\b/i.test(event.name || ""));
    if (!family && !school) continue;
    const startDate = calendarDateKey(event.originalStartDate);
    const endDate = calendarDateKey(event.lastEventDate);
    if (!startDate || !endDate) continue;
    const key = JSON.stringify([event.source, event.sourceId || "", event.originalEventId]);
    ranges.set(key, {
      key, id: event.originalEventId, source: event.source,
      sourceId: event.sourceId || "", name: event.name,
      startDate, endDate, family,
    });
  }
  return [...ranges.values()];
}

export function holidaysForDate(ranges, date) {
  const matching = ranges.filter((range) => range.startDate <= date && date <= range.endDate);
  const family = matching.filter((range) => range.family);
  return family.length ? family : matching;
}
