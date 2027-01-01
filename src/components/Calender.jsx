import { useMemo, useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
import { buildCalendarEvents, getEventCountdownDays, showsCountdown } from "../utils/calendarEvents";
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



export default function CalendarPage({ dayOnly = false, title = "Day Calendar" }) {

  const location = useLocation();
  const navigate = useNavigate();
  const isViewer = useAppStore((s) => s.isViewer());
  const activeChild = useAppStore((s) => s.activeChild);
  const familyGroupId = useAppStore((s) => s.familyGroupId);
  const sports = useAppStore((s) => s.sportsClasses || EMPTY_EVENTS);
  const sportTemplates = useAppStore((s) => s.defaultSports || EMPTY_EVENTS);
  const children = useAppStore((s) => s.children || EMPTY_EVENTS);
  const bankHolidays = useAppStore((s) => s.bankHolidays || EMPTY_EVENTS);
  const importedEvents = useAppStore((s) => s.importedEvents || EMPTY_EVENTS);
  const calendarSources = useAppStore((s) => s.calendarSources || EMPTY_EVENTS);
  const hiddenImportedEvents = useAppStore((s) => s.hiddenImportedEvents || EMPTY_EVENTS);
  const customEvents = useAppStore((s) => s.customEvents || EMPTY_EVENTS);
  const userDateCategories = useAppStore((s) => s.userProfile?.selectedDateCategories || DEFAULT_DATE_CATEGORIES);
  const loadImportedEvents = useAppStore((s) => s.loadImportedEvents);
  const loadCalendarSources = useAppStore((s) => s.loadCalendarSources);
  const hideImportedEvent = useAppStore((s) => s.hideImportedEvent);
  const loadCustomEvents = useAppStore((s) => s.loadCustomEvents);
  const loadBankHolidays = useAppStore((s) => s.loadBankHolidays);
  const updateCustomEvent = useAppStore((s) => s.updateCustomEvent);
  const attendanceOverrides = useAppStore((s) => s.attendanceOverrides || EMPTY_EVENTS);
  const clubClosures = useAppStore((s) => s.clubClosures || EMPTY_EVENTS);
  const loadSportsCalendar = useAppStore((s) => s.loadSportsCalendar);
  const setAttendanceOverride = useAppStore((s) => s.setAttendanceOverride);
  const [actionForm, setActionForm] = useState(null);
  const [attendanceForm, setAttendanceForm] = useState(null);
  const [actionError, setActionError] = useState("");
  const [choice, setChoice] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [formType, setFormType] = useState("modal");
  const [loadError, setLoadError] = useState(false);
  const [sportsLoadError, setSportsLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [today, setToday] = useState(() => new Date());
  const clubEvents = useAppStore((state) => state.clubEvents || []);
  const loadClubEvents = useAppStore((state) => state.loadClubEvents);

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
  Promise.all([loadImportedEvents(), loadCalendarSources(), loadCustomEvents(), loadBankHolidays()])
    .then(() => { if (active) setLoadError(false); })
    .catch((error) => {
      console.error("Failed to load calendar events", error);
      if (active) setLoadError(true);
    });
  return () => { active = false; };
}, [loadImportedEvents, loadCalendarSources, loadCustomEvents, loadBankHolidays, loadAttempt]);

useEffect(() => {
  if (!familyGroupId || !activeChild) return;

  let active = true;

  Promise.all([
    loadSportsCalendar(),
    loadClubEvents()
  ])
    .then(() => {
      if (active) {
        setSportsLoadError(false);
      }
    })
    .catch((error) => {
      console.error(
        "Failed to load sports calendar or club events",
        error
      );

      if (active) {
        setSportsLoadError(true);
      }
    });

  return () => {
    active = false;
  };
}, [
  familyGroupId,
  activeChild,
  loadSportsCalendar,
  loadClubEvents,
  loadAttempt
]);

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
            childId: activeChild,
            sportId: sport.id,
            sportTemplateId: sport.templateId || sport.id,
            clubId: session.clubId || null,
            sportName: sport.name,
            clubName:
              club?.name || "Unknown Club",
            clubLogo: club?.logo || "",
            clubIcon: club?.icon || "",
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
  }, [sports, sportTemplates, activeChild]);

  // console.log(calendarSportEvents)

  useEffect(() => {
  console.log("Club events loaded:", clubEvents);
}, [clubEvents]);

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

const mappedClubEvents = useMemo(() => {
  return clubEvents
    .filter(
      (event) =>
        event.childId === activeChild &&
        event.startDate
    )
    .map((event) => {
      const sport = sports.find((item) => item.id === event.sportId);
      const club = sport?.clubs?.find((item) => item.id === event.clubId);
      return {
      ...event,

      id: `club-event-${event.id}`,

      name: event.title,

      date: new Date(
        `${event.startDate}T12:00:00`
      ).toISOString(),

      dateType: "fixed",

      category: DATE_CATEGORIES.SPORTS || "sports",
      categories: [
        DATE_CATEGORIES.SPORTS || "sports"
      ],

      eventType: event.type,
      icon: event.icon,
      clubLogo: club?.logo || "",
      clubIcon: club?.icon || "",
      clubName: club?.name || event.clubName || "",

      source: "clubEvent",
      sourceType: "clubEvent",

      isAllDay: !event.startTime,

      visibility: {
        calendar: true,
        agenda: true,
        week: true,
        month: true,
        year: true,
        weekView: true,
        monthView: true,
        yearView: true,
        countdowns: false,
      },

      show: true,
      };
    });
}, [clubEvents, activeChild, sports]);

