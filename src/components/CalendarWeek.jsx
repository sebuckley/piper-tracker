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
  selectedDateCategories = []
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
            sortedDayEvents[0] ||
            null;

          const secondaryDayEvents =
            sortedDayEvents.slice(
              1
            );

          result[day.name] = {
            ...day,

            items:
              activityEvents,

            allDayEvents:
              sortedDayEvents,

            primaryDayEvent,

            secondaryDayEvents,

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
    className="btn"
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
    style={{
      border: "1px solid #d1d5db",
      borderRadius: "10px",
      background: "#fff",
      color: "#1f2a44",
      fontWeight: 600,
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
    className="btn"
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
    style={{
      border: "1px solid #d1d5db",
      borderRadius: "10px",
      background: "#fff",
      color: "#1f2a44",
      fontWeight: 600,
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
                secondaryEvents={
                  day.secondaryDayEvents
                }
                onDateChange={onDateChange}
                selectedDateCategories={selectedDateCategories}
              />
            );
          }
        )}
      </div>
    </div>
  );
}