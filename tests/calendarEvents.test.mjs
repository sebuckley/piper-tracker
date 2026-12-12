import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { Timestamp } from "firebase/firestore";

let server;
let buildCalendarEvents;
let getDateKey;
let getNumberOfDaysUntilDate;
let resolveEventDate;
let parseICS;
let createCalendarSyncSlice;
let CalendarToday;
let EventForm;
let EventFormStateTest;
let CalendarWeek;
let getThemeType;
let sortDayEvents;
let getDisplayAllDayEvents;
let Dashboard;
let CalendarPage;
let CalendarSourcesPage;
let ChildEventBuilder;
let ChildEventCard;
let ChildEventCardStateTest;
let getAllKeyDates;
let holidayRanges;
let holidaysForDate;
let clampCalendarDate;

function findSaveButton(node) {
  if (!node || typeof node !== "object") return null;
  if (node.type === "button" && node.props.children === "Save Changes") return node;
  return [node.props?.children].flat(Infinity).map(findSaveButton).find(Boolean) || null;
}

function findElementById(node, id) {
  if (!node || typeof node !== "object") return null;
  if (node.props?.id === id) return node;
  return [node.props?.children].flat(Infinity).map((child) => findElementById(child, id)).find(Boolean) || null;
}

before(async () => {
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true },
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
    plugins: [react(), {
      name: "mock-calendar-firestore",
      enforce: "pre",
      transform(code, id) {
        if (id.replaceAll("\\", "/").endsWith("/src/components/events/EventForm.jsx?state-test") ||
            id.replaceAll("\\", "/").endsWith("/src/components/events/ChildEventCard.jsx?state-test")) {
          return code.replace('from "react"', 'from "virtual:calendar-test-hooks"');
        }
        if (id.replaceAll("\\", "/").endsWith("/src/components/events/EventForm.jsx")) {
          const store = 'from "../../store/useAppStore"';
          if (!code.includes(store)) throw new Error("Cannot safely mock event form store");
          return code.replace(store, 'from "virtual:calendar-store"');
        }
        if (!id.replaceAll("\\", "/").endsWith("/src/store/slices/calendarSlice.js")) return;
        const firestore = 'from "firebase/firestore"';
        const config = 'from "../../hooks/firebaseConfig"';
        if (!code.includes(firestore) || !code.includes(config)) {
          throw new Error("Cannot safely mock calendar persistence");
        }
        return code.replace(firestore, 'from "virtual:calendar-firestore"')
          .replace(config, 'from "virtual:calendar-firebase-config"');
      },
      resolveId(source) {
        if (source.endsWith("/store/useAppStore")) return "\0calendar-store";
        if (source === "virtual:calendar-firestore") return "\0calendar-firestore";
        if (source === "virtual:calendar-firebase-config") return "\0calendar-firebase-config";
        if (source === "virtual:calendar-store") return "\0calendar-store";
        if (source === "virtual:calendar-test-hooks") return "\0calendar-test-hooks";
      },
      load(id) {
        if (id === "\0calendar-firebase-config") return "export const db = {};";
        if (id === "\0calendar-store") return "export const useAppStore = (selector) => selector({ isViewer: () => false, addEvent: async () => {}, ...globalThis.__calendarTestState });";
        if (id === "\0calendar-test-hooks") return `
          export const useEffect = () => {};
          export const useRef = (value) => ({ current: value });
          export const useState = (initial) => {
            const hooks = globalThis.__calendarTestHooks;
            if (!hooks) return [typeof initial === "function" ? initial() : initial, () => {}];
            const index = hooks.index++;
            if (!(index in hooks.values)) hooks.values[index] = typeof initial === "function" ? initial() : initial;
            return [hooks.values[index], (value) => {
              hooks.values[index] = typeof value === "function" ? value(hooks.values[index]) : value;
            }];
          };
        `;
        if (id === "\0calendar-firestore") {
          return `
            globalThis.__calendarTestMockLoaded = true;
            export const collection = (...args) => args;
            export const doc = (...args) => args;
            export const getDocs = async (...args) => globalThis.__calendarTestGetDocs
              ? globalThis.__calendarTestGetDocs(...args) : { docs: [] };
            export const getDoc = async (ref) => {
              const record = (globalThis.__calendarTestRecords || []).find((item) => item.id === ref.at(-1));
              return { exists: () => Boolean(record), data: () => record };
            };
            export const setDoc = async (_ref, value) => { globalThis.__calendarTestSaved = value; };
            export const updateDoc = async (_ref, value) => { globalThis.__calendarTestUpdated = value; };
            export const deleteDoc = async () => {};
            export const writeBatch = () => {
              const operations = [];
              return {
                set: (ref, value) => operations.push({ type: "set", ref, value }),
                update: (ref, value) => operations.push({ type: "update", ref, value }),
                delete: (ref) => operations.push({ type: "delete", ref }),
                commit: async () => { globalThis.__calendarTestBatch = operations; }
              };
            };
              export const runTransaction = async (_db, callback) => {
                const operations = [];
                const result = await callback({
                  get: async (ref) => {
                    const record = (globalThis.__calendarTestRecords || []).find((item) => item.id === ref.at(-1));
                    return { exists: () => Boolean(record), data: () => record };
                  },
                  set: (ref, value) => operations.push({ type: "set", ref, value }),
                  update: (ref, value) => operations.push({ type: "update", ref, value }),
                  delete: (ref) => operations.push({ type: "delete", ref }),
                });
                globalThis.__calendarTestBatch = operations;
                return result;
              };
          `;
        }
      },
    }],
  });
  ({ buildCalendarEvents, sortDayEvents, getDisplayAllDayEvents } = await server.ssrLoadModule("/src/utils/calendarEvents.js"));
  ({ getDateKey, getThemeType, getNumberOfDaysUntilDate, resolveEventDate } = await server.ssrLoadModule("/src/utils/dates.js"));
  ({ parseICS } = await server.ssrLoadModule("/src/services/parseICS.js"));
  ({ createCalendarSyncSlice } = await server.ssrLoadModule("/src/store/slices/calendarSlice.js"));
  ({ default: CalendarToday } = await server.ssrLoadModule("/src/components/CalendarDayView.jsx"));
  ({ default: EventForm } = await server.ssrLoadModule("/src/components/events/EventForm.jsx"));
  ({ default: EventFormStateTest } = await server.ssrLoadModule("/src/components/events/EventForm.jsx?state-test"));
  ({ default: CalendarWeek } = await server.ssrLoadModule("/src/components/CalendarWeek.jsx"));
  ({ default: Dashboard } = await server.ssrLoadModule("/src/components/Dashboard.jsx"));
  ({ default: CalendarPage } = await server.ssrLoadModule("/src/components/Calender.jsx"));
  ({ default: CalendarSourcesPage } = await server.ssrLoadModule("/src/components/CalendarSources.jsx"));
  ({ default: ChildEventBuilder } = await server.ssrLoadModule("/src/components/events/ChildEventBuilder.jsx"));
  ({ default: ChildEventCard } = await server.ssrLoadModule("/src/components/events/ChildEventCard.jsx"));
  ({ default: ChildEventCardStateTest } = await server.ssrLoadModule("/src/components/events/ChildEventCard.jsx?state-test"));
  ({ getAllKeyDates } = await server.ssrLoadModule("/src/data/dates.js"));
  ({ holidayRanges, holidaysForDate, clampCalendarDate } = await server.ssrLoadModule("/src/utils/calendarDetails.js"));
  assert.equal(globalThis.__calendarTestMockLoaded, true, "Firestore mock must be loaded");
});

test("holiday linking prefers family trips and respects inclusive imported and custom boundaries", () => {
  const { events } = buildCalendarEvents({
    importedEvents: [{
      id: "school", sourceId: "school-calendar", name: "Summer holiday",
      category: "schoolHoliday", startDate: "2027-07-21", endDate: "2027-08-03", isAllDay: true,
    }],
    customEvents: [
      { id: "trip1", name: "Trip 1", eventType: "holiday", startDate: "2027-07-27", endDate: "2027-07-30", allDay: true },
      { id: "trip2", name: "Trip 2", categories: ["holiday"], startDate: "2027-07-28", endDate: "2027-07-29", allDay: true },
    ],
  });
  const ranges = holidayRanges(events);
  assert.deepEqual(holidaysForDate(ranges, "2027-07-21").map((item) => item.name), ["Summer holiday"]);
  assert.deepEqual(holidaysForDate(ranges, "2027-07-27").map((item) => item.name), ["Trip 1"]);
  assert.deepEqual(holidaysForDate(ranges, "2027-07-28").map((item) => item.name).sort(), ["Trip 1", "Trip 2"]);
  assert.deepEqual(holidaysForDate(ranges, "2027-08-02").map((item) => item.name), ["Summer holiday"]);
  assert.deepEqual(holidaysForDate(ranges, "2027-08-03"), []);
  assert.equal(clampCalendarDate("2027-03-27", "2027-03-28", "2027-04-02"), "2027-03-28");
  assert.equal(clampCalendarDate("2027-04-03", "2027-03-28", "2027-04-02"), "2027-04-02");
  assert.equal(clampCalendarDate("2027-03-29", "2027-03-28", "2027-04-02"), "2027-03-29");
});

test("cruise details precede activities and full flight details remain in day view", () => {
  const { events } = buildCalendarEvents({ customEvents: [{
    id: "cruise", name: "Cruise holiday", eventType: "holiday", categories: ["holiday"],
    startDate: "2027-03-29", endDate: "2027-03-30", isCruise: true,
    visibility: { countdowns: true },
    cruiseDays: { "2027-03-29": { port: "Hamburg", isSeaDay: false }, "2027-03-30": { port: "", isSeaDay: true } },
    childEvents: [{
      id: "flight", type: "flight", name: "Outbound", date: "2027-03-29", time: "06:30",
      airline: "Example Air", flightNumber: "EA1", departureAirport: "MAN", arrivalAirport: "BCN",
      departureDateTime: "2027-03-29T06:30", arrivalDateTime: "2027-03-29T10:05",
    }],
  }] });
  const selectedDate = new Date(2027, 2, 29);
  for (const component of [CalendarToday, CalendarWeek]) {
    const html = renderToStaticMarkup(createElement(component, {
      events, selectedDate, today: selectedDate, onDateChange() {},
    }));
    if (component === CalendarToday) {
      assert.ok(html.indexOf("Cruise holiday") < html.indexOf("Hamburg"));
      assert.ok(html.indexOf("Hamburg") < html.indexOf("Example Air"));
      assert.match(html, /class="calendar-cruise-section"><div[^>]*>.*Hamburg/);
      assert.match(html, /Example Air EA1/);
      assert.match(html, /MAN → BCN/);
      assert.match(html, /06:30 - 10:05/);
      assert.ok(html.indexOf("06:30 - 10:05") < html.indexOf(">Today</span>"));
    } else {
      assert.ok(html.indexOf("Cruise holiday") < html.indexOf("Hamburg"));
      assert.ok(html.indexOf("Hamburg") < html.indexOf("Outbound"));
      assert.match(html, /06:30 - 10:05/);
      assert.doesNotMatch(html, /Example Air|MAN → BCN/);
    }
  }
  const seaDay = renderToStaticMarkup(createElement(CalendarToday, {
    events, selectedDate: new Date(2027, 2, 30), today: selectedDate, onDateChange() {},
  }));
  assert.match(seaDay, /At Sea/);
});

