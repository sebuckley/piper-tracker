// utils/calendarEvents.js

import {
  getDateKey,
  getDateString,
  getNumberOfDaysUntilDate,
  getTheme,
  getThemeType,
  getObservedHolidayName,
  normaliseDate,
  shouldDisplay,
  VISIBILITY,
} from "./dates";

export function getEventCountdownDays(event, today = new Date()) {
  const daysUntil = getNumberOfDaysUntilDate(event.originalStartDate || event.date, today);
  if (daysUntil == null || daysUntil >= 0) return daysUntil;
  const daysUntilEnd = getNumberOfDaysUntilDate(event.lastEventDate, today);
  return daysUntilEnd != null && daysUntilEnd >= 0 ? 0 : daysUntil;
}

export function showsCountdown(event, today = new Date(), allowLegacyLabel = false) {
  if (event.countdownVisibility === "show") return true;
  if (event.countdownVisibility === "hide") return false;
  if (event.parentEventId || event.holidayLink?.key) return false;

  const enabled = event.visibility?.countdowns === true ||
    (allowLegacyLabel && event.visibility?.countdowns == null && event.numberOfDaysUntil != null);
  if (!enabled) return false;

  const legacyWindows = {
    withinOneMonth: VISIBILITY.ONE_MONTH,
    withinThreeMonths: VISIBILITY.THREE_MONTHS,
    withinSixMonths: VISIBILITY.SIX_MONTHS,
    withinTwelveMonths: VISIBILITY.TWELVE_MONTHS,
  };
  const window = legacyWindows[event.visibilityWhen] || event.visibilityWhen;
  return shouldDisplay(getEventCountdownDays(event, today), window);
}

const SYSTEM_CLOSURES = [
  "24-12", // Christmas Eve
  "25-12", // Christmas Day
  "26-12", // Boxing Day
  "31-12", // New Year's Eve
  "01-01", // New Year's Day
];

const CLASH_CATEGORIES = [
  "birthday",
  "holiday",
  "trip",
  "schoolHoliday",
  "religiousHoliday",
  "event",
];

/*
 * NORMALISE ALL CALENDAR DATA
 * INTO A SINGLE EVENT MODEL
 */

function getDayMonth(date) {
  const d = new Date(date);

  return `${String(
    d.getDate()
  ).padStart(2, "0")}-${String(
    d.getMonth() + 1
  ).padStart(2, "0")}`;
}

function getNextOccurrence(dayName, referenceDate = new Date()) {
  const today = new Date(referenceDate);

  today.setHours(0, 0, 0, 0);

  const dayMap = {
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
    Sunday: 0,
  };

  const targetDay =
    dayMap[dayName];

  if (
    targetDay === undefined
  ) {
    return null;
  }

  let daysToAdd =
    targetDay -
    today.getDay();

  if (daysToAdd < 0) {
    daysToAdd += 7;
  }

  const next = new Date(today);

  next.setDate(
    next.getDate() +
      daysToAdd
  );

  return next;
}

function generateSportDates(
  sportEvent,
  weeks = 52,
  today = new Date()
) {
  const firstDate = getNextOccurrence(sportEvent.day, today);

  if (!firstDate) {
    return [];
  }

  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 90);
  while (firstDate > start) firstDate.setDate(firstDate.getDate() - 7);
  if (firstDate < start) firstDate.setDate(firstDate.getDate() + 7);
  const end = new Date(today);
  end.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() + weeks * 7);
  const results = [];
  for (let date = new Date(firstDate); date < end; date.setDate(date.getDate() + 7)) {
      const occurrenceDate = new Date(date);
      const sessionDate = getDateKey(occurrenceDate);
      const past = sessionDate < getDateKey(today);
      results.push({
        ...sportEvent,
        id: JSON.stringify(["sport", sportEvent.id, sessionDate]),
        sessionId: sportEvent.id,
        sessionDate,
        estimated: past,
        date: occurrenceDate,
        source: "sport",
        generated: true,
        recurring: true,
        recurrenceType: "weekly",
        eventType: "sport",
        name: sportEvent.sportName,
        isAllDay: false,
      });
  }
  return results;
}

