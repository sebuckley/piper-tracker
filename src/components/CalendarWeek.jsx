import { useMemo } from "react";
import {
  DAYS,
  getDateKey,
  getThemeType,
} from "../utils/dates";
import CalendarDay from "./CalendarDay";
import { getDisplayAllDayEvents } from "../utils/calendarEvents";

export default function CalendarWeek({
  events = [],
  selectedDate,
  onDateChange,
  selectedDateCategories = [],
  onAdd,
  onEdit,
  getEditableItems = () => [],
}) {

const weekDates = useMemo(() => {

  const day =
    selectedDate.getDay() === 0
      ? 7
      : selectedDate.getDay();

  const monday =
    new Date(selectedDate);

  monday.setHours(
    0,
    0,
    0,
    0
  );

  monday.setDate(
    selectedDate.getDate()
    - day
    + 1
  );

  return DAYS.map(
    (name, index) => {

      const date =
        new Date(monday);

      date.setDate(
        monday.getDate()
        + index
      );

      return {
        name,
        date,
      };

    }
  );

}, [selectedDate]);

  const groupedDays =
    useMemo(() => {
      const result = {};

      weekDates.forEach(
        (day) => {
          const dayEvents =
            events.filter(
              (event) => {
                const eventKey =
                  getDateKey(
                    event?.date
                  );

                const dayKey =
                  getDateKey(
                    day.date
                  );

                return (
                  eventKey &&
                  dayKey &&
                  eventKey ===
                    dayKey
                );
              }
            );

          const allDayEvents =
            dayEvents.filter(
              (event) =>
                event.isAllDay
            );

          const activityEvents =
            dayEvents
              .filter(
                (event) =>
                  !event.isAllDay
              )
              .sort(
                (a, b) => {
                  if (
                    !a.time &&
                    !b.time
                  ) {
                    return 0;
                  }

                  if (!a.time) {
                    return -1;
                  }

                  if (!b.time) {
                    return 1;
                  }

                  const [
                    aH,
                    aM,
                  ] = a.time
                    .split(":")
                    .map(
                      Number
                    );

                  const [
                    bH,
                    bM,
                  ] = b.time
                    .split(":")
                    .map(
                      Number
                    );

                  return (
                    aH * 60 +
                    aM -
                    (bH *
                      60 +
                      bM)
                  );
                }
              );

          const sortedDayEvents =
            getDisplayAllDayEvents(allDayEvents, selectedDateCategories);

          const primaryDayEvent =
            sortedDayEvents.find((event) =>
              getThemeType(event, selectedDateCategories) === "holiday" ||
              (event.source === "custom" && ["holiday", "weekendAway"].includes(event.originalEventType))
            ) || sortedDayEvents[0] ||
            null;

          result[day.name] = {
            ...day,
            dateKey: getDateKey(day.date),
            dayEvents,

            items:
              activityEvents,

            allDayEvents:
              sortedDayEvents,

            primaryDayEvent,

            themeType:
              primaryDayEvent
                ? getThemeType(
                    primaryDayEvent,
                    selectedDateCategories
                  )
                : "default",

            hasHighlight:
              sortedDayEvents.length >
              0,
          };
        }
      );

      return result;
    }, [events, weekDates, selectedDateCategories]);

  return (
    <div>
<div className="d-flex justify-content-between align-items-center mb-3">

  <button
    type="button"
    className="btn app-btn-secondary"
    onClick={() => {

      const previousWeek =
        new Date(selectedDate);

      previousWeek.setDate(
        previousWeek.getDate() - 7
      );

      const day =
        previousWeek.getDay() === 0
          ? 7
          : previousWeek.getDay();

      previousWeek.setDate(
        previousWeek.getDate()
        - day
        + 1
      );

      onDateChange(
        previousWeek
      );

    }}
  >
    ← Previous Week
  </button>

  <div
    style={{
      color: "#1f2a44",
      fontWeight: 700,
      textAlign: "center",
    }}
  >
    {weekDates[0].date.toLocaleDateString(
      "en-GB",
      {
        day: "numeric",
        month: "short",
      }
    )}

    {" - "}

    {weekDates[6].date.toLocaleDateString(
      "en-GB",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
      }
    )}
  </div>

  <button
    type="button"
    className="btn app-btn-secondary"
    onClick={() => {

      const nextWeek =
        new Date(selectedDate);

      nextWeek.setDate(
        nextWeek.getDate() + 7
      );

      const day =
        nextWeek.getDay() === 0
          ? 7
          : nextWeek.getDay();

      nextWeek.setDate(
        nextWeek.getDate()
        - day
        + 1
      );

      onDateChange(
        nextWeek
      );

    }}
  >
    Next Week →
  </button>

</div>

      <div className="calendar-grid">
        {DAYS.map(
          (dayName) => {
            const day =
              groupedDays[
                dayName
              ];

            if (!day) {
              return null;
            }

            return (
              <CalendarDay
                key={
                  dayName
                }
                day={day}
                themeType={
                  day.themeType
                }
                primaryEvent={
                  day.primaryDayEvent
                }
                onDateChange={onDateChange}
                selectedDateCategories={selectedDateCategories}
                onAdd={onAdd}
                onEdit={onEdit}
                editableItems={getEditableItems(day.date)}
              />
            );
          }
        )}
      </div>
    </div>
  );
}