test("configured cruise days appear in both full and dashboard calendars for viewers", () => {
  const date = new Date(2027, 2, 29);
  const noop = async () => {};
  globalThis.__calendarTestState = {
    children: [], sportsClasses: [], bankHolidays: [], importedEvents: [],
    customEvents: [{
      id: "cruise", name: "Cruise", eventType: "holiday",
      startDate: "2027-03-29", endDate: "2027-03-30", isCruise: true,
      cruiseDays: { "2027-03-29": { port: "Hamburg", isSeaDay: false } },
      childEvents: [{ id: "visit", type: "activity", name: "Port visit", date: "2027-03-29" }],
    }],
    userProfile: { selectedDateCategories: [] },
    loadImportedEvents: noop, loadCustomEvents: noop, loadBankHolidays: noop,
    isViewer: () => true,
  };
  try {
    for (const dayOnly of [true, false]) {
      const html = renderToStaticMarkup(createElement(MemoryRouter, {
        initialEntries: [{ pathname: "/calendar", state: { selectedDate: date.getTime() } }],
      }, createElement(CalendarPage, { dayOnly })));
      const dayView = html.split("Previous Week")[0];
      assert.match(dayView, /class="calendar-cruise-section"><div[^>]*>.*Hamburg/);
      assert.ok(dayView.indexOf("Hamburg") < dayView.indexOf("Port visit"));
      assert.doesNotMatch(dayView, /aria-label="Edit Cruise"/);
    }
  } finally {
    delete globalThis.__calendarTestState;
  }
});