function shouldSkipDate(
  date,
  bankHolidayKeys,
  clubClosures,
  session
) {
  const dateKey =
    getDateKey(date);

  if (
    bankHolidayKeys.has(
      dateKey
    )
  ) {
    return {
      skip: true,
      reason:
        "Bank Holiday",
    };
  }

  if (
    clubClosures.some((closure) =>
      closure.clubId === session.clubId &&
      closure.sportId === session.sportId &&
      closure.childId === session.childId &&
      closure.startDate <= dateKey && closure.endDate >= dateKey)
  ) {
    return {
      skip: true,
      reason:
        "Club Closure",
    };
  }

  if (
    SYSTEM_CLOSURES.includes(
      getDayMonth(date)
    )
  ) {
    return {
      skip: true,
      reason:
        "Seasonal Closure",
    };
  }

  return {
    skip: false,
  };
}

function createWarning(
  type,
  severity,
  message,
  extra = {}
) {
  return {
    id:
      `${type}-${Date.now()}-${Math.random()}`,

    type,

    severity,

    message,

    ...extra,
  };
}

function getMergePriority(event) {
  const categories =
    event?.categories || [];

  if (
    categories.includes(
      "christmas"
    )
  ) {
    return 1000;
  }

  if (
    categories.includes(
      "publicHoliday"
    )
  ) {
    return 900;
  }

  if (
    categories.includes(
      "religiousHoliday"
    )
  ) {
    return 800;
  }

  if (
    categories.includes(
      "birthday"
    )
  ) {
    return 700;
  }

  if (
    categories.includes(
      "schoolHoliday"
    )
  ) {
    return 600;
  }

  if (
    categories.includes(
      "bankHoliday"
    )
  ) {
    return 500;
  }

  return 0;
}