const {
  events: calendarEvents,
  warnings,
  statistics,
} = useMemo(
  () =>
    buildCalendarEvents({
      sportEvents: calendarSportEvents,

      bankHolidays,

      importedEvents: importedEvents.filter((event) => {
        const source = calendarSources.find(
          (item) => item.id === event.sourceId
        );

        return (
          source?.enabled !== false &&
          !hiddenImportedEvents.some(
            (hidden) =>
              hidden.sourceId === event.sourceId &&
              hidden.externalId === event.externalId &&
              (hidden.recurrenceId || "") ===
                (event.recurrenceId || "")
          )
        );
      }),

      customEvents: [
        ...customEvents,
        ...mappedClubEvents,
      ],

      keyEvents: keyDateEvents,

      clubClosedDates: clubClosures,

      attendanceOverrides,

      today,
    }),
  [
    calendarSportEvents,
    bankHolidays,
    importedEvents,
    calendarSources,
    hiddenImportedEvents,
    customEvents,
    mappedClubEvents,
    keyDateEvents,
    clubClosures,
    attendanceOverrides,
    today,
  ]
);



const holidays = useMemo(() => holidayRanges(calendarEvents), [calendarEvents]);
const allHolidays = useMemo(() => holidayRanges([
  ...calendarEvents,
  ...buildCalendarEvents({ importedEvents, bankHolidays }).events,
]), [calendarEvents, importedEvents, bankHolidays]);

const getEditableItems = (date) => {
  const dateKey = getDateKey(date);
  return calendarEvents.filter((item) => getDateKey(item.date) === dateKey &&
    (item.source === "custom" || item.source === "timeline" || item.source === "sport" ||
      (item.source === "imported" && item.externalId && !item.inferred)))
    .map((item) => {
      if (item.source === "imported") return { key: item.id, label: item.name, imported: item };
      if (item.source === "sport") {
        return { key: item.id, label: item.sportName, sport: item };
      }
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
  const open = (item) => {
    if (item.imported) {
      setChoice({
        title: `Remove ${item.label} from Piper Tracker?`,
        options: [{ key: "hide", label: "Remove from Piper Tracker (external calendar unchanged)", action: async () => {
          try { await hideImportedEvent(item.imported); setActionError(""); }
          catch (error) {
            console.error("Could not hide imported event", error);
            setActionError("Could not remove the imported event. Please try again.");
          }
        } }],
      });
      return;
    }
    if (item.sport) {
      const session = item.sport;
      const options = [
        { key: "edit", label: "Edit recurring schedule", action: () => navigate(`/sports/${session.sportTemplateId}/manage`) },
        ...(session.sessionDate <= getDateKey(today) ? [{
          key: "attended", label: "Mark attended",
          action: () => setAttendanceForm({ session, status: "attended", reason: "" }),
        }] : []),
        { key: "unable", label: session.attendance?.status === "unable_to_attend" ? "Edit reason" : "Mark could not attend",
          action: () => setAttendanceForm({ session, status: "unable_to_attend", reason: session.attendance?.reason || "" }) },
        ...(session.attendance ? [{
          key: "undo", label: session.attendance.status === "unable_to_attend" ? "Undo cancellation" : "Clear attendance",
          action: () => setAttendanceForm({ session, status: "unmarked", reason: "" }),
        }] : []),
      ];
      setChoice({ title: `${session.sportName} — attendance`, options });
      return;
    }
    setActionForm({ event: item.original, initialDate: getDateKey(date), childEventId: item.childEventId });
  };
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
const linkedHoliday = allHolidays.find((holiday) => holiday.key === linkedHolidayKey) || null;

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
          return showsCountdown(event, today) && daysUntil != null && daysUntil >= 0;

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
      {(loadError || sportsLoadError) && (
        <div className="alert alert-danger" role="alert">
          Could not load all calendar events.{" "}
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
            Retry
          </button>
        </div>
      )}
      {actionError && !attendanceForm && <div role="alert" className="alert alert-danger">{actionError}</div>}
      <CalendarToday
        events={calendarEvents}
        title={title}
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
      {!isViewer && attendanceForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <form role="dialog" aria-modal="true" aria-label="Update attendance" style={{ background: "#fff", borderRadius: 16, padding: 24, maxWidth: 500, width: "100%" }}
            onSubmit={async (event) => {
              event.preventDefault();
              try {
                await setAttendanceOverride(attendanceForm.session, attendanceForm.status, attendanceForm.reason);
                setAttendanceForm(null);
                setActionError("");
              } catch (error) {
                console.error("Could not save attendance", error);
                setActionError("Could not save attendance. Please try again.");
              }
            }}>
            <h2 className="h5">{attendanceForm.session.sportName}: {attendanceForm.session.sessionDate}</h2>
            {attendanceForm.session.estimated && <p>Past session estimated from the current schedule.</p>}
            {attendanceForm.status === "unable_to_attend" && <label className="form-label">Reason (optional)
              <input className="form-control" maxLength={500} value={attendanceForm.reason}
                onChange={(event) => setAttendanceForm({ ...attendanceForm, reason: event.target.value })} />
            </label>}
            {attendanceForm.status === "attended" && <p>Mark this session attended?</p>}
            {attendanceForm.status === "unmarked" && <p>Clear this attendance decision?</p>}
            {actionError && <p role="alert" className="text-danger">{actionError}</p>}
            <div className="d-flex gap-2">
              <button type="submit" className="btn app-btn-primary">Save</button>
              <button type="button" className="btn app-btn-secondary" onClick={() => { setAttendanceForm(null); setActionError(""); }}>Cancel</button>
            </div>
          </form>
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
            What's on today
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
                  holidays={allHolidays}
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