test("quick actions and event forms respect viewer access and selected holiday dates", () => {
  const noop = async () => {};
  const date = new Date(2027, 6, 27);
  globalThis.__calendarTestState = {
    children: [], sportsClasses: [], bankHolidays: [], importedEvents: [],
    customEvents: [{ id: "trip", name: "Trip", eventType: "holiday", startDate: "2027-07-21", endDate: "2027-07-30", allDay: true }],
    userProfile: { selectedDateCategories: [] },
    loadImportedEvents: noop, loadCustomEvents: noop, loadBankHolidays: noop,
    isViewer: () => false,
  };
  try {
    const render = () => renderToStaticMarkup(createElement(MemoryRouter, {
      initialEntries: [{ pathname: "/calendar", state: { selectedDate: date.getTime() } }],
    }, createElement(CalendarPage)));
    const editor = render();
    assert.match(editor, /aria-label="Add event on 2027-07-27"/);
    assert.match(editor.split("Previous Week")[0], /aria-label="Edit Trip"/);
    assert.doesNotMatch(editor.split("Previous Week")[0], /aria-label="Edit events on 2027-07-27"/);
    assert.match(editor.split("Previous Week")[1], /aria-label="Edit Trip"/);
    assert.doesNotMatch(editor, /aria-label="Edit events on/);
    globalThis.__calendarTestState.isViewer = () => true;
    const viewer = render();
    assert.doesNotMatch(viewer, /aria-label="(?:Add event on|Edit events on|Edit Trip)/);

    const form = renderToStaticMarkup(createElement(EventForm, {
      initialDate: "2027-07-27",
      holiday: { key: "holiday", name: "Trip", startDate: "2027-07-21", endDate: "2027-07-30" },
    }));
    assert.match(form, /Linked holiday: Trip/);
    assert.match(form, /value="2027-07-27"/);
  } finally {
    delete globalThis.__calendarTestState;
  }
});

test("day cards keep each editable record and attach the countdown cog to its own item", () => {
  const date = new Date(2027, 6, 27);
  const { events } = buildCalendarEvents({
    customEvents: [
      { id: "first", name: "Holiday", date: "2027-07-27", allDay: true },
      { id: "second", name: "Holiday", date: "2027-07-27", allDay: true },
      { id: "trip", name: "Cruise", startDate: "2027-07-27", endDate: "2027-07-28", isCruise: true,
        cruiseDays: { "2027-07-27": { port: "Hamburg", isSeaDay: false } },
        childEvents: [{ id: "flight", type: "flight", name: "Outbound", date: "2027-07-27", time: "09:00" }] },
    ],
  });
  const editableItems = events.map((event) => ({ key: event.id, label: event.name }));
  const html = renderToStaticMarkup(createElement(CalendarToday, {
    events, selectedDate: date, onDateChange() {}, onAdd() {}, onEdit() {}, editableItems,
  }));
  assert.equal((html.match(/aria-label="Edit Holiday"/g) || []).length, 2);
  assert.match(html, />Holiday<\/span><span[^>]*>All Day<\/span>.*?<button[^>]+aria-label="Edit Holiday"/);
  assert.match(html, /Hamburg<\/span><button[^>]+aria-label="Edit Cruise"/);
  assert.match(html, /class="btn app-btn-primary calendar-add-action"/);
  const flightHtml = renderToStaticMarkup(createElement(CalendarToday, {
    events: events.filter((event) => event.originalEventId === "trip" || event.source === "timeline"),
    selectedDate: date, onDateChange() {}, onAdd() {}, onEdit() {}, editableItems,
  }));
  assert.match(flightHtml, /class="card-action"[^>]+aria-label="Edit Outbound"[^>]*><svg[^>]+width="16"/);
});

test("week cards show each timed activity and its own edit cog without full details", () => {
  const date = new Date(2027, 6, 27);
  const { events } = buildCalendarEvents({ customEvents: [{
    id: "trip", name: "Holiday", image: "🎅", date: "2027-07-27", allDay: true,
    childEvents: [
      { id: "flight", type: "flight", icon: "🛫", name: "Flight", date: "2027-07-27",
        time: "09:00", description: "Terminal 2", airline: "Example Air" },
      { id: "meal", type: "meal", name: "Dinner", date: "2027-07-27", time: "19:00" },
    ],
  }] });
  const editableItems = events.map((event) => ({ key: event.id, label: event.name }));
  const week = renderToStaticMarkup(createElement(CalendarWeek, {
    events, selectedDate: date, onDateChange() {}, onAdd() {}, onEdit() {}, getEditableItems: () => editableItems,
  }));
  assert.match(week, /🎅/);
  assert.match(week, /class="calendar-week-summary-actions".*class="calendar-week-title" title="Holiday">Holiday<\/span>.*class="calendar-week-summary-edit"><button[^>]+aria-label="Edit Holiday".*class="calendar-week-location-area"/);
  assert.match(week, /🛫/);
  assert.match(week, /🍽️/);
  assert.match(week, /09:00/);
  assert.match(week, /class="calendar-week-activity-heading"[^>]*><span[^>]*>🛫<\/span><div[^>]*>Flight<\/div><button[^>]+aria-label="Edit Flight"/);
  assert.match(week, /aria-label="Edit Dinner"/);
  assert.doesNotMatch(week, /Edit events on|Example Air|Terminal 2/);
  const day = renderToStaticMarkup(createElement(CalendarToday, {
    events, selectedDate: date, onDateChange() {}, onEdit() {}, editableItems,
  }));
  assert.match(day, /🎅/);
  assert.match(day, /Example Air/);
  assert.match(day, /Terminal 2/);
  assert.match(day, /class="calendar-day-card-heading"[^>]*>.*?<span[^>]*>🛫<\/span>.*?<span>Flight<\/span><button[^>]+aria-label="Edit Flight".*Example Air.*Terminal 2/);
});

test("selected-day cards place icon, name and edit before flight details", () => {
  const date = new Date(2027, 6, 27);
  const { events } = buildCalendarEvents({ customEvents: [{
    id: "flight", eventType: "flight", name: "Outbound", date: "2027-07-27",
    allDay: false, duration: 60, image: "🛫", airline: "Example Air",
    flightNumber: "EA123", departureAirport: "MAN", arrivalAirport: "BCN",
    departureDateTime: "2027-07-27T06:30", arrivalDateTime: "2027-07-27T10:05",
  }] });
  const editableItems = events.map((event) => ({ key: event.id, label: event.name }));
  const html = renderToStaticMarkup(createElement(CalendarToday, {
    events, selectedDate: date, onDateChange() {}, onEdit() {}, editableItems,
  }));
  assert.match(html, /class="calendar-day-card-heading"[^>]*>.*?<span[^>]*>🛫<\/span>.*?<span>Outbound<\/span><button[^>]+aria-label="Edit Outbound".*Example Air EA123.*MAN → BCN.*06:30 - 10:05/);
});

test("overlapping cruise details remain visible without port edit buttons in week view", () => {
  const date = new Date(2027, 6, 27);
  const { events } = buildCalendarEvents({ customEvents: [
    { id: "first-cruise", name: "First cruise", date: "2027-07-27", allDay: true,
      isCruise: true, cruiseDays: { "2027-07-27": { port: "Hamburg", isSeaDay: false } } },
    { id: "second-cruise", name: "Second cruise", date: "2027-07-27", allDay: true,
      isCruise: true, cruiseDays: { "2027-07-27": { port: "Nassau", isSeaDay: false } } },
  ] });
  const editableItems = events.map((event) => ({ key: event.id, label: event.name }));
  const html = renderToStaticMarkup(createElement(CalendarWeek, {
    events, selectedDate: date, onDateChange() {}, onEdit() {}, getEditableItems: () => editableItems,
  }));
  assert.match(html, /class="calendar-week-location-area".*Hamburg/);
  assert.match(html, /class="calendar-week-activities".*Nassau/);
  assert.match(html, /class="calendar-cruise-label" title="Nassau"/);
  assert.doesNotMatch(html, /aria-label="Edit Second cruise"/);
});

test("week view prioritizes family holidays over Easter and keeps cruise ports selectable without a cog", () => {
  const date = new Date(2027, 2, 26);
  const { events } = buildCalendarEvents({
    customEvents: [{
      id: "cruise", name: "Caribbean Cruise", eventType: "holiday",
      startDate: "2027-03-26", endDate: "2027-03-28", isCruise: true,
      cruiseDays: {
        "2027-03-26": { port: "Nassau", isSeaDay: false },
        "2027-03-28": { isSeaDay: true },
      },
    }],
    keyEvents: [
      { id: "friday", name: "Good Friday", date: new Date(2027, 2, 26), categories: ["christian"] },
      { id: "easter", name: "Easter Sunday", date: new Date(2027, 2, 28), categories: ["christian"] },
    ],
  });
  const editableItems = events.map((event) => ({ key: event.id, label: event.name }));
  const props = { events, selectedDate: date, onDateChange() {}, onEdit() {}, getEditableItems: () => editableItems };
  const week = renderToStaticMarkup(createElement(CalendarWeek, props));
  assert.equal((week.match(/class="calendar-week-title" title="Caribbean Cruise"/g) || []).length, 3);
  assert.doesNotMatch(week, /Good Friday|Easter Sunday/);
  assert.match(week, /class="calendar-cruise-label" title="Nassau"><span class="calendar-cruise-icon" aria-hidden="true">📍<\/span><span>Nassau<\/span><\/span><\/div>/);
  assert.match(week, /class="calendar-cruise-label" title="At Sea"><span class="calendar-cruise-icon" aria-hidden="true">🌊<\/span><span>At Sea<\/span><\/span><\/div>/);
  assert.equal((week.match(/aria-label="Edit Caribbean Cruise"/g) || []).length, 3);

  const day = renderToStaticMarkup(createElement(CalendarToday, {
    events, selectedDate: date, onDateChange() {}, onEdit() {}, editableItems,
  }));
  assert.match(day, /Good Friday/);
  assert.match(day, /Nassau<\/span><button[^>]+aria-label="Edit Caribbean Cruise"/);
});

test("week view keeps Easter when there is no family holiday and prefers a weekend away when present", () => {
  const date = new Date(2027, 2, 26);
  const friday = { id: "friday", name: "Good Friday", date, isAllDay: true, categories: ["christian"] };
  const render = (events) => renderToStaticMarkup(createElement(CalendarWeek, {
    events, selectedDate: date, onDateChange() {},
  }));
  assert.match(render([friday]), /class="calendar-week-title" title="Good Friday"/);
  const { events } = buildCalendarEvents({ customEvents: [{
    id: "trip", name: "Weekend away", eventType: "weekendAway", startDate: "2027-03-26",
  }] });
  const week = render([friday, ...events]);
  assert.match(week, /class="calendar-week-title" title="Weekend away"/);
  assert.doesNotMatch(week, /Good Friday/);
});

test("calendar sports use template icons and colours in day and week views, with a generic fallback", () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  while (["24-12", "25-12", "26-12", "31-12", "01-01"].includes(
    `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}`
  )) date.setDate(date.getDate() + 1);
  const day = date.toLocaleDateString("en-GB", { weekday: "long" });
  const noop = async () => {};
  globalThis.__calendarTestState = {
    children: [], bankHolidays: [], importedEvents: [], customEvents: [],
    userProfile: { selectedDateCategories: [] },
    loadImportedEvents: noop, loadCustomEvents: noop, loadBankHolidays: noop,
    defaultSports: [{ id: "dancing", icon: "💃", colours: { primary: "#ff4500" } }],
    sportsClasses: [
      { id: "dance-instance", templateId: "dancing", name: "Dance", icon: "⚽",
        colours: { primary: "#123456" }, classSessions: [{ id: "dance", status: "live", day, time: "09:00" }] },
      { id: "custom", name: "Custom sport", classSessions: [{ id: "custom-session", status: "live", day, time: "10:00" }] },
      { id: "local", name: "Local sport", icon: "🥋", colours: { primary: "#ff6347" },
        classSessions: [{ id: "local-session", status: "live", day, time: "11:00" }] },
    ],
  };
  try {
    const html = renderToStaticMarkup(createElement(MemoryRouter, {
      initialEntries: [{ pathname: "/calendar", state: { selectedDate: date.getTime() } }],
    }, createElement(CalendarPage)));
    const [dayView, weekView] = html.split("Previous Week");
    for (const view of [dayView, weekView]) {
      assert.match(view, /💃/);
      assert.match(view, /🏅/);
      assert.match(view, /🥋/);
      assert.doesNotMatch(view, /⚽/);
      assert.match(view, /#ff4500/);
      assert.match(view, /#b300ff/);
      assert.match(view, /#ff6347/);
    }
    assert.match(dayView, /border-left:4px solid #ff4500/);
    assert.match(dayView, /color:#ff4500">09:00/);
    assert.match(weekView, /border-left-color:#ff4500/);
  } finally {
    delete globalThis.__calendarTestState;
  }
});

test("week cards use the primary event icon and location, including on activity-only days", () => {
  const date = new Date(2027, 6, 27);
  const render = (events) => renderToStaticMarkup(createElement(CalendarWeek, {
    events, selectedDate: date, onDateChange() {},
  }));
  const html = render([
    { id: "holiday", name: "Long holiday name", icon: "🎅", location: "Lapland",
      categories: ["holiday"], isAllDay: true, date },
    { id: "activity", name: "Skiing", time: "12:00", date, isAllDay: false },
  ]);
  assert.match(html, /🎅/);
  assert.doesNotMatch(html, /☀️/);
  assert.ok(html.indexOf("Long holiday name") < html.indexOf("Lapland"));
  assert.ok(html.indexOf("Lapland") < html.indexOf("Skiing"));
  assert.match(html, /class="calendar-week-title" title="Long holiday name"/);
  const activityOnly = render([{ id: "activity", name: "Skiing", image: "⛷️", time: "12:00", date, isAllDay: false }]);
  assert.match(activityOnly, /class="calendar-week-icon"><span aria-hidden="true">⛷️<\/span>/);
  assert.match(activityOnly, /class="calendar-week-title" title="Skiing">Skiing<\/span>/);
  assert.match(activityOnly, /class="calendar-week-activity-heading"[^>]*>.*?<div title="Skiing"[^>]*>Skiing<\/div>/);
});

test("calendar previews use saved image icons and fall back to the event theme", () => {
  const date = new Date(2027, 6, 27);
  const render = (component, image) => renderToStaticMarkup(createElement(component, {
    events: [{ id: "trip", name: "Trip", image, categories: ["holiday"], isAllDay: true, date }],
    selectedDate: date, onDateChange() {},
  }));
  for (const component of [CalendarToday, CalendarWeek]) {
    assert.match(render(component, "./trip.png"), /<img class="calendar-event-icon" src="\.\/trip\.png" alt=""/);
    assert.match(render(component, "https://example.com/trip.png"), /<img class="calendar-event-icon" src="https:\/\/example\.com\/trip\.png" alt=""/);
    assert.match(render(component, ""), /☀/);
  }
});

test("all-day cards share their row and activities use a separate responsive grid", () => {
  const date = new Date(2027, 6, 27);
  for (const count of [1, 2, 3]) {
    const allDay = Array.from({ length: count }, (_, index) => ({
      id: `all-day-${index}`, name: `All day ${index}`, date, isAllDay: true,
    }));
    const html = renderToStaticMarkup(createElement(CalendarToday, {
      events: allDay, selectedDate: date, onDateChange() {},
    }));
    assert.match(html, new RegExp(`class="calendar-event-grid calendar-all-day-grid${count === 1 ? " calendar-all-day-grid--single" : ""}" style="--calendar-columns:${count}"`));
  }
  const mixed = renderToStaticMarkup(createElement(CalendarToday, {
    events: [
      { id: "all-day", name: "All day", date, isAllDay: true },
      { id: "timed", name: "Activity", date, time: "12:00" },
    ],
    selectedDate: date, onDateChange() {},
  }));
  assert.match(mixed, /calendar-all-day-grid--single/);
  assert.match(mixed, /class="calendar-event-grid calendar-timed-grid"/);
});

test("calendar updates fail explicitly when the family or event is missing", async () => {
  const slice = createCalendarSyncSlice(() => {}, () => ({}));
  await assert.rejects(slice.updateCustomEvent("event", {}), /family and event ID/);
});

test("editing a legacy event loads its effective timed or all-day state", () => {
  const html = renderToStaticMarkup(createElement(EventForm, {
    mode: "edit",
    event: { id: "legacy", name: "Appointment", eventType: "other", date: "2027-07-27",
      isAllDay: false, allDay: true, duration: 60, time: "14:20" },
  }));
  assert.match(html, /type="checkbox" checked=""/);
  assert.match(html, /value="14:20"/);
});

test("a delayed calendar reload cannot replace a newer saved edit", async () => {
  let resolveSnapshot;
  globalThis.__calendarTestGetDocs = () => new Promise((resolve) => { resolveSnapshot = resolve; });
  const state = { familyGroupId: "family", customEvents: [{ id: "event", name: "Before" }] };
  const slice = createCalendarSyncSlice(
    (update) => Object.assign(state, typeof update === "function" ? update(state) : update),
    () => state,
  );
  try {
    const loading = slice.loadCustomEvents();
    await slice.updateCustomEvent("event", { name: "After" });
    resolveSnapshot({ docs: [{ id: "event", data: () => ({ name: "Before" }) }] });
    await loading;
    assert.equal(state.customEvents[0].name, "After");

    const loadingOtherFamily = slice.loadCustomEvents();
    state.familyGroupId = "other";
    state.customEvents = [{ id: "other", name: "Other family" }];
    resolveSnapshot({ docs: [{ id: "event", data: () => ({ name: "Before" }) }] });
    await loadingOtherFamily;
    assert.equal(state.customEvents[0].name, "Other family");
  } finally {
    delete globalThis.__calendarTestGetDocs;
    delete globalThis.__calendarTestUpdated;
  }
});

test("custom calendar persistence retains holiday links, cruise days and complete flight details", async () => {
  let state = { familyGroupId: "family", user: { uid: "user" }, customEvents: [] };
  const set = (update) => { state = { ...state, ...(typeof update === "function" ? update(state) : update) }; };
  const slice = createCalendarSyncSlice(set, () => ({ ...state, ...slice }));
  const flight = {
    id: "flight", type: "flight", date: "2027-07-27", time: "06:30",
    airline: "Example Air", flightNumber: "EA1", departureAirport: "MAN", arrivalAirport: "BCN",
    departureDateTime: "2027-07-27T06:30", arrivalDateTime: "2027-07-27T10:05",
  };
  await slice.addEvent({
    name: "Cruise", date: "2027-07-21T00:00:00.000Z",
    holidayLink: { key: "school", name: "Summer holiday" },
    isCruise: true, cruiseDays: { "2027-07-27": { port: "Hamburg", isSeaDay: false } },
    childEvents: [flight],
  });
  assert.deepEqual(globalThis.__calendarTestSaved.holidayLink, { key: "school", name: "Summer holiday" });
  assert.deepEqual(globalThis.__calendarTestSaved.childEvents, [flight]);
  assert.equal(globalThis.__calendarTestSaved.cruiseDays["2027-07-27"].port, "Hamburg");
  const updatedDays = { "2027-07-27": { port: "", isSeaDay: true } };
  await slice.updateCustomEvent(state.customEvents[0].id, { cruiseDays: updatedDays });
  assert.deepEqual(globalThis.__calendarTestUpdated.cruiseDays, updatedDays);
  assert.deepEqual(state.customEvents[0].cruiseDays, updatedDays);
  delete globalThis.__calendarTestSaved;
  delete globalThis.__calendarTestUpdated;
});

test("custom event creation and editing preserve countdown settings", async () => {
  let state = { familyGroupId: "family", user: { uid: "user" }, customEvents: [] };
  const set = (update) => { state = { ...state, ...(typeof update === "function" ? update(state) : update) }; };
  const slice = createCalendarSyncSlice(set, () => ({ ...state, ...slice }));
  try {
    await slice.addEvent({
      name: "Event", date: "2027-07-21T00:00:00.000Z",
      visibility: { calendar: true, countdowns: false },
      visibilityWhen: "withinOneMonth",
      countdownVisibility: "hide",
    });
    const saved = globalThis.__calendarTestSaved;
    assert.equal(saved.visibility.countdowns, false);
    assert.equal(saved.visibility.calendar, true);
    assert.equal(saved.visibilityWhen, "withinOneMonth");
    assert.equal(saved.countdownVisibility, "hide");
    await slice.updateCustomEvent(saved.id, { countdownVisibility: "show" });
    assert.equal(state.customEvents[0].countdownVisibility, "show");
    assert.equal(state.customEvents[0].visibility.countdowns, false);
    const stored = { ...saved, ...globalThis.__calendarTestUpdated };
    globalThis.__calendarTestGetDocs = async () => ({ docs: [{ id: saved.id, data: () => stored }] });
    await slice.loadCustomEvents();
    assert.equal(state.customEvents[0].countdownVisibility, "show");
    assert.equal(state.customEvents[0].visibility.countdowns, false);
  } finally {
    delete globalThis.__calendarTestSaved;
    delete globalThis.__calendarTestUpdated;
    delete globalThis.__calendarTestGetDocs;
  }
});

test("saving a trip allows partially completed flights but still requires their dates", async () => {
  const trip = {
    id: "trip", name: "Cruise", eventType: "holiday", startDate: "2027-07-21", endDate: "2027-07-30",
    childEvents: [
      { id: "outbound", type: "flight", date: "2027-07-27", time: "06:30", airline: "Example Air" },
      { id: "return", type: "flight", date: "2027-07-29", time: "", flightNumber: "EA2" },
    ],
  };
  let saved;
  const save = async (event) => {
    saved = undefined;
    const form = EventFormStateTest({ mode: "edit", formType: "inline", event, onSave: async (value) => { saved = value; } });
    await findSaveButton(form).props.onClick();
  };
  await save(trip);
  assert.deepEqual(saved.childEvents, trip.childEvents);
  await save({ ...trip, childEvents: [{ ...trip.childEvents[0], date: "" }] });
  assert.equal(saved, undefined);
});

test("a partial standalone flight does not acquire a default departure time", async () => {
  let saved;
  const form = EventFormStateTest({
    mode: "edit", formType: "inline",
    event: { id: "flight", name: "Flight", eventType: "flight", date: "2027-07-27", airline: "Example Air" },
    onSave: async (value) => { saved = value; },
  });
  await findSaveButton(form).props.onClick();
  assert.equal(saved.time, "");
  assert.equal(saved.airline, "Example Air");
});

after(async () => {
  delete globalThis.__calendarTestMockLoaded;
  delete globalThis.__calendarTestState;
  await server?.close();
});

test("viewers can see calendar events and countdowns without add or edit controls", () => {
  const noop = async () => {};
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  globalThis.__calendarTestState = {
    children: [], sportsClasses: [], bankHolidays: [], importedEvents: [],
    customEvents: [{
      id: "event", name: "Family outing", date: date.toISOString(), allDay: true,
      sourceType: "custom", visibility: { countdowns: true },
      childEvents: [{ id: "flight", name: "Flight", date: getDateKey(date), time: "09:30" }],
    }],
    userProfile: { selectedDateCategories: [] },
    loadImportedEvents: noop, loadCustomEvents: noop, loadBankHolidays: noop,
    isViewer: () => true,
  };
  try {
    const render = () => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CalendarPage)));
    const viewer = render();
    assert.match(viewer, /Weekly Activity Calendar/);
    assert.match(viewer, /Family outing/);
    assert.match(viewer, /Flight/);
    assert.match(viewer, /Today!/);
    assert.doesNotMatch(viewer.split('class="countDownSection"')[1], /Flight/);
    assert.doesNotMatch(viewer, /Add calendar|Create countdown event|aria-label="Edit event"/);

    globalThis.__calendarTestState.isViewer = () => false;
    const editor = render();
    assert.match(editor, /Add calendar/);
    assert.match(editor, /Create countdown event/);
    assert.match(editor, /aria-label="Edit event"/);
    assert.match(editor, /class="btn app-btn-primary"[^>]*>Add calendar/);
  } finally {
    delete globalThis.__calendarTestState;
  }
});

test("countdowns respect holiday relationships and explicit child overrides", () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = getDateKey(today);
  const holidayKey = JSON.stringify(["custom", "owner", "holiday"]);
  const linked = (id, name, extra = {}) => ({
    id, name, date, eventType: "other", sourceType: "custom",
    holidayLink: { key: holidayKey, name: "Florida Holiday" },
    visibility: { countdowns: true }, ...extra,
  });
  const noop = async () => {};
  globalThis.__calendarTestState = {
    children: [], sportsClasses: [], bankHolidays: [], importedEvents: [],
    customEvents: [{
      id: "holiday", sourceId: "owner", sourceType: "custom", name: "Florida Holiday",
      eventType: "holiday", startDate: date, endDate: date, date,
      visibility: { countdowns: true },
      childEvents: [
        { id: "embedded-flight", type: "flight", name: "Embedded Flight", date },
        { id: "dolphins", type: "activity", name: "Swimming With Dolphins", date, countdownVisibility: "show" },
      ],
    },
    linked("outbound", "Flight Out"),
    linked("cruise", "Cruise"),
    linked("home", "Flight Home"),
    linked("dining", "Character Dining", { countdownVisibility: "show" }),
    { id: "birthday", name: "Standalone Birthday", date, visibility: { countdowns: true } },
    { id: "competition", name: "Standalone Competition", date, visibility: { countdowns: true } },
    { id: "legacy", name: "Legacy Event", date, visibility: { countdowns: true } },
    { id: "hidden", name: "Hidden Event", date, visibility: { countdowns: false } }],
    userProfile: { selectedDateCategories: [] },
    loadImportedEvents: noop, loadCustomEvents: noop, loadBankHolidays: noop,
    isViewer: () => false,
  };
  try {
    const render = () => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CalendarPage)));
    const html = render();
    const countdowns = html.split('class="countDownSection"')[1];
    assert.match(countdowns, /Florida Holiday/);
    assert.doesNotMatch(countdowns, /Flight Out|Cruise|Flight Home|Embedded Flight|Hidden Event/);
    assert.match(countdowns, /Swimming With Dolphins/);
    assert.match(countdowns, /Character Dining/);
    assert.match(countdowns, /Standalone Birthday/);
    assert.match(countdowns, /Standalone Competition/);
    assert.match(countdowns, /Legacy Event/);
    assert.match(countdowns, /Swimming With Dolphins[\s\S]*?aria-label="Edit event"/);

    const events = buildCalendarEvents({ customEvents: globalThis.__calendarTestState.customEvents }).events;
    assert.ok(events.some((event) => event.name === "Embedded Flight" && event.source === "timeline"));
    assert.ok(events.some((event) => event.name === "Flight Out" && event.source === "custom"));

    globalThis.__calendarTestState.customEvents[0].countdownVisibility = "hide";
    globalThis.__calendarTestState.customEvents[0].childEvents[1].countdownVisibility = "automatic";
    const updated = render().split('class="countDownSection"')[1];
    assert.doesNotMatch(updated, /Florida Holiday|Swimming With Dolphins/);
    assert.match(updated, /Character Dining/);
  } finally {
    delete globalThis.__calendarTestState;
  }
});

