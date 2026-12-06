import { useMemo, useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";
import CountdownCard from "./CountDownCard";
import {
  DAYS,
  DATE_CATEGORIES,
  getNumberOfDaysUntilDate,
  getEventPriority,
  getDateString,
  getDateKey,
  getEventDateKey,
  normaliseDate,
} from "../utils/dates";

import { getAllKeyDates } from "../data/dates";
import { buildCalendarEvents, getEventCountdownDays } from "../utils/calendarEvents";
import EventForm from "./events/EventForm";
import ToggleSwitch from "./reusable/ToggleSwitch";
import CalendarWeek from "./CalendarWeek";
import CalendarToday from "./CalendarDayView";
import { holidayRanges, holidaysForDate } from "../utils/calendarDetails";

const EMPTY_EVENTS = [];
const DEFAULT_DATE_CATEGORIES = [DATE_CATEGORIES.PUBLIC_HOLIDAY, DATE_CATEGORIES.FAMILY];

function normaliseEventName(name = "") {
  return name
    .toLowerCase()
    .trim()
    .replace(/['']/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ");
}

function matchesSelectedFilters(
  event,
  selectedFilters
) {
  const hasReligions =
    event.religions?.length > 0;

  const hasCategories =
    event.categories?.length > 0;

  if (hasReligions && !hasCategories) {
    return event.religions.some(
      (religion) =>
        selectedFilters.includes(
          religion
        )
    );
  }

  return (
    event.categories?.length > 0 &&
    event.categories.some(
      (category) =>
        selectedFilters.includes(
          category
        )
    )
  );
}

function eventMergeScore(event) {
  let score = 0;

  if (event.description) score += 10;
  if (event.religions?.length) score += 20;
  if (event.image && event.image !== "./bank-holiday.jpg") {
    score += 20;
  }

  if (event.dateType === "fixed") score += 30;
  if (event.dateType === "generated") score += 30;

  return score;
}

function mergeDuplicateEvents(events) {

  const map = new Map();

  for (const event of events) {
    const date = getDateString(event);

    if (!date) {
      continue;
    }

    const key = `${normaliseEventName(
      event.name
    )}-${date}`;

    if (!map.has(key)) {
      map.set(key, event);
      continue;
    }

    const existing = map.get(key);

    const primary =
      getEventPriority(event) >
      getEventPriority(existing)
        ? event
        : existing;

    const secondary =
      primary === event
        ? existing
        : event;

    map.set(key, {
      ...secondary,
      ...primary,

      categories: [
        ...new Set([
          ...(primary.categories || []),
          ...(secondary.categories || [])
        ])
      ],

      religions: [
        ...new Set([
          ...(primary.religions || []),
          ...(secondary.religions || [])
        ])
      ]
    });
  }

  return Array.from(map.values());
}



export default function CalendarPage({ dayOnly = false }) {
  const location = useLocation();
  const isViewer = useAppStore((s) => s.isViewer());
  const sports = useAppStore((s) => s.sportsClasses || EMPTY_EVENTS);
  const sportTemplates = useAppStore((s) => s.defaultSports || EMPTY_EVENTS);
  const children = useAppStore((s) => s.children || EMPTY_EVENTS);
  const bankHolidays = useAppStore((s) => s.bankHolidays || EMPTY_EVENTS);
  const importedEvents = useAppStore((s) => s.importedEvents || EMPTY_EVENTS);
  const customEvents = useAppStore((s) => s.customEvents || EMPTY_EVENTS);
  const userDateCategories = useAppStore((s) => s.userProfile?.selectedDateCategories || DEFAULT_DATE_CATEGORIES);
  const loadImportedEvents = useAppStore((s) => s.loadImportedEvents);
  const loadCustomEvents = useAppStore((s) => s.loadCustomEvents);
  const loadBankHolidays = useAppStore((s) => s.loadBankHolidays);
  const updateCustomEvent = useAppStore((s) => s.updateCustomEvent);
  const [actionForm, setActionForm] = useState(null);
  const [choice, setChoice] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [formType, setFormType] = useState("modal");
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const nextDay = new Date();
    nextDay.setHours(24, 0, 0, 0);
    const timer = setTimeout(() => setToday(new Date()), nextDay.getTime() - Date.now());
    return () => clearTimeout(timer);
  }, [today]);

  console.log(importedEvents)

const [selectedDate, setSelectedDate] = useState(() => {
    const savedDate = location.state?.selectedDate;
    const date = Number.isFinite(savedDate) ? new Date(savedDate) : new Date();
    if (Number.isNaN(date.getTime())) return new Date();

    date.setHours(
      0,
      0,
      0,
      0
    );

    return date;
});

  const [showAll, setShowAll] = useState(false);

  const birthdays = useMemo(() => {
    return children.map((child) => {
      if (!child?.dob) return null;

      const dob = new Date(child.dob);

      const nextBirthday = new Date(
        today.getFullYear(),
        dob.getMonth(),
        dob.getDate()
      );

      if (getNumberOfDaysUntilDate(nextBirthday, today) < 0) {
        nextBirthday.setFullYear(
          nextBirthday.getFullYear() + 1
        );
      }

      const daysUntil =
        getNumberOfDaysUntilDate(
          nextBirthday,
          today
        );

      return {
        id: child.id,

        name:
          child.preferredName ||
          child.firstName ||
          "",

        date: nextBirthday,

        dateType: "birthday",

        categories: [
          DATE_CATEGORIES.BIRTHDAY
        ],

        numberOfDaysUntil:
          daysUntil,

        withinOneMonth:
          daysUntil <= 30,

        withinThreeMonths:
          daysUntil <= 92,

        withinSixMonths:
          daysUntil <= 183,

        withinTwelveMonths:
          daysUntil <= 365,

      visibility: {
        calendar: true,
        agenda: true,
        countdowns: true,
        weekView: true,
        monthView: true,
        yearView: true
      }
      };
    }).filter(Boolean);
  }, [children, today]);

useEffect(() => {
  let active = true;
  Promise.all([loadImportedEvents(), loadCustomEvents(), loadBankHolidays()])
    .then(() => { if (active) setLoadError(false); })
    .catch((error) => {
      console.error("Failed to load calendar events", error);
      if (active) setLoadError(true);
    });
  return () => { active = false; };
}, [loadImportedEvents, loadCustomEvents, loadBankHolidays, loadAttempt]);

  const calendarSportEvents = useMemo(() => {
    return sports.flatMap((sport) => {
      const template = sportTemplates.find((item) => item.id === (sport.templateId || sport.id));
      return (sport.classSessions || [])
        .filter(
          (session) => session.status === "live"
        )
        .map((session) => {
          const club = sport.clubs?.find(
            (c) => c.id === session.clubId
          );

          const categoryNames =
            (session.categories || [])
              .map((categoryId) =>
                sport.categories?.find(
                  (c) => c.id === categoryId
                )?.name
              )
              .filter(Boolean);

          return {
            id: session.id,
            sportName: sport.name,
            clubName:
              club?.name || "Unknown Club",
            day: session.day,
            time: session.time,
            duration:
              session.duration || 60,
            categories: categoryNames,
            uiLabel: sport.uiLabels?.categoryName,
            icon: template?.icon || sport.icon,
            colour: template?.colours?.primary || sport.colours?.primary || "#b300ff",
          };
        });
    });
  }, [sports, sportTemplates]);

  // console.log(calendarSportEvents)

const mergedDates =
  mergeDuplicateEvents(getAllKeyDates(today));

    // console.log("All key dates:", allKeyDates);
  // console.log("Merged dates:", mergedDates);
  // console.log("Imported events:", importedEvents);
  // console.log("Custom events:", customEvents);
  // console.log("Bank holidays:", bankHolidays);

const filteredKeyDates =
  showAll
    ? mergedDates
    : mergedDates.filter((event) => {
     
        if (!event.show) {
  
          return false;
        }

        return matchesSelectedFilters(
          event,
          userDateCategories
        );
      });

  
const keyDateEvents =
  mergeDuplicateEvents([
    ...birthdays,
    ...filteredKeyDates,
  ]);

const {
  events: calendarEvents,
  warnings,
  statistics,
} = useMemo(
  () =>
    buildCalendarEvents({
      sportEvents: calendarSportEvents,
      bankHolidays,
      importedEvents,
      customEvents,
      keyEvents: keyDateEvents,
      clubClosedDates: [],
    }),
  [
    calendarSportEvents,
    bankHolidays,
    importedEvents,
    customEvents,
    keyDateEvents,
  ]
);

const holidays = useMemo(() => holidayRanges(calendarEvents), [calendarEvents]);

const getEditableItems = (date) => {
  const dateKey = getDateKey(date);
  return calendarEvents.filter((item) => getDateKey(item.date) === dateKey &&
    (item.source === "custom" || item.source === "timeline"))
    .map((item) => {
      const parentId = item.parentEventId || item.originalEventId;
      const original = customEvents.find((event) => event.id === parentId);
      return original ? {
        key: item.id,
        label: item.source === "timeline" ? `${item.name} (${original.name})` : original.name,
        original,
        childEventId: item.childEventId,
      } : null;
    }).filter(Boolean);
};

const openAdd = (date) => {
  const initialDate = getDateKey(date);
  const matches = holidaysForDate(holidays, initialDate);
  if (matches.length > 1) {
    setChoice({
      title: "Choose the holiday for this event",
      options: matches.map((holiday) => ({
        key: holiday.key, label: `${holiday.name} (${holiday.startDate} – ${holiday.endDate})`,
        action: () => setActionForm({ initialDate, holidayKey: holiday.key }),
      })),
    });
  } else {
    setActionForm({ initialDate, holidayKey: matches[0]?.key });
  }
};

const openEdit = (date, items) => {
  const open = (item) => setActionForm({ event: item.original, initialDate: getDateKey(date), childEventId: item.childEventId });
  if (items.length === 1) {
    open(items[0]);
  } else if (items.length > 1) {
    setChoice({
      title: "Choose an item to edit",
      options: items.map((item) => ({ key: item.key, label: item.label, action: () => open(item) })),
    });
  }
};

const linkedHolidayKey = actionForm?.event?.holidayLink?.key || actionForm?.holidayKey;
const linkedHoliday = holidays.find((holiday) => holiday.key === linkedHolidayKey) || null;

const countdownEvents =
  useMemo(
    () =>
      calendarEvents.filter(
        (event) => {

          if (event.source === "bankHoliday") {
            return false;
          }

          if (event.multiDay &&
              getDateKey(event.date) !== getDateKey(event.originalStartDate)) {
            return false;
          }

          const daysUntil = getEventCountdownDays(event, today);
          return event.visibility?.countdowns === true && daysUntil != null && daysUntil >= 0;

        }
      ).map((event) => ({
        ...event,
        numberOfDaysUntil: getEventCountdownDays(event, today),
      })),
    [calendarEvents, today]
  );

const sortedCountdownEvents =
  useMemo(
    () =>
      [...countdownEvents].sort(
        (a, b) =>
          (a.numberOfDaysUntil ??
            9999) -
          (b.numberOfDaysUntil ??
            9999)
      ),
    [countdownEvents]
  );
  // console.log("Countdown events:", countdownEvents);

  // console.log("Sorted countdown events:", sortedCountdownEvents);

  const dayView = (
    <>
      {loadError && (
        <div className="alert alert-danger" role="alert">
          Could not load all calendar events.{" "}
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
            Retry
          </button>
        </div>
      )}
      <CalendarToday
        events={calendarEvents}
        selectedDateCategories={userDateCategories}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        today={today}
        onAdd={isViewer ? undefined : openAdd}
        onEdit={isViewer ? undefined : openEdit}
        editableItems={isViewer ? [] : getEditableItems(selectedDate)}
      />
      {!isViewer && choice && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div role="dialog" aria-modal="true" aria-label={choice.title} style={{ background: "#fff", borderRadius: 16, padding: 24, maxWidth: 500, width: "100%" }}>
            <h2 className="h5">{choice.title}</h2>
            <div className="d-flex flex-column gap-2">
              {choice.options.map((option) => (
                <button key={option.key} type="button" className="btn app-btn-secondary" onClick={() => { setChoice(null); option.action(); }}>{option.label}</button>
              ))}
              <button type="button" className="btn app-btn-secondary" onClick={() => setChoice(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      {!isViewer && actionForm && (
        <EventForm
          key={`${actionForm.event?.id || "create"}-${actionForm.initialDate}`}
          mode={actionForm.event ? "edit" : "create"}
          event={actionForm.event}
          initialDate={actionForm.initialDate}
          holiday={linkedHoliday}
          holidayMissing={!!linkedHolidayKey && !linkedHoliday}
          selectedChildId={actionForm.childEventId}
          onClose={() => setActionForm(null)}
          onSave={actionForm.event ? async (updates) => {
            const days = getNumberOfDaysUntilDate(updates.date);
            await updateCustomEvent(actionForm.event.id, {
              ...updates, numberOfDaysUntil: days,
              withinOneMonth: days <= 31, withinThreeMonths: days <= 92,
              withinSixMonths: days <= 183, withinTwelveMonths: days <= 365,
            });
          } : undefined}
        />
      )}
    </>
  );

  if (dayOnly) {
    return (
      <section aria-labelledby="dashboard-calendar-heading">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <h3 id="dashboard-calendar-heading" className="h4 mb-0" style={{ color: "#1f2a44", fontWeight: 600 }}>
            Day Calendar
          </h3>
          <Link className="btn app-btn-secondary" to="/calendar" state={{ selectedDate: selectedDate.getTime() }}>
            View full calendar
          </Link>
        </div>
        {dayView}
      </section>
    );
  }

  return (
    <>
    <div
      style={{
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "32px"
      }}
    >
      <h2
        className="h3 text-center mb-4"
        style={{
          color: "#b300ff",
          fontWeight: 700
        }}
      >
        Weekly Activity Calendar
      </h2>

<div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
  <Link className="btn app-btn-secondary" to="/">Dashboard</Link>
  {!isViewer && <Link className="btn app-btn-primary" to="/add-calendar" state={{ showAddForm: true }}>Add calendar</Link>}
</div>

{dayView}

<CalendarWeek
  events={calendarEvents}
  selectedDateCategories={userDateCategories}
  selectedDate={selectedDate}
  onDateChange={setSelectedDate}
  onAdd={isViewer ? undefined : openAdd}
  onEdit={isViewer ? undefined : openEdit}
  getEditableItems={getEditableItems}
/>

{!isViewer && <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginBottom: "12px" }}>
      <button type="button" className="btn app-btn-primary" onClick={() => setShowCreate(!showCreate)}>
        {showCreate ? "Close create countdown event" : "Create countdown event"}
      </button>
</div>}

{ !isViewer && showCreate && formType === "inline" && (
  <EventForm
    mode="create"
    formType={formType}
    isOpen={true}
    onClose={() =>
      setShowCreate(false)
    }
  />
)}



<div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginBottom: "12px" }}>

  
      <ToggleSwitch
        label="Events"
        checked={showAll}
        onChange={setShowAll}
        showLabel={false}
        onLabel="All"
        offLabel="Filtered"
      />

</div>

      <div className="countDownSection" style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>

        {countdownEvents && countdownEvents.length > 0 && (
            sortedCountdownEvents.map(
              (date) => (
                <CountdownCard
                  key={date.id || date.name}
                  date={date}
                  holidays={holidays}
                  onAddHoliday={(holiday) => setActionForm({ initialDate: holiday.startDate, holidayKey: holiday.key })}
                />
              )
            )
        )}


      </div>
    </div>
    { !isViewer && showCreate && formType === "modal" && (
      <EventForm
        mode="create"
        formType={formType}
        isOpen={true}
        onClose={() =>
          setShowCreate(false)
        }
      />
    )}
    </>
  );
}