function parseCalendarDate(value) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00`);
  }
  return normaliseDate(value);
}

function generateMultiDayEvents(
  event,
  source
) {
  const startDate = parseCalendarDate(event.startDate || event.date);
  const endDate = event.endDate ? parseCalendarDate(event.endDate) : startDate;

  if (!startDate || !endDate || Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) || endDate < startDate) {
    console.warn("Invalid calendar event date range", event);
    return [];
  }

  // ICS DTEND is exclusive, including for all-day events.
  const lastDate = new Date(
    source === "imported" && event.endDate && endDate > startDate
      ? endDate.getTime() - 1
      : endDate
  );
  const startDay = new Date(startDate);
  startDay.setHours(0, 0, 0, 0);
  lastDate.setHours(0, 0, 0, 0);
  const isAllDay = event.isAllDay ?? event.allDay ?? !event.duration;

  const result = [];

  const current =
    new Date(
      startDay
    );

  while (
    current <= lastDate
  ) {
    result.push({
      ...event,

      originalEventId: event.id,

      id: `${event.id}-${getDateKey(
        current
      )}`,

      date:
        current.toISOString(),

      source,

      originalEventType: event.eventType,

      eventType:
        isAllDay ? "allDay" : "timed",

      isAllDay:
        isAllDay,

      time:
        event.time ||
        event.startTime ||
        (source === "imported" && !isAllDay
          ? `${String(startDate.getHours()).padStart(2, "0")}:${String(startDate.getMinutes()).padStart(2, "0")}`
          : null) ||
        null,

      multiDay:
        startDay < lastDate,

      originalStartDate:
        startDate,

      originalEndDate:
        endDate,

      lastEventDate:
        lastDate,
    });

    current.setDate(
      current.getDate() +
        1
    );
  }

  return result;
}

function generateTimelineEvents(event) {
  if (event.childEvents == null) return [];
  if (!Array.isArray(event.childEvents)) {
    console.warn("Cannot display trip timeline: invalid items.");
    return [];
  }

  return event.childEvents.flatMap((item) => {
    const date = parseCalendarDate(item?.date);
    if (!item?.id || !date || Number.isNaN(date.getTime()) ||
        (typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
          getDateKey(date) !== item.date)) {
      console.warn("Cannot display trip timeline item: a valid date and identifier are required.");
      return [];
    }

    return [{
      id: JSON.stringify(["timeline", event.id, item.id]),
      parentEventId: event.id,
      childEventId: item.id,
      type: item.type,
      icon: item.icon,
      image: item.image,
      airline: item.airline,
      flightNumber: item.flightNumber,
      departureAirport: item.departureAirport,
      arrivalAirport: item.arrivalAirport,
      departureDateTime: item.departureDateTime,
      arrivalDateTime: item.arrivalDateTime,
      flightArrivalTime: item.flightArrivalTime,
      date: date.toISOString(),
      name: item.name?.trim() || item.label || "Activity",
      description: item.description || "",
      time: item.time || null,
      countdownVisibility: item.countdownVisibility,
      source: "timeline",
      eventType: "timed",
      isAllDay: false,
    }];
  });
}

function inferSchoolHolidays(importedEvents, bankHolidays) {
  const sources = new Map();
  for (const event of importedEvents) {
    if (event.category !== "schoolHoliday" || !event.sourceId) continue;
    if (!sources.has(event.sourceId)) sources.set(event.sourceId, []);
    sources.get(event.sourceId).push(event);
  }

  const inferred = [];
  for (const sourceEvents of sources.values()) {
    const insetDates = new Set(
      sourceEvents
        .filter((event) => /\binset\b/i.test(event.name || ""))
        .flatMap((event) => generateMultiDayEvents(event, "imported"))
        .map((event) => getDateKey(event.date))
    );
    const markers = sourceEvents.flatMap((event) => {
      const name = event.name || "";
      const type = /last pupil day of term/i.test(name)
        ? "end"
        : /back to school today|school returns today/i.test(name)
        ? "return"
        : null;
      const date = type && parseCalendarDate(event.startDate || event.date);
      if (!date || Number.isNaN(date.getTime())) return [];
      date.setHours(0, 0, 0, 0);
      return [{ event, date, type }];
    }).sort((a, b) => a.date - b.date);

    for (let index = 0; index < markers.length; index++) {
      const start = markers[index];
      const next = markers[index + 1];
      if (start.type !== "end") continue;
      const firstDay = new Date(start.date);
      firstDay.setDate(firstDay.getDate() + 1);

      let endDate = next?.type === "return" ? next.date : null;
      let description = "Inferred from the last pupil day and the next return to school.";

      if (!endDate && start.date.getMonth() >= 5 && start.date.getMonth() <= 7) {
        const summerBankHoliday = [...sourceEvents, ...bankHolidays].find((event) => {
          if (!/\b(?:summer|august) bank holiday\b/i.test(event.name || "")) return false;
          const date = parseCalendarDate(event.startDate || event.date);
          return date && !Number.isNaN(date.getTime()) &&
            date.getFullYear() === start.date.getFullYear() &&
            date.getMonth() === 7 && date >= firstDay;
        });
        if (summerBankHoliday) {
          const bankDate = parseCalendarDate(summerBankHoliday.startDate || summerBankHoliday.date);
          bankDate.setHours(0, 0, 0, 0);
          if (!next || next.date > bankDate) {
            endDate = new Date(bankDate);
            endDate.setDate(endDate.getDate() + 1);
            description = "Assumed through the August bank holiday; the return date is unavailable.";
          }
        } else {
          console.warn("Cannot infer summer school holiday without an August bank holiday date", start.event.id);
        }
      }

      if (!endDate || firstDay >= endDate) continue;

      const holiday = {
        id: `school-break-${start.event.id}`,
        name: "School holiday (inferred)",
        description,
        sourceId: start.event.sourceId,
        sourceType: start.event.sourceType,
        category: "schoolHoliday",
        visibility: start.event.visibility,
        startDate: firstDay,
        endDate,
        isAllDay: true,
        inferred: true,
      };
      inferred.push(...generateMultiDayEvents(holiday, "imported").filter((event) => {
        const date = new Date(event.date);
        return date.getDay() !== 0 && date.getDay() !== 6 &&
          !insetDates.has(getDateKey(date));
      }));
    }
  }
  return inferred;
}

export function buildCalendarEvents({
  sportEvents = [],
  bankHolidays = [],
  importedEvents = [],
  customEvents = [],
  keyEvents = [],
  clubClosedDates = [],
  attendanceOverrides = [],
  today = new Date(),
}) {
  const events = [];
  const warnings = [];

  /*
   * BANK HOLIDAYS
   */

bankHolidays.forEach((event) => {


  events.push({
    ...event,

    name:
      getObservedHolidayName(
        event
      ),

    source: "bankHoliday",

    eventType:
      "bankHoliday",

    isAllDay: true,

    time: null,

    colour:
      getTheme(
        event
      ).header,

    categories: [
      "bankHoliday",
      ...(event.categories ||
        []),
    ],
  });
});

  /*
   * KEY EVENTS
   */

  keyEvents
    .filter(
      (event) =>
        event.source !==
        "custom"
    )
    .forEach((event) => {
      events.push({
        ...event,
        source: "keyEvent",
        eventType: "keyEvent",
        isAllDay: true,
        time: null,
      });
    });

  /*
   * IMPORTED EVENTS
   */

importedEvents.forEach(
  (event) => {

    const generated =
      generateMultiDayEvents(
        event,
        "imported"
      );

    events.push(
      ...generated
    );

  }
);
events.push(...inferSchoolHolidays(importedEvents, bankHolidays));
  /*
   * CUSTOM EVENTS
   */

customEvents.forEach(
  (event) => {

    const generated =
      generateMultiDayEvents(
        event,
        "custom"
      );

    events.push(
      ...generated,
      ...generateTimelineEvents(event)
    );

  }
);

  /*
   * SPORT EVENTS
   */

  const bankHolidayKeys =
    new Set(
      bankHolidays.map(
        (event) =>
          getDateKey(
            event.date
          )
      )
    );

  const attendanceByOccurrence = new Map(attendanceOverrides.map((record) =>
    [JSON.stringify([record.childId, record.sessionId, record.sessionDate]), record]));

  sportEvents.forEach(
    (sportEvent) => {
      const sessions =
        generateSportDates(
          sportEvent,
          52,
          today
        );

      sessions.forEach(
        (session) => {
          const skipResult =
            shouldSkipDate(
              session.date,
              bankHolidayKeys,
              clubClosedDates,
              session
            );

          if (
            skipResult.skip
          ) {
            warnings.push(
              createWarning(
                "sport-skipped",
                "info",
                `${session.sportName} skipped due to ${skipResult.reason}`,
                {
                  sportId:
                    session.id,
                  date:
                    session.date,
                }
              )
            );

            return;
          }

          const clashes =
            events.filter(
              (event) =>
                getDateKey(
                  event.date
                ) ===
                getDateKey(
                  session.date
                )
            );

          clashes.forEach(
            (clash) => {
              const categories =
                clash.categories ||
                [];

              if (
                categories.some(
                  (
                    category
                  ) =>
                    CLASH_CATEGORIES.includes(
                      category
                    )
                )
              ) {
                warnings.push(
                  createWarning(
                    "sport-clash",
                    "warning",
                    `${session.sportName} clashes with ${clash.name}`,
                    {
                      sportId:
                        session.id,
                      date:
                        session.date,
                    }
                  )
                );
              }
            }
          );

          const attendance = attendanceByOccurrence.get(
            JSON.stringify([session.childId, session.sessionId, session.sessionDate])
          );
          events.push({ ...session, attendance: attendance || null });
        }
      );
    }
  );
/*
 * MERGE DUPLICATE EVENTS
 */

const mergedEventsMap =
  new Map();

events.forEach((event) => {

  if (event.source === "custom" || event.source === "imported") {
    mergedEventsMap.set(`${event.source}-${event.id}`, { ...event });
    return;
  }

  // Never merge timed events
  if (!event.isAllDay) {
    mergedEventsMap.set(
      `timed-${
        event.id ||
        `${event.name}-${event.time}`
      }`,
      {
        ...event,
      }
    );

    return;
  }

  // Only merge all-day items
  const mergeKey = [
    getDateKey(
      event.date
    ),
    "allDay",
  ].join("|");

  if (
    !mergedEventsMap.has(
      mergeKey
    )
  ) {
    mergedEventsMap.set(
      mergeKey,
      {
        ...event,

        categories: [
          ...(event.categories ||
            []),
        ],

        religions: [
          ...(event.religions ||
            []),
        ],
      }
    );

    return;
  }

  const existing =
    mergedEventsMap.get(
      mergeKey
    );

  const isHoliday = (item) =>
    ["holiday", "trip", "religiousHoliday", "christmas", "newYear", "easter"]
      .includes(getThemeType(item));
  const winner =
    existing.source === "bankHoliday" && event.source !== "bankHoliday" && isHoliday(event)
      ? event
      : event.source === "bankHoliday" && existing.source !== "bankHoliday" && isHoliday(existing)
      ? existing
      : getMergePriority(event) > getMergePriority(existing)
      ? event
      : existing;

  const loser =
    winner === event
      ? existing
      : event;

  mergedEventsMap.set(
    mergeKey,
    {
      ...loser,
      ...winner,

      categories: [
        ...new Set([
          ...(existing.categories ||
            []),
          ...(event.categories ||
            []),
        ]),
      ],

      religions: [
        ...new Set([
          ...(existing.religions ||
            []),
          ...(event.religions ||
            []),
        ]),
      ],

      source:
        winner.source,

      colour:
        winner.colour ||
        loser.colour,

      image:
        winner.image ||
        loser.image,

      description:
        winner.description ||
        loser.description,

      eventType:
        winner.eventType,

      isAllDay:
        true,

      name:
        winner.name,

      date:
        winner.date,
    }
  );
});

const uniqueEvents =
  Array.from(
    mergedEventsMap.values()
  );

  uniqueEvents.sort(
    (a, b) => {
      const dateA =
        new Date(a.date);

      const dateB =
        new Date(b.date);

      return (
        dateA - dateB
      );
    }
  );

  return {
    events: uniqueEvents,

    warnings,

    statistics: {
      generatedSports:
        uniqueEvents.filter(
          (event) =>
            event.source ===
            "sport"
        ).length,

      skippedSports:
        warnings.filter(
          (warning) =>
            warning.type ===
            "sport-skipped"
        ).length,

      clashes:
        warnings.filter(
          (warning) =>
            warning.type ===
            "sport-clash"
        ).length,
    },
  };
}

/*
 * FILTER EVENTS
 */

export function getEventsForDate(
  events = [],
  date
) {
  const dateKey =
    getDateKey(date);

  return events.filter(
    (event) =>
      getDateKey(event.date) ===
      dateKey
  );
}


/*
 * SORTING
 */

export function sortEventsByTime(
  events = []
) {
  return [...events].sort(
    (a, b) => {
      if (!a.time && !b.time) {
        return 0;
      }

      if (!a.time) {
        return -1;
      }

      if (!b.time) {
        return 1;
      }

      const [aH = 0, aM = 0] =
        a.time
          .split(":")
          .map(Number);

      const [bH = 0, bM = 0] =
        b.time
          .split(":")
          .map(Number);

      return (
        aH * 60 +
        aM -
        (bH * 60 + bM)
      );
    }
  );
}

/*
 * COLOURS
 */

export function getEventColour(
  event
) {
  if (event?.colour) {
    return event.colour;
  }

  if (
    event?.categories?.includes(
      "bankHoliday"
    ) ||
    event?.categories?.includes(
      "publicHoliday"
    )
  ) {
    return "#cc0033";
  }

  if (
    event?.categories?.includes(
      "birthday"
    )
  ) {
    return "#f5b800";
  }

  if (
    event?.categories?.includes(
      "schoolHoliday"
    )
  ) {
    return "#28a745";
  }

  if (
    event?.categories?.includes(
      "holiday"
    )
  ) {
    return "#0ea5e9";
  }

  if (
    event?.categories?.includes(
      "trip"
    )
  ) {
    return "#7c3aed";
  }

  return "#b300ff";
}

/*
 * DAY THEMES
 */

export const DAY_PRIORITIES = {
  christmas: 100,
  newYear: 100,
  easter: 100,
  birthday: 98,
  holiday: 96,
  publicHoliday: 95,
  trip: 91,
  religiousHoliday: 91,
  schoolReturn: 86,
  schoolHoliday: 85,
  event: 70,
};

export function getDayEventType(
  event,
  dateCategories = []
) {

  const themeType = getThemeType(event, dateCategories);
  return themeType === "default" ? "event" : themeType;

}

/*
 * DAY EVENT SORTING
 */

export function sortDayEvents(
  events = [],
  dateCategories = []
) {
  const priority = (event) => {
    if (event.source === "bankHoliday") return 90;
    return DAY_PRIORITIES[getDayEventType(event, dateCategories)] || 0;
  };
  return [...events].sort(
    (a, b) =>
      priority(b) - priority(a)
  );
}

export function getDisplayAllDayEvents(events = [], dateCategories = []) {
  const sorted = sortDayEvents(events, dateCategories);
  const hasBankHoliday = sorted.some((event) =>
    event.source === "bankHoliday" || event.categories?.includes("bankHoliday")
  );
  const names = new Set();
  const nameKey = (event) => (event.name || "").trim().toLocaleLowerCase().replace(/\s+/g, " ");
  const customNames = new Set(sorted.filter((event) => event.source === "custom").map(nameKey).filter(Boolean));

  return sorted.filter((event) => {
    const categories = [
      ...(Array.isArray(event.categories) ? event.categories : []),
      ...(Array.isArray(event.category) ? event.category : event.category ? [event.category] : []),
    ];
    const name = (event.name || "").trim();
    const schoolClosure = event.source !== "bankHoliday" && !categories.includes("bankHoliday") &&
      categories.includes("schoolHoliday") &&
      getThemeType(event) !== "schoolReturn" &&
      !/\binset\b|last pupil day/i.test(name) &&
      (event.inferred || /\b(?:holiday|half[\s-]*term|school (?:break|closed))\b/i.test(name));
    if (hasBankHoliday && schoolClosure) return false;

    const key = nameKey(event);
    if (event.source === "custom") return true;
    if (key && customNames.has(key)) return false;
    if (key && names.has(key)) return false;
    if (key) names.add(key);
    return true;
  });
}

/*
 * WEEK VIEW HELPERS
 */

export function getEventsForDateKey(
  events = [],
  dayKey
) {
  return events.filter(
    (event) =>
      getDateString(event) ===
      dayKey
  );
}

export function getPrimaryDayEvent(
  events = []
) {
  return sortDayEvents(
    events
  )[0] || null;
}

export function getSecondaryDayEvents(
  events = []
) {
  return sortDayEvents(
    events
  ).slice(1);
}

/*
 * UTILITIES
 */

export function isBankHoliday(
  events = []
) {
  return events.some((event) =>
    event.categories?.includes(
      "bankHoliday"
    )
  );
}

export function isBirthday(
  events = []
) {
    return events.some((event) =>
      event.categories?.includes(
        "birthday"
      )
    );
}

export function isSchoolHoliday(
  events = []
) {
  return events.some((event) =>
    event.categories?.includes(
      "schoolHoliday"
    )
  );
}

export function isReligiousHoliday(
  events = []
) {
  return events.some((event) =>
    event.categories?.includes(
      "religiousHoliday"
    )
  );
}