test("countdown controls preserve explicit settings when editing events and timeline items", async () => {
  const event = {
    id: "trip", name: "Holiday", eventType: "holiday", startDate: "2027-07-21", endDate: "2027-07-30",
    visibility: { countdowns: false }, countdownVisibility: "show",
    childEvents: [{ id: "visit", type: "activity", name: "Excursion", date: "2027-07-22", countdownVisibility: "show" }],
  };
  const html = renderToStaticMarkup(createElement(EventForm, { mode: "edit", event }));
  assert.match(html, /Countdown visibility/);
  assert.match(html, /value="show" selected=""/);
  assert.match(html, /child-countdown-visit/);
  const childHtml = renderToStaticMarkup(createElement(ChildEventCard, { child: event.childEvents[0], onUpdate() {}, onRemove() {} }));
  assert.match(childHtml, /value="show" selected=""/);

  let saved;
  const form = EventFormStateTest({ mode: "edit", formType: "inline", event, onSave: async (value) => { saved = value; } });
  await findSaveButton(form).props.onClick();
  assert.equal(saved.countdownVisibility, "show");
  assert.equal(saved.visibility.countdowns, false);
  assert.equal(saved.childEvents[0].countdownVisibility, "show");
});

test("choosing a linked event override updates the saved event", async () => {
  const event = {
    id: "visit", name: "Excursion", eventType: "other", date: "2027-07-22",
    holidayLink: { key: "holiday", name: "Holiday" }, visibility: { countdowns: true },
  };
  let saved;
  const props = { mode: "edit", formType: "inline", event, onSave: async (value) => { saved = value; } };
  globalThis.__calendarTestHooks = { values: [], index: 0 };
  try {
    let form = EventFormStateTest(props);
    const select = findElementById(form, "event-countdown-visibility");
    assert.equal(select.props.value, "automatic");
    select.props.onChange({ target: { value: "show" } });
    globalThis.__calendarTestHooks.index = 0;
    form = EventFormStateTest(props);
    await findSaveButton(form).props.onClick();
    assert.equal(saved.countdownVisibility, "show");
    assert.deepEqual(saved.holidayLink, event.holidayLink);
    assert.equal(saved.visibility.countdowns, true);
  } finally {
    delete globalThis.__calendarTestHooks;
  }
});

test("countdowns honour existing visibility windows without hiding calendar events", () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(today);
  date.setDate(date.getDate() + 31);
  const noop = async () => {};
  const customEvent = {
    id: "window", name: "Upcoming Event", date: getDateKey(date),
    visibility: { countdowns: true }, visibilityWhen: "withinOneMonth",
  };
  globalThis.__calendarTestState = {
    children: [], sportsClasses: [], bankHolidays: [], importedEvents: [], customEvents: [customEvent],
    userProfile: { selectedDateCategories: [] },
    loadImportedEvents: noop, loadCustomEvents: noop, loadBankHolidays: noop,
  };
  try {
    const render = () => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CalendarPage)))
      .split('class="countDownSection"')[1];
    assert.doesNotMatch(render(), /Upcoming Event/);
    customEvent.countdownVisibility = "show";
    assert.match(render(), /Upcoming Event/);
    customEvent.countdownVisibility = "hide";
    assert.doesNotMatch(render(), /Upcoming Event/);
    assert.ok(buildCalendarEvents({ customEvents: [customEvent] }).events.some((event) => event.name === "Upcoming Event"));
  } finally {
    delete globalThis.__calendarTestState;
  }
});

test("timeline edits update each requested field without changing other items", () => {
  let childEvents = [
    { id: "flight", name: "", date: "", time: "", description: "" },
    { id: "hotel", name: "Hotel", date: "", time: "", description: "" },
  ];
  const tree = ChildEventBuilder({
    childEvents,
    setChildEvents: (update) => { childEvents = update(childEvents); },
  });
  const card = tree.props.children.at(-1)[0];
  const childCard = ChildEventCardStateTest({
    child: childEvents[0], onUpdate: card.props.onUpdate, onRemove() {},
  });
  findElementById(childCard, "child-countdown-flight").props.onChange({ target: { value: "show" } });
  for (const [field, value] of Object.entries({
    name: "Flight to Paris", date: "2027-03-13", time: "09:30", description: "Terminal 2",
  })) {
    card.props.onUpdate("flight", field, value);
  }
  assert.deepEqual(childEvents[0], {
    id: "flight", name: "Flight to Paris", date: "2027-03-13", time: "09:30", description: "Terminal 2",
    countdownVisibility: "show",
  });
  assert.equal(childEvents[1].name, "Hotel");
  assert.equal(childEvents[1].description, "");
});

test("countdowns use calendar days across clock changes and keep annual events on today", () => {
  const springDay = new Date(2027, 2, 29, 15);
  assert.equal(getNumberOfDaysUntilDate("2027-03-28", springDay), -1);
  assert.equal(getNumberOfDaysUntilDate("2027-03-29", springDay), 0);
  assert.equal(getNumberOfDaysUntilDate("2027-03-30", springDay), 1);
  const autumnDay = new Date(2027, 9, 31, 15);
  assert.equal(getNumberOfDaysUntilDate("2027-11-01", autumnDay), 1);
  assert.equal(getDateKey(resolveEventDate({ dateType: "fixed", month: 10, day: 31 }, autumnDay)), "2027-10-31");
});

test("countdown cards derive today, future and past from event dates, not saved counts", () => {
  const day = (offset) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + offset);
    return date;
  };
  const event = (id, offset, savedDays) => ({
    id, name: id, date: day(offset).toISOString(), allDay: true,
    sourceType: "custom", numberOfDaysUntil: savedDays, visibility: { countdowns: true },
  });
  const dob = day(0);
  dob.setFullYear(dob.getFullYear() - 10);
  const noop = async () => {};
  globalThis.__calendarTestState = {
    children: [{ id: "birthday", firstName: "Birthday child", dob: dob.toISOString() }],
    sportsClasses: [], bankHolidays: [],
    importedEvents: [{
      id: "imported", name: "Imported trip", startDate: getDateKey(day(1)),
      endDate: getDateKey(day(3)), isAllDay: true, numberOfDaysUntil: 99,
      visibility: { countdowns: true },
    }, {
      id: "ongoing", name: "Ongoing trip", startDate: getDateKey(day(-1)),
      endDate: getDateKey(day(1)), isAllDay: true,
      visibility: { countdowns: true },
    }, {
      id: "finished", name: "Finished trip", startDate: getDateKey(day(-2)),
      endDate: getDateKey(day(0)), isAllDay: true,
      visibility: { countdowns: true },
    }],
    customEvents: [event("Past event", -1, 1), event("Today event", 0, 1), event("Tomorrow event", 1, 30)],
    userProfile: { selectedDateCategories: [] },
    loadImportedEvents: noop, loadCustomEvents: noop, loadBankHolidays: noop,
  };
  try {
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CalendarPage)));
    const countdowns = html.split('class="countDownSection"')[1];
    assert.ok(countdowns);
    assert.doesNotMatch(countdowns, /Past event/);
    assert.match(countdowns, /Today event[\s\S]*?Today!/);
    assert.match(countdowns, /Tomorrow event[\s\S]*?Tomorrow/);
    assert.match(countdowns, /Birthday child&#x27;s birthday[\s\S]*?Today!/);
    assert.match(countdowns, /Ongoing trip[\s\S]*?Today!/);
    assert.doesNotMatch(countdowns, /Finished trip/);
    assert.equal((countdowns.match(/Imported trip/g) || []).length, 1);
    assert.match(countdowns, /Imported trip[\s\S]*?Tomorrow/);
    assert.ok(countdowns.indexOf("Today event") < countdowns.indexOf("Tomorrow event"));
  } finally {
    delete globalThis.__calendarTestState;
  }
});

test("Christmas countdown survives bank-holiday merging without showing ordinary bank holidays", () => {
  const christmas = getAllKeyDates(new Date()).find((event) => event.id === "christmas-day");
  const otherDate = new Date(christmas.date);
  otherDate.setDate(otherDate.getDate() + 2);
  const noop = async () => {};
  globalThis.__calendarTestState = {
    children: [], sportsClasses: [], importedEvents: [], customEvents: [],
    bankHolidays: [
      { id: "christmas-bank", name: "Christmas Day", date: christmas.date, categories: ["bankHoliday", "publicHoliday"] },
      { id: "other-bank", name: "Ordinary bank holiday", date: otherDate, categories: ["bankHoliday", "publicHoliday"], visibility: { countdowns: true } },
    ],
    userProfile: { selectedDateCategories: ["publicHoliday", "family"] },
    loadImportedEvents: noop, loadCustomEvents: noop, loadBankHolidays: noop,
  };
  try {
    const renderCountdowns = () => renderToStaticMarkup(
      createElement(MemoryRouter, null, createElement(CalendarPage))
    ).split('class="countDownSection"')[1];
    const countdowns = renderCountdowns();
    assert.equal((countdowns.match(/class="countdown-title">Christmas Day<\/div>/g) || []).length, 1);
    assert.doesNotMatch(countdowns, /Ordinary bank holiday/);

    globalThis.__calendarTestState.bankHolidays = [];
    assert.match(renderCountdowns(), /Christmas Day/);
  } finally {
    delete globalThis.__calendarTestState;
  }
});

test("calendar keeps past events but only shows current countdown labels", () => {
  const today = new Date(2027, 2, 29, 15);
  const renderEvent = (date, isAllDay) => {
    const [event] = buildCalendarEvents({ customEvents: [{
      id: "event", name: "Theatre", date, allDay: isAllDay, duration: isAllDay ? null : 60,
      numberOfDaysUntil: 1, visibility: { countdowns: true },
    }] }).events;
    return renderToStaticMarkup(createElement(CalendarToday, {
      events: [event], selectedDate: new Date(`${date}T00:00:00`), today, onDateChange() {},
    }));
  };
  for (const isAllDay of [true, false]) {
    const past = renderEvent("2027-03-28", isAllDay);
    assert.match(past, /Theatre/);
    assert.doesNotMatch(past, /days? remaining/);
    const current = renderEvent("2027-03-29", isAllDay);
    assert.match(current, /Theatre/);
    assert.match(current, />Today<\/(?:span|div)>/);
    assert.doesNotMatch(current, /days? remaining/);
    assert.match(renderEvent("2027-03-30", isAllDay), /1 day remaining/);
  }
});

test("dashboard and calendar routes share day events and link to calendar import", () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const noop = async () => {};
  globalThis.__calendarTestState = {
    behaviourLogs: [], achievements: [], rewardLogs: [], sportsFeedback: [], starBalance: 0,
    children: [{ id: "child", firstName: "Alex" }], activeChild: "child",
    isEditor: () => true, isOwner: () => true,
    sportsClasses: [{ name: "Club", classSessions: [{ id: "session", status: "live", day: "Monday", time: "15:00" }] }],
    bankHolidays: [], importedEvents: [],
    customEvents: [
      { id: "event", name: "Dashboard event", date: today, allDay: true },
      { id: "tomorrow", name: "Selected day event", date: tomorrow, allDay: true },
    ],
    calendarSources: [], userProfile: { selectedDateCategories: [] },
    loadImportedEvents: noop, loadCustomEvents: noop, loadBankHolidays: noop,
    loadCalendarSources: noop, addCalendarSource: noop, saveImportedEvents: noop,
    deleteCalendarSource: noop, toggleCalendarSource: noop, updateSourceVisibility: noop, syncCalendarSource: noop,
  };
  try {
    const render = (component, entry) => renderToStaticMarkup(createElement(MemoryRouter, {
      initialEntries: [entry],
    }, createElement(component)));
    const dashboard = render(Dashboard, "/");
    assert.match(dashboard, /Day Calendar/);
    assert.match(dashboard, /Dashboard event/);
    assert.match(dashboard, /href="\/calendar"[^>]*>View full calendar/);
    assert.doesNotMatch(dashboard, /Weekly Activity Calendar/);

    const calendar = render(CalendarPage, { pathname: "/calendar", state: { selectedDate: tomorrow.getTime() } });
    assert.match(calendar, /Weekly Activity Calendar/);
    assert.match(calendar.split("Previous Week")[0], /Selected day event/);
    assert.match(calendar, /href="\/add-calendar"[^>]*>Add calendar/);
    const sources = render(CalendarSourcesPage, { pathname: "/add-calendar", state: { showAddForm: true } });
    assert.match(sources, /href="\/calendar"[^>]*>Back to calendar/);
    assert.match(sources, /Save Source/);
    assert.doesNotMatch(render(CalendarSourcesPage, "/add-calendar"), /Save Source/);
  } finally {
    delete globalThis.__calendarTestState;
  }
});

test("addEvent persists the complete custom event", async () => {
  const event = {
    name: "Trip",
    date: "2027-03-13T00:00:00.000Z",
    startDate: "2027-03-13",
    endDate: "2027-03-15",
    categories: ["holiday"],
    destination: "Paris",
  };
  const state = { familyGroupId: "family", user: { uid: "user" }, customEvents: [] };
  const slice = createCalendarSyncSlice(
    (update) => Object.assign(state, typeof update === "function" ? update(state) : update),
    () => ({ ...state, ...slice })
  );
  await slice.addEvent(event);
  const saved = globalThis.__calendarTestSaved;
  delete globalThis.__calendarTestSaved;
  assert.equal(saved.startDate, event.startDate);
  assert.equal(saved.endDate, event.endDate);
  assert.equal(saved.destination, event.destination);
  assert.deepEqual(saved.categories, ["holiday", "family"]);
  assert.equal(state.customEvents[0], saved);
  assert.deepEqual(
    buildCalendarEvents({ customEvents: [saved] }).events.map((item) => getDateKey(item.date)),
    ["2027-03-13", "2027-03-14", "2027-03-15"]
  );
});

test("calendar source retains the id used by its imported events", async () => {
  const state = { familyGroupId: "family", calendarSources: [] };
  const slice = createCalendarSyncSlice(
    (update) => Object.assign(state, typeof update === "function" ? update(state) : update),
    () => state
  );
  await slice.addCalendarSource({ id: "source-id", name: "School", category: "schoolHoliday" });
  assert.equal(globalThis.__calendarTestSaved.id, "source-id");
  assert.equal(state.calendarSources[0].id, "source-id");
  delete globalThis.__calendarTestSaved;
});

test("custom date-only ranges include both days across a clock change", () => {
  const { events } = buildCalendarEvents({
    customEvents: [{
      id: "trip",
      name: "Trip",
      startDate: "2027-03-13",
      endDate: "2027-03-15",
      duration: 60,
      allDay: true,
    }],
  });
  assert.deepEqual(events.map((event) => getDateKey(event.date)), [
    "2027-03-13", "2027-03-14", "2027-03-15",
  ]);
  assert.ok(events.every((event) => event.multiDay && event.isAllDay));
  assert.ok(events.every((event) => getDateKey(event.originalEndDate) === "2027-03-15"));
});

test("custom 17th-to-21st ranges include every day and retain the original id", () => {
  const { events } = buildCalendarEvents({
    customEvents: [{ id: "santa", date: "2027-12-17", endDate: "2027-12-21" }],
  });
  assert.deepEqual(events.map((event) => getDateKey(event.date)), [
    "2027-12-17", "2027-12-18", "2027-12-19", "2027-12-20", "2027-12-21",
  ]);
  assert.ok(events.every((event) => event.originalEventId === "santa"));
});

test("dated trip timeline items appear as activities on their own dates", () => {
  const { events } = buildCalendarEvents({
    customEvents: [{
      id: "cruise", name: "Cruise", startDate: "2027-03-10", endDate: "2027-03-14",
      allDay: true, sourceType: "custom", visibility: { countdowns: true },
      childEvents: [
        { id: "outbound", type: "flight", label: "Flight", name: "Outbound flight", date: "2027-03-09", time: "09:30", description: "Terminal 2" },
        { id: "return", type: "flight", label: "Flight", name: "Return flight", date: "2027-03-14", time: "18:45" },
        { id: "activity", type: "activity", label: "Activity", name: "", date: "2027-03-12", time: "" },
      ],
    }, {
      id: "other", name: "Other trip", date: "2027-03-11",
      childEvents: [{ id: "outbound", label: "Flight", name: "Other flight", date: "2027-03-12", time: "10:00" }],
    }],
  });
  const timeline = events.filter((event) => event.source === "timeline");
  assert.equal(timeline.length, 4);
  assert.equal(new Set(timeline.map((event) => event.id)).size, 4);
  assert.deepEqual(timeline.map((event) => [event.name, getDateKey(event.date), event.time]), [
    ["Outbound flight", "2027-03-09", "09:30"],
    ["Activity", "2027-03-12", null],
    ["Other flight", "2027-03-12", "10:00"],
    ["Return flight", "2027-03-14", "18:45"],
  ]);
  assert.ok(timeline.every((event) => !event.isAllDay && !event.visibility?.countdowns));
  assert.equal(events.filter((event) => event.originalEventId === "cruise").length, 5);

  const date = new Date(2027, 2, 12);
  const props = { events, selectedDate: date, onDateChange() {} };
  const day = renderToStaticMarkup(createElement(CalendarToday, props));
  const week = renderToStaticMarkup(createElement(CalendarWeek, props));
  assert.match(day, /Cruise/);
  assert.match(day, /Activity/);
  assert.match(day, /Time not set/);
  assert.match(day, /Other flight/);
  assert.match(week, />Activity<\/div>/);
  assert.match(week, /Other flight/);
});

test("timeline items without a valid date are not placed on the wrong day", () => {
  const warn = console.warn;
  const messages = [];
  console.warn = (message) => messages.push(message);
  try {
    const { events } = buildCalendarEvents({ customEvents: [{
      id: "trip", name: "Trip", date: "2027-03-12",
      childEvents: [
        { id: "missing", name: "Missing date", date: "" },
        { id: "invalid", name: "Invalid date", date: "2027-02-30" },
      ],
    }] });
    assert.equal(events.filter((event) => event.source === "timeline").length, 0);
    assert.equal(messages.length, 2);
  } finally {
    console.warn = warn;
  }
});

test("date-only or start-only events stay on one day, including timed events", () => {
  for (const source of ["customEvents", "importedEvents"]) {
    for (const start of [{ date: "2027-12-17" }, { startDate: "2027-12-17" }]) {
      const { events } = buildCalendarEvents({
        [source]: [{ id: "a", ...start, duration: 90, time: "14:00" }],
      });
      assert.equal(events.length, 1);
      assert.equal(getDateKey(events[0].date), "2027-12-17");
      assert.equal(events[0].isAllDay, false);
      assert.equal(events[0].multiDay, false);
      assert.equal(events[0].time, "14:00");
    }
  }
});

test("editing a legacy custom event offers a date range", () => {
  const html = renderToStaticMarkup(createElement(EventForm, {
    mode: "edit",
    event: { id: "old", name: "Trip", date: new Date(2027, 11, 17).toISOString(), categories: ["family"] },
  }));
  assert.match(html, /End Date \(optional\)/);
  assert.match(html, /value="2027-12-17"/);
  assert.match(html, /Save Changes/);
});

test("imported ICS events use exclusive end dates after Firestore reload", () => {
  const imported = parseICS(
    "BEGIN:VEVENT\nUID:trip\nSUMMARY:Trip\nDTSTART;VALUE=DATE:20270313\nDTEND;VALUE=DATE:20270316\nEND:VEVENT",
    { id: "source" }
  )[0];
  const timestamp = (date) => ({ seconds: date.getTime() / 1000 });
  const { events } = buildCalendarEvents({
    importedEvents: [{
      ...imported,
      startDate: timestamp(imported.startDate),
      endDate: { toDate: () => imported.endDate },
    }],
  });
  assert.deepEqual(events.map((event) => getDateKey(event.date)), [
    "2027-03-13", "2027-03-14", "2027-03-15",
  ]);
  assert.ok(events.every((event) => event.isAllDay && event.multiDay));
});

test("ICS folded lines retain complete unique event IDs and summaries", () => {
  const ics = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "UID:school-transition-",
    " 20261022@example.test",
    "DTSTART;VALUE=DATE:20261022",
    "DTEND;VALUE=DATE:20261023",
    "SUMMARY:Last pupil day of",
    "  term",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:school-transition-",
    " 20261218@example.test",
    "DTSTART;VALUE=DATE:20261218",
    "DTEND;VALUE=DATE:20261219",
    "SUMMARY:Last pupil day of term",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const events = parseICS(ics, { id: "school", category: "schoolHoliday" });
  assert.deepEqual(events.map((event) => event.id), [
    "school-transition-20261022@example.test",
    "school-transition-20261218@example.test",
  ]);
  assert.equal(events[0].name, "Last pupil day of term");
});

test("school breaks are inferred only between matching term markers, excluding weekends and INSET", () => {
  const schoolEvent = (id, name, date, sourceId = "school") => ({
    id, name, sourceId, sourceType: "ics", category: "schoolHoliday", isAllDay: true,
    startDate: date, visibility: { week: true },
  });
  const events = [
    schoolEvent("end", "Year 1 last pupil day of term", "2026-10-22"),
    schoolEvent("inset", "INSET Day", "2026-10-23"),
    schoolEvent("return", "Back to school today", "2026-11-02"),
    schoolEvent("unmatched", "Last pupil day of term", "2026-12-18"),
    schoolEvent("other-return", "Back to school today", "2027-01-04", "other-school"),
  ];
  const calendar = buildCalendarEvents({ importedEvents: events }).events;
  assert.deepEqual(calendar.filter((event) => event.inferred).map((event) => getDateKey(event.date)), [
    "2026-10-26", "2026-10-27", "2026-10-28", "2026-10-29", "2026-10-30",
  ]);
  assert.ok(calendar.some((event) => event.name === "INSET Day" && getDateKey(event.date) === "2026-10-23"));
  assert.ok(calendar.filter((event) => event.inferred).every((event) => event.category === "schoolHoliday"));
});

test("unfinished summer break runs through the August bank holiday but excludes INSET and weekends", () => {
  const schoolEvent = (id, name, date) => ({
    id, name, sourceId: "school", sourceType: "ics", category: "schoolHoliday",
    isAllDay: true, startDate: date,
  });
  const events = buildCalendarEvents({
    importedEvents: [
      schoolEvent("end", "Last pupil day of term", "2027-07-16"),
      schoolEvent("inset", "INSET Day", "2027-07-19"),
      schoolEvent("bank", "Summer bank holiday — school closed", "2027-08-30"),
    ],
  }).events;
  const holidays = events.filter((event) => event.inferred);
  const dates = holidays.map((event) => getDateKey(event.date));
  assert.equal(dates[0], "2027-07-20");
  assert.equal(dates.at(-1), "2027-08-30");
  assert.equal(dates.length, 30);
  assert.ok(!dates.includes("2027-07-19"));
  assert.ok(!dates.includes("2027-07-24"));
  assert.ok(!dates.includes("2027-08-31"));
  assert.ok(events.some((event) => event.name === "INSET Day"));
  assert.match(holidays[0].description, /Assumed through the August bank holiday/);
});

test("summer uses a known return date in preference to the bank holiday assumption", () => {
  const common = { sourceId: "school", category: "schoolHoliday", isAllDay: true };
  const { events } = buildCalendarEvents({
    importedEvents: [
      { ...common, id: "end", name: "Last pupil day of term", startDate: "2027-07-16" },
      { ...common, id: "return", name: "Back to school today", startDate: "2027-08-23" },
    ],
    bankHolidays: [{ id: "bank", name: "Summer bank holiday", date: "2027-08-30" }],
  });
  const holidays = events.filter((event) => event.inferred);
  assert.equal(getDateKey(holidays.at(-1).date), "2027-08-20");
  assert.match(holidays[0].description, /next return to school/);
});

test("summer fallback uses the actual bank holiday when the school source lacks one", () => {
  const { events } = buildCalendarEvents({
    importedEvents: [{ id: "end", name: "Last pupil day of term", sourceId: "school",
      category: "schoolHoliday", isAllDay: true, startDate: "2027-07-16" }],
    bankHolidays: [{ id: "bank", name: "Summer bank holiday", date: "2027-08-30" }],
  });
  assert.ok(events.some((event) => event.inferred && getDateKey(event.date) === "2027-08-30"));
  assert.ok(!events.some((event) => event.inferred && getDateKey(event.date) === "2027-08-31"));
});

test("summer fallback does not guess when no bank holiday is available", () => {
  const warn = console.warn;
  const warnings = [];
  console.warn = (...args) => warnings.push(args);
  try {
    const { events } = buildCalendarEvents({
      importedEvents: [{ id: "end", name: "Last pupil day of term", sourceId: "school",
        category: "schoolHoliday", isAllDay: true, startDate: "2027-07-16" }],
    });
    assert.equal(events.filter((event) => event.inferred).length, 0);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0][0], /without an August bank holiday date/);
  } finally {
    console.warn = warn;
  }
});

test("Firestore school calendar timestamps expand to all included holiday days", () => {
  const timestamp = (day) => Timestamp.fromDate(new Date(2027, 6, day));
  const { events } = buildCalendarEvents({
    importedEvents: [
      { id: "inset", name: "INSET", category: "schoolHoliday", isAllDay: true,
        date: timestamp(19), startDate: timestamp(19), endDate: timestamp(20) },
      { id: "break", name: "School break", category: "schoolHoliday", isAllDay: true,
        date: timestamp(20), startDate: timestamp(20), endDate: timestamp(24) },
    ],
  });
  assert.deepEqual(events.map((event) => [event.name, getDateKey(event.date)]), [
    ["INSET", "2027-07-19"],
    ["School break", "2027-07-20"],
    ["School break", "2027-07-21"],
    ["School break", "2027-07-22"],
    ["School break", "2027-07-23"],
  ]);
});

test("timed imports ending at midnight do not add another day", () => {
  const imported = parseICS(
    "BEGIN:VEVENT\nUID:show\nSUMMARY:Show\nDTSTART:20270313T220000\nDTEND:20270314T000000\nEND:VEVENT",
    { id: "source" }
  )[0];
  const { events } = buildCalendarEvents({ importedEvents: [imported] });
  assert.equal(events.length, 1);
  assert.equal(getDateKey(events[0].date), "2027-03-13");
  assert.equal(events[0].isAllDay, false);
  assert.equal(events[0].multiDay, false);
  assert.equal(events[0].time, "22:00");
});

test("distinct custom and imported all-day events survive holiday merging", () => {
  const { events } = buildCalendarEvents({
    customEvents: [{ id: "a", name: "Trip", date: "2027-05-01", allDay: true }],
    importedEvents: [{ id: "b", name: "Party", date: "2027-05-01", isAllDay: true }],
    keyEvents: [{ id: "c", name: "Holiday", date: "2027-05-01" }],
  });
  assert.deepEqual(events.map((event) => event.name).sort(), ["Holiday", "Party", "Trip"]);
});

test("day view shows overlapping all-day events and keeps multi-day events on later dates", () => {
  const { events } = buildCalendarEvents({
    customEvents: [{ id: "trip", name: "Trip", startDate: "2027-05-01", endDate: "2027-05-02", allDay: true }],
    keyEvents: [{ id: "holiday", name: "Holiday", date: new Date(2027, 4, 1) }],
  });
  const renderDay = (day) => renderToStaticMarkup(createElement(CalendarToday, {
    events,
    selectedDate: new Date(2027, 4, day),
    onDateChange() {},
  }));
  const firstDay = renderDay(1);
  assert.match(firstDay, /Holiday/);
  assert.match(firstDay, />Trip</);
  assert.doesNotMatch(firstDay, /aria-label="Next events"/);
  assert.match(renderDay(2), /Trip/);
  assert.match(renderDay(3), /No activities or events/);
});

test("all-day themes recognize custom, imported and religious event categories", () => {
  assert.equal(getThemeType({ name: "Holiday", categories: ["holiday", "family"] }), "holiday");
  assert.equal(getThemeType({ name: "Imported holiday", category: "holiday" }), "holiday");
  assert.equal(getThemeType({ name: "Weekend away", categories: ["weekendAway"] }), "trip");
  assert.equal(getThemeType({ name: "School break", category: "schoolHoliday" }), "schoolHoliday");
  assert.equal(getThemeType({ name: "Festival", religions: ["islamic"] }), "religiousHoliday");
  assert.equal(getThemeType({ name: "Bank holiday", categories: ["bankHoliday"] }), "publicHoliday");
});

test("school return markers have their own theme in day and week views", () => {
  const date = new Date(2027, 8, 2);
  const events = [
    { id: "return", name: "School: back to school today", category: "schoolHoliday", isAllDay: true, date },
  ];
  assert.equal(getThemeType(events[0]), "schoolReturn");
  assert.equal(getThemeType({ name: "School: school returns today", category: "schoolHoliday" }), "schoolReturn");
  assert.equal(getThemeType({ name: "School: Year 6 pupils return", category: "schoolHoliday" }), "schoolReturn");
  assert.equal(getThemeType({ name: "School break", category: "schoolHoliday" }), "schoolHoliday");
  const props = { events, selectedDate: date, onDateChange() {} };
  assert.match(renderToStaticMarkup(createElement(CalendarToday, props)), /background:#eef2ff/);
  const week = renderToStaticMarkup(createElement(CalendarWeek, props));
  assert.match(week, /background:#eef2ff/);
  assert.match(week, /class="calendar-week-icon"><span aria-hidden="true">🎒<\/span>/);
});

test("family holidays outrank bank holidays, which outrank school holidays", () => {
  const bank = { name: "Bank holiday", source: "bankHoliday", categories: ["bankHoliday"] };
  for (const category of ["holiday", "weekendAway", "religiousHoliday"]) {
    const holiday = { name: "Holiday", categories: [category] };
    assert.equal(sortDayEvents([bank, holiday])[0], holiday);
  }
  const school = { name: "School break", category: "schoolHoliday", source: "imported" };
  assert.equal(sortDayEvents([school, bank])[0], bank);
  const activity = { name: "Family day", categories: ["family"] };
  assert.equal(sortDayEvents([activity, bank])[0], bank);
});

test("holiday themes take priority over a bank holiday in both calendar views", () => {
  const date = new Date(2027, 4, 3);
  const { events } = buildCalendarEvents({
    bankHolidays: [{ id: "bank", name: "May bank holiday", date }],
    customEvents: [{
      id: "trip", name: "Family holiday", startDate: "2027-05-03",
      endDate: "2027-05-04", categories: ["holiday"], allDay: true,
    }],
  });
  const firstDay = events.filter((event) => getDateKey(event.date) === "2027-05-03");
  assert.equal(sortDayEvents(firstDay)[0].name, "Family holiday");
  const props = { events, selectedDate: date, onDateChange() {} };
  const dayHtml = renderToStaticMarkup(createElement(CalendarToday, props));
  assert.match(dayHtml, /background:#eff6ff/);
  assert.match(dayHtml, /Family holiday/);
  assert.match(dayHtml, /May bank holiday/);
  const weekHtml = renderToStaticMarkup(createElement(CalendarWeek, props));
  assert.match(weekHtml, /background:#eff6ff/);
  assert.equal((weekHtml.match(/>Family holiday<\/span>/g) || []).length, 2);
  assert.doesNotMatch(weekHtml, /May bank holiday/);
});

test("religious holidays are retained when merged with a bank holiday", () => {
  const date = new Date(2027, 4, 3);
  const { events } = buildCalendarEvents({
    bankHolidays: [{ id: "bank", name: "May bank holiday", date }],
    keyEvents: [{ id: "festival", name: "Festival", date, religions: ["islamic"] }],
  });
  assert.equal(events.length, 1);
  assert.equal(events[0].name, "Festival");
  assert.equal(getThemeType(events[0]), "religiousHoliday");
});

test("bank holidays replace school closures in day and week displays without deleting events", () => {
  const date = new Date(2027, 4, 3);
  const { events } = buildCalendarEvents({
    bankHolidays: [{ id: "bank", name: "Bank holiday", date }],
    importedEvents: [
      { id: "school", name: "School break", category: "schoolHoliday",
        isAllDay: true, startDate: date, endDate: new Date(2027, 4, 4) },
      { id: "closed", name: "School: Early May bank holiday — school closed", category: "schoolHoliday",
        isAllDay: true, startDate: date },
      { id: "return", name: "School: back to school today", category: "schoolHoliday",
        isAllDay: true, startDate: date },
    ],
    customEvents: [{ id: "trip", name: "Family trip", date, categories: ["trip"], allDay: true }],
  });
  const dayEvents = events.filter((event) => getDateKey(event.date) === "2027-05-03");
  assert.ok(dayEvents.some((event) => event.name === "School break"));
  const props = { events, selectedDate: date, onDateChange() {} };
  const dayHtml = renderToStaticMarkup(createElement(CalendarToday, props));
  assert.match(dayHtml, /Family trip/);
  assert.match(dayHtml, /Bank holiday/);
  assert.match(dayHtml, /back to school today/);
  assert.doesNotMatch(dayHtml, /School break|school closed/);
  const weekHtml = renderToStaticMarkup(createElement(CalendarWeek, props));
  assert.match(weekHtml, /Family trip/);
  assert.doesNotMatch(weekHtml, /Bank holiday|back to school today/);
  assert.doesNotMatch(weekHtml, /School break|school closed/);
});

test("inferred school holidays are hidden only on the bank holiday", () => {
  const date = new Date(2026, 11, 28);
  const { events } = buildCalendarEvents({
    bankHolidays: [{ id: "bank", name: "Bank holiday", date }],
    importedEvents: [
      { id: "end", sourceId: "school", category: "schoolHoliday", name: "Last pupil day of term", startDate: "2026-12-18", isAllDay: true },
      { id: "return", sourceId: "school", category: "schoolHoliday", name: "Back to school today", startDate: "2027-01-04", isAllDay: true },
    ],
  });
  const bankDay = getDisplayAllDayEvents(events.filter((event) => getDateKey(event.date) === "2026-12-28"));
  const nextDay = getDisplayAllDayEvents(events.filter((event) => getDateKey(event.date) === "2026-12-29"));
  assert.deepEqual(bankDay.map((event) => event.name), ["Bank holiday"]);
  assert.deepEqual(nextDay.map((event) => event.name), ["School holiday (inferred)"]);
});

test("identical all-day labels are shown once but distinct events remain visible", () => {
  const date = new Date(2027, 4, 4);
  const events = [
    { id: "first", name: "School holiday", category: "schoolHoliday", date, isAllDay: true },
    { id: "second", name: "  SCHOOL  holiday ", category: "schoolHoliday", date, isAllDay: true },
    { id: "party", name: "Party", date, isAllDay: true },
    { id: "timed", name: "School holiday", date, isAllDay: false, time: "15:00" },
  ];
  const displayed = getDisplayAllDayEvents(events.filter((event) => event.isAllDay));
  assert.deepEqual(displayed.map((event) => event.id), ["first", "party"]);
  const html = renderToStaticMarkup(createElement(CalendarToday, { events, selectedDate: date, onDateChange() {} }));
  assert.equal((html.match(/School holiday/g) || []).length, 2);
  assert.match(html, /Party/);
  assert.match(html, /15:00/);
  assert.doesNotMatch(html, /aria-label="Next events"/);
});

test("day view reserves compact space without a scrollbar for empty and busy days", () => {
  const date = new Date(2027, 4, 4);
  for (const events of [[], [{ id: "busy", name: "Activity", date, time: "15:00" }]]) {
    const html = renderToStaticMarkup(createElement(CalendarToday, { events, selectedDate: date, onDateChange() {} }));
    assert.match(html, /min-height:300px;display:flex;flex-direction:column/);
    assert.doesNotMatch(html, /overflow-y:auto/);
    assert.doesNotMatch(html, /aria-label="Next events"/);
  }
});

test("day event pagination shows three events in time order", () => {
  const date = new Date(2027, 4, 4);
  const events = [
    { id: "late", name: "Evening", date, time: "18:00" },
    { id: "early", name: "Morning", date, time: "9:00" },
    { id: "noon", name: "Noon", date, time: "12:00" },
    { id: "afternoon", name: "Afternoon", date, time: "15:00" },
  ];
  const html = renderToStaticMarkup(createElement(CalendarToday, { events, selectedDate: date, onDateChange() {} }));
  assert.match(html, /Morning/);
  assert.match(html, /Noon/);
  assert.match(html, /Afternoon/);
  assert.doesNotMatch(html, /Evening/);
  assert.match(html, /1–3 of 4/);
  assert.match(html, /aria-label="Previous events" disabled/);
  assert.match(html, /class="calendar-event-grid calendar-timed-grid"/);
});

test("sports attendance survives rolling generation and closures affect only their club", () => {
  const sports = [
    { id: "s1", childId: "child", sportId: "gym", clubId: "a", sportName: "Gym", day: "Tuesday" },
    { id: "s2", childId: "child", sportId: "gym", clubId: "b", sportName: "Dance", day: "Tuesday" },
  ];
  const options = {
    sportEvents: sports,
    attendanceOverrides: [{ childId: "child", sessionId: "s1", sessionDate: "2027-02-09", status: "unable_to_attend", reason: "Show" }],
    clubClosedDates: [{ childId: "child", sportId: "gym", clubId: "a", startDate: "2027-02-16", endDate: "2027-02-23" }],
  };
  const first = buildCalendarEvents({ ...options, today: new Date(2027, 1, 2) }).events.filter((event) => event.source === "sport");
  const next = buildCalendarEvents({ ...options, today: new Date(2027, 1, 3) }).events.filter((event) => event.source === "sport");
  const occurrence = first.find((event) => event.sessionId === "s1" && event.sessionDate === "2027-02-09");
  assert.equal(occurrence.attendance.status, "unable_to_attend");
  assert.equal(occurrence.id, next.find((event) => event.sessionId === "s1" && event.sessionDate === "2027-02-09").id);
  assert.equal(first.some((event) => event.sessionId === "s1" && event.sessionDate === "2027-02-16"), false);
  assert.equal(first.some((event) => event.sessionId === "s2" && event.sessionDate === "2027-02-16"), true);
  assert.equal(first.find((event) => event.sessionId === "s1" && event.sessionDate === "2027-01-26").estimated, true);
});

test("attendance is child-scoped and future attendance cannot be marked", async () => {
  const state = { familyGroupId: "family", activeChild: "child", user: { uid: "owner" }, attendanceOverrides: [] };
  const slice = createCalendarSyncSlice(
    (update) => Object.assign(state, typeof update === "function" ? update(state) : update),
    () => ({ ...state, ...slice }),
  );
  const session = { childId: "child", sessionId: "session", sessionDate: "2020-02-04",
    sportId: "sport", clubId: "club", sportName: "Gym", clubName: "Club" };
  await slice.setAttendanceOverride(session, "unable_to_attend", "Show");
  assert.equal(state.attendanceOverrides[0].reason, "Show");
  assert.equal(state.attendanceOverrides[0].id, "session~2020-02-04");
  await slice.setAttendanceOverride(session, "unmarked");
  assert.equal(state.attendanceOverrides.length, 0);
  await assert.rejects(slice.setAttendanceOverride({ ...session, sessionDate: "9999-12-31" }, "attended"), /future/);
  await assert.rejects(slice.setAttendanceOverride({ ...session, childId: "other" }, "attended"), /Invalid/);
});

test("holiday-only deletion preserves embedded and linked items; cascade deletes descendants", async () => {
  const parent = { id: "trip", name: "Holiday", sourceId: "owner",
    childEvents: [{ id: "flight", type: "flight", name: "Flight", date: "2027-02-02", airline: "Example" }] };
  const key = JSON.stringify(["custom", "owner", "trip"]);
  const child = { id: "linked", name: "Cruise", sourceId: "owner", holidayLink: { key } };
  const grandchild = { id: "nested", name: "Excursion", sourceId: "owner",
    holidayLink: { key: JSON.stringify(["custom", "owner", "linked"]) } };
  const records = [parent, child, grandchild];
  globalThis.__calendarTestRecords = records;
  globalThis.__calendarTestGetDocs = async () => ({ docs: records.map((item) => ({ id: item.id, data: () => item })) });
  let state = { familyGroupId: "family", customEvents: records };
  const slice = createCalendarSyncSlice(
    (update) => { state = { ...state, ...(typeof update === "function" ? update(state) : update) }; },
    () => ({ ...state, ...slice }),
  );
  try {
    await slice.deleteEventWithLinks("trip", false);
    assert.equal(state.customEvents.find((item) => item.id === "linked").holidayLink, null);
    assert.ok(state.customEvents.find((item) => item.id === "nested").holidayLink);
    assert.equal(state.customEvents.find((item) => item.name === "Flight").airline, "Example");
    await slice.deleteEventWithLinks("trip", true);
    assert.deepEqual(globalThis.__calendarTestBatch.filter((op) => op.type === "delete").map((op) => op.ref.at(-1)),
      ["trip", "linked", "nested"]);
  } finally {
    delete globalThis.__calendarTestGetDocs;
    delete globalThis.__calendarTestRecords;
    delete globalThis.__calendarTestBatch;
  }
});

test("imported event identity is source-qualified and distinguishes recurrence instances", async () => {
  const parsed = parseICS("BEGIN:VEVENT\nUID:shared\nRECURRENCE-ID;VALUE=DATE:20270202\nDTSTART;VALUE=DATE:20270202\nEND:VEVENT", { id: "a" })[0];
  assert.equal(parsed.externalId, "shared");
  assert.equal(parsed.recurrenceId, "20270202");
  let state = { familyGroupId: "family", importedEvents: [] };
  const slice = createCalendarSyncSlice(
    (update) => { state = { ...state, ...(typeof update === "function" ? update(state) : update) }; },
    () => ({ ...state, ...slice }),
  );
  globalThis.__calendarTestRecords = [{ id: "a" }, { id: "b" }];
  try {
    await slice.saveImportedEvents("a", [parsed]);
    const first = state.importedEvents[0].id;
    await slice.saveImportedEvents("b", [{ ...parsed, sourceId: "b" }]);
    assert.notEqual(first, state.importedEvents.find((item) => item.sourceId === "b").id);
    await assert.rejects(slice.hideImportedEvent({ sourceId: "a", externalId: "" }), /stable external identity/);
  } finally {
    delete globalThis.__calendarTestBatch;
    delete globalThis.__calendarTestRecords;
  }
});

test("disabled sources and locally hidden imported events are not rendered", () => {
  const date = new Date();
  const event = (id, sourceId) => ({
    id, externalId: id, sourceId, name: id, startDate: date, isAllDay: true,
    visibility: { calendar: true },
  });
  globalThis.__calendarTestState = {
    children: [], sportsClasses: [], bankHolidays: [], customEvents: [],
    importedEvents: [event("Disabled event", "disabled"), event("Hidden event", "enabled"), event("Visible event", "enabled")],
    calendarSources: [{ id: "disabled", enabled: false }, { id: "enabled", enabled: true }],
    hiddenImportedEvents: [{ sourceId: "enabled", externalId: "Hidden event", recurrenceId: "" }],
    userProfile: { selectedDateCategories: [] },
  };
  try {
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CalendarPage)));
    assert.doesNotMatch(html, /Disabled event|Hidden event/);
    assert.match(html, /Visible event/);
  } finally {
    delete globalThis.__calendarTestState;
  }
});
