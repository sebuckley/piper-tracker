import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  runTransaction
} from "firebase/firestore";

import {
  getBankHolidays
} from "../../services/bankHolidays";

import {
  mapBankHoliday
} from "../../services/mapBankHolidays";

import { parseICS } from "../../services/parseICS";

import {
  enrichDate, getDateKey, getNumberOfDaysUntilDate
} from "../../utils/dates";

import { db } from "../../hooks/firebaseConfig";

const DEFAULT_VISIBILITY = {
  agenda: true,
  week: true,
  month: true,
  year: true,
  countdowns: false
};

async function importedIdentity(sourceId, externalId, recurrenceId = "") {
  const data = new TextEncoder().encode(JSON.stringify([sourceId, externalId, recurrenceId]));
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function holidayTarget(link) {
  if (!link?.key) return null;
  try {
    const key = JSON.parse(link.key);
    if (!Array.isArray(key)) return null;
    if (key[0] === "custom" && typeof key[2] === "string") return { collection: "customEvents", id: key[2] };
    if (key[0] === "imported" && typeof key[1] === "string" && key[1]) return { collection: "calendarSources", id: key[1] };
    return null;
  } catch (error) {
    console.warn("Cannot interpret calendar holiday link", error);
    return null;
  }
}

function validDateKey(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    getDateKey(new Date(`${value}T00:00:00`)) === value;
}

export const createCalendarSyncSlice = (
  set,
  get
) => {
    let customEventsRevision = 0;
    let sportsCalendarRevision = 0;
    let clubEventsRevision = 0;
  return ({
  // =========================================================
  // STATE
  // =========================================================

  customEvents: [],

  bankHolidays: [],

  calendarSources: [],

  importedEvents: [],
  hiddenImportedEvents: [],

  attendanceOverrides: [],
  clubClosures: [],
  clubEvents: [],



  loadSportsCalendar: async () => {
    const { familyGroupId, activeChild } = get();
    if (!familyGroupId || !activeChild) throw new Error("Select a child before loading sports attendance.");
    const revision = sportsCalendarRevision;
    const [attendance, closures] = await Promise.all([
      getDocs(collection(db, "familyGroups", familyGroupId, "children", activeChild, "attendanceOverrides")),
      getDocs(collection(db, "familyGroups", familyGroupId, "clubClosures"))
    ]);
    if (get().familyGroupId !== familyGroupId || get().activeChild !== activeChild) return;
    if (revision !== sportsCalendarRevision) return get().loadSportsCalendar();
    set({
      attendanceOverrides: attendance.docs.map((item) => ({ ...item.data(), id: item.id })),
      clubClosures: closures.docs.map((item) => ({ ...item.data(), id: item.id }))
    });
  },

  setAttendanceOverride: async (session, status, reason = "") => {
    const { familyGroupId, activeChild, user } = get();
    if (!familyGroupId || !activeChild || session.childId !== activeChild ||
        !session.sessionId || !validDateKey(session.sessionDate) ||
        typeof reason !== "string" || reason.length > 500 ||
        !["attended", "unable_to_attend", "unmarked"].includes(status)) {
      throw new Error("Invalid attendance update.");
    }
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    if (status === "attended" && session.sessionDate > todayKey) {
      throw new Error("A future session cannot be marked attended.");
    }
    const id = `${encodeURIComponent(session.sessionId)}~${session.sessionDate}`;
    const ref = doc(db, "familyGroups", familyGroupId, "children", activeChild, "attendanceOverrides", id);
    const record = {
      childId: activeChild, sessionId: session.sessionId, sessionDate: session.sessionDate,
      sportId: session.sportId, clubId: session.clubId || null,
      sportName: session.sportName, clubName: session.clubName,
      time: session.time || "", status, reason: status === "unable_to_attend" ? reason.trim() : "",
      estimated: Boolean(session.estimated), updatedAt: Date.now(), updatedBy: user?.uid || null
    };
    if (status === "unmarked") await deleteDoc(ref);
    else await setDoc(ref, record);
    sportsCalendarRevision += 1;
    if (get().familyGroupId !== familyGroupId || get().activeChild !== activeChild) return;
    set((state) => ({
      attendanceOverrides: [
        ...state.attendanceOverrides.filter((item) => item.id !== id),
        ...(status === "unmarked" ? [] : [{ ...record, id }])
      ]
    }));
  },

  saveClubClosure: async ({ id, childId, sportId, clubId, startDate, endDate, reason }) => {
    const { familyGroupId, activeChild } = get();
    if (!familyGroupId || activeChild !== childId || !sportId || !clubId ||
        !validDateKey(startDate) || !validDateKey(endDate) || typeof reason !== "string" ||
        reason.length > 500 || endDate < startDate) throw new Error("Enter a valid club and closure date range.");
    const closureId = id || crypto.randomUUID();
    const closure = { childId, sportId, clubId, startDate, endDate, reason: reason.trim(), updatedAt: Date.now() };
    await setDoc(doc(db, "familyGroups", familyGroupId, "clubClosures", closureId), closure);
    sportsCalendarRevision += 1;
    if (get().familyGroupId !== familyGroupId || get().activeChild !== activeChild) return;
    set((state) => ({
      clubClosures: [...state.clubClosures.filter((item) => item.id !== closureId), { ...closure, id: closureId }]
    }));
  },

  deleteClubClosure: async (id) => {
    const { familyGroupId, activeChild } = get();
    if (!familyGroupId || !activeChild || !id) throw new Error("Cannot delete the closure.");
    await deleteDoc(doc(db, "familyGroups", familyGroupId, "clubClosures", id));
    sportsCalendarRevision += 1;
    if (get().familyGroupId !== familyGroupId || get().activeChild !== activeChild) return;
    set((state) => ({ clubClosures: state.clubClosures.filter((item) => item.id !== id) }));
  },

  isSyncingCalendars: false,

  lastCalendarSync: null,

  // =========================================================
  // SELECTORS
  // =========================================================

getCalendarEvents: () => {
  const state = get();

  const clubEvents = (state.clubEvents || [])
    .filter(
      (event) =>
        event.childId === state.activeChild &&
        event.startDate
    )
    .map((event) => ({
      ...event,

      id: `club-event-${event.id}`,

      name: event.title,

      date: new Date(
        `${event.startDate}T12:00:00`
      ).toISOString(),

      dateType: "fixed",

      category: "sports",
      categories: ["sports", "clubEvent"],

      eventType: event.type,

      source: "clubEvent",
      sourceType: "clubEvent",

      isAllDay: !event.startTime,

      visibility: {
        ...DEFAULT_VISIBILITY,
        countdowns: false,
      },

      show: true,
    }));

  return [
    ...state.customEvents,
    ...state.bankHolidays,
    ...state.importedEvents,
    ...clubEvents,
  ];
},

  getEventsByVisibility: (
    view
  ) => {
    return get()
      .getCalendarEvents()
      .filter(
        (event) =>
          event.visibility?.[view]
      );
  },

  // =========================================================
  // BANK HOLIDAYS
  // =========================================================

  loadBankHolidays: async () => {
    try {
      const holidays =
        await getBankHolidays(
          "england-and-wales"
        );

      const today = new Date();

      const bankHolidays =
        holidays
          .filter((holiday) => {
            const date =
              new Date(
                holiday.date
              );

            return date >= today;
          })
          .map(
            mapBankHoliday
          )
          .map(enrichDate)
          .map((event) => ({
            ...event,

            sourceId:
              "bank-holidays",

            sourceType:
              "generated",

            category:
              "publicHoliday",

            visibility: {
              ...DEFAULT_VISIBILITY,
              countdowns: true
            }
          }))
          .filter(Boolean);

      set({
        bankHolidays
      });
    } catch (error) {
      console.error(
        "Failed to load bank holidays",
        error
      );

      set({
        bankHolidays: []
      });
    }
  },

  // =========================================================
  // CALENDAR SOURCES
  // =========================================================

  loadCalendarSources:
    async () => {
      const familyGroupId =
        get().familyGroupId;

      if (!familyGroupId) return;

      const snapshot =
        await getDocs(
          collection(
            db,
            "familyGroups",
            familyGroupId,
            "calendarSources"
          )
        );

      const calendarSources =
        snapshot.docs.map(
          (doc) => ({
            id: doc.id,
            ...doc.data()
          })
        );

      if (get().familyGroupId !== familyGroupId) return;
      set({
        calendarSources
      });
    },

  addCalendarSource:
    async (source) => {
      const familyGroupId =
        get().familyGroupId;

      if (!familyGroupId) return;

      const sourceId =
        source.id || crypto.randomUUID();

      const calendarSource = {
        id: sourceId,

        name:
          source.name,

        category:
          source.category ||
          "general",

        type:
          source.type ||
          "ics",

        syncUrl:
          source.syncUrl ||
          "",

        enabled: true,

        autoSync:
          source.autoSync ??
          true,

        lastSync: null,

        visibility: {
          ...DEFAULT_VISIBILITY,
          ...(source.visibility ||
            {})
        },

        createdAt:
          Date.now()
      };

      await setDoc(
        doc(
          db,
          "familyGroups",
          familyGroupId,
          "calendarSources",
          sourceId
        ),
        calendarSource
      );

      set((state) => ({
        calendarSources: [
          ...state.calendarSources,
          calendarSource
        ]
      }));
    },

  updateCalendarSource:
    async (
      sourceId,
      updates
    ) => {
      const familyGroupId =
        get().familyGroupId;

      if (
        !familyGroupId ||
        !sourceId
      ) {
        return;
      }

      await updateDoc(
        doc(
          db,
          "familyGroups",
          familyGroupId,
          "calendarSources",
          sourceId
        ),
        updates
      );

      set((state) => ({
        calendarSources:
          state.calendarSources.map(
            (source) =>
              source.id ===
              sourceId
                ? {
                    ...source,
                    ...updates
                  }
                : source
          )
      }));
    },

  deleteCalendarSource:
    async (sourceId) => {
      const familyGroupId =
        get().familyGroupId;

      if (
        !familyGroupId ||
        !sourceId
      ) {
        return;
      }

      const sourceRef = doc(db, "familyGroups", familyGroupId, "calendarSources", sourceId);
      const originalSource = await getDoc(sourceRef);
      if (!originalSource.exists()) throw new Error("The calendar source no longer exists.");
      const [imported, hidden, custom] = await Promise.all([
        getDocs(collection(db, "familyGroups", familyGroupId, "importedEvents")),
        getDocs(collection(db, "familyGroups", familyGroupId, "hiddenImportedEvents")),
        getDocs(collection(db, "familyGroups", familyGroupId, "customEvents"))
      ]);
      const sourceEvents = imported.docs.filter((item) => item.data().sourceId === sourceId);
      const sourceHidden = hidden.docs.filter((item) => item.data().sourceId === sourceId);
      const linked = custom.docs.filter((item) => {
        try {
          const key = JSON.parse(item.data().holidayLink?.key || "null");
          return Array.isArray(key) && key[0] === "imported" && key[1] === sourceId;
        } catch (error) {
          console.warn("Cannot interpret calendar holiday link", error);
          return false;
        }
      });
      await runTransaction(db, async (transaction) => {
        const [current, ...linkedCurrent] = await Promise.all([
          transaction.get(sourceRef), ...linked.map((item) => transaction.get(item.ref))
        ]);
        if (!current.exists() || (current.data().linkRevision || 0) !== (originalSource.data().linkRevision || 0) ||
            linkedCurrent.some((item, index) => !item.exists() || item.data().holidayLink?.key !== linked[index].data().holidayLink?.key)) {
          throw new Error("The calendar source or its links changed. Reload and try again.");
        }
        transaction.delete(sourceRef);
        [...sourceEvents, ...sourceHidden].forEach((item) => transaction.delete(item.ref));
        linked.forEach((item) => transaction.update(item.ref, { holidayLink: null }));
      });

      customEventsRevision += 1;
      if (get().familyGroupId !== familyGroupId) return;
      set((state) => ({
        calendarSources:
          state.calendarSources.filter(
            (source) =>
              source.id !==
              sourceId
          ),
        importedEvents: state.importedEvents.filter((item) => item.sourceId !== sourceId),
        hiddenImportedEvents: state.hiddenImportedEvents.filter((item) => item.sourceId !== sourceId),
        customEvents: state.customEvents.map((item) =>
          linked.some((entry) => entry.id === item.id) ? { ...item, holidayLink: null } : item)
      }));
    },

  toggleCalendarSource:
    async (sourceId) => {
      const source =
        get().calendarSources.find(
          (s) =>
            s.id === sourceId
        );

      if (!source) return;

      await get()
        .updateCalendarSource(
          sourceId,
          {
            enabled:
              !source.enabled
          }
        );
    },

  updateSourceVisibility:
    async (
      sourceId,
      visibility
    ) => {
      await get()
        .updateCalendarSource(
          sourceId,
          {
            visibility
          }
        );
    },

  // =========================================================
  // IMPORTED EVENTS
  // =========================================================

  loadImportedEvents:
    async () => {
      const familyGroupId =
        get().familyGroupId;

      if (!familyGroupId) return;

      const [snapshot, hidden] =
        await Promise.all([getDocs(
          collection(
            db,
            "familyGroups",
            familyGroupId,
            "importedEvents"
          )
        ), getDocs(collection(db, "familyGroups", familyGroupId, "hiddenImportedEvents"))]);

      const importedEvents =
        snapshot.docs.map(
          (doc) => ({
            id: doc.id,
            ...doc.data()
          })
        );

  

      if (get().familyGroupId !== familyGroupId) return;
      set({ importedEvents, hiddenImportedEvents: hidden.docs.map((item) => ({ ...item.data(), id: item.id })) });
    },

  hideImportedEvent: async (event) => {
    const familyId = get().familyGroupId;
    if (!familyId || !event.sourceId || !event.externalId || event.inferred) {
      throw new Error("This imported event has no stable external identity.");
    }
    const id = await importedIdentity(event.sourceId, event.externalId, event.recurrenceId || "");
    const record = { sourceId: event.sourceId, externalId: event.externalId, recurrenceId: event.recurrenceId || "" };
    const sourceRef = doc(db, "familyGroups", familyId, "calendarSources", event.sourceId);
    await runTransaction(db, async (transaction) => {
      const source = await transaction.get(sourceRef);
      if (!source.exists()) throw new Error("The calendar source no longer exists.");
      transaction.set(doc(db, "familyGroups", familyId, "hiddenImportedEvents", id), record);
      transaction.update(sourceRef, { linkRevision: (source.data().linkRevision || 0) + 1 });
    });
    if (get().familyGroupId !== familyId) return;
    set((state) => ({ hiddenImportedEvents: [...state.hiddenImportedEvents.filter((item) => item.id !== id), { ...record, id }] }));
  },

  saveImportedEvents:
    async (
      sourceId,
      events
    ) => {
      const familyGroupId =
        get().familyGroupId;

      if (!familyGroupId) return;

      const sourceRef = doc(db, "familyGroups", familyGroupId, "calendarSources", sourceId);
      const originalSource = await getDoc(sourceRef);
      if (!originalSource.exists()) throw new Error("The calendar source no longer exists.");
      const snapshot =
        await getDocs(
          collection(
            db,
            "familyGroups",
            familyGroupId,
            "importedEvents"
          )
        );

      const sourceEvents =
        snapshot.docs.filter(
          (doc) =>
            doc.data()
              .sourceId ===
            sourceId
        );

      const existing = new Map(sourceEvents.map((item) => [
        JSON.stringify([item.data().externalId || "", item.data().recurrenceId || ""]), item.id
      ]));
      const identities = new Set();
      const next = await Promise.all(events.map(async (event) => {
        if (event.sourceId !== sourceId) throw new Error("Imported event belongs to another source.");
        const identity = JSON.stringify([event.externalId || "", event.recurrenceId || ""]);
        if (event.externalId && identities.has(identity)) throw new Error("Import contains duplicate event identities.");
        if (event.externalId) identities.add(identity);
        const id = event.externalId
          ? existing.get(identity) || await importedIdentity(sourceId, event.externalId, event.recurrenceId || "")
          : crypto.randomUUID();
        return { ...event, id };
      }));
      const nextIds = new Set(next.map((event) => event.id));
      const removed = sourceEvents.filter((item) => !nextIds.has(item.id));
      const removedIds = new Set(removed.flatMap((item) => [item.id, `school-break-${item.id}`]));
      const custom = removed.length ? await getDocs(collection(db, "familyGroups", familyGroupId, "customEvents")) : { docs: [] };
      const linked = custom.docs.filter((item) => {
        const target = holidayTarget(item.data().holidayLink);
        if (target?.collection !== "calendarSources" || target.id !== sourceId) return false;
        const key = JSON.parse(item.data().holidayLink.key);
        return removedIds.has(key[2]);
      });
      await runTransaction(db, async (transaction) => {
        const [current, ...linkedCurrent] = await Promise.all([
          transaction.get(sourceRef), ...linked.map((item) => transaction.get(item.ref))
        ]);
        if (!current.exists() || (current.data().linkRevision || 0) !== (originalSource.data().linkRevision || 0) ||
            linkedCurrent.some((item, index) => !item.exists() || item.data().holidayLink?.key !== linked[index].data().holidayLink?.key)) {
          throw new Error("The calendar source or its links changed. Reload and retry synchronization.");
        }
        removed.forEach((item) => transaction.delete(item.ref));
        next.forEach((event) => transaction.set(doc(db, "familyGroups", familyGroupId, "importedEvents", event.id), event));
        linked.forEach((item) => transaction.update(item.ref, { holidayLink: null }));
        transaction.update(sourceRef, { linkRevision: (current.data().linkRevision || 0) + 1 });
      });

      customEventsRevision += linked.length ? 1 : 0;
      if (get().familyGroupId !== familyGroupId) return;
      set((state) => ({
        importedEvents: [
          ...state.importedEvents.filter(
            (event) =>
              event.sourceId !==
              sourceId
          ),
          ...next
        ],
        customEvents: (state.customEvents || []).map((item) =>
          linked.some((entry) => entry.id === item.id) ? { ...item, holidayLink: null } : item)
      }));
    },

  // =========================================================
  // CUSTOM EVENTS
  // =========================================================

  loadCustomEvents:
    async () => {
      const familyGroupId =
        get().familyGroupId;

      if (!familyGroupId) return;

      const revision = customEventsRevision;
      const snapshot =
        await getDocs(
          collection(
            db,
            "familyGroups",
            familyGroupId,
            "customEvents"
          )
        );

      if (get().familyGroupId !== familyGroupId || revision !== customEventsRevision) return;

      const customEvents =
        snapshot.docs.map(
          (doc) => ({
            id: doc.id,
            ...doc.data()
          })
        );

      set({
        customEvents
      });
    },

addEvent: async (event) => {
  return get().addCustomEvent({
    category: ["countdown"],
    ...event
  });
},

  addCustomEvent:
    async ({
      name,
      date,
      image = "",
      description = "",
      category = ["family"],
      categories: eventCategories,
      countdownType = "",
      ...details
    }) => {

      console.log({
        category,
        countdownType
      });
      
      const familyGroupId =
        get().familyGroupId;

      const userId =
        get().user?.uid;

      if (!familyGroupId) return;

      const categories = [
        ...new Set([
          ...(eventCategories || category || []),
          "family"
        ])
      ];

      const targetDate = new Date(date);

      const numberOfDaysUntil =
        getNumberOfDaysUntilDate(
          targetDate
        );

      const eventId =
        crypto.randomUUID();

const event = {
  ...details,

  id: eventId,

  name,

  description,

  image,

  date: targetDate.toISOString(),

  dateType: "fixed",

  category:
    categories[0],

  categories,

  sourceId: userId,

  countdownType,

  show: true,

  source: "user",

  sourceType: "custom",

  visibilityWhen: details.visibilityWhen ?? "always",

  visibility: {
    ...DEFAULT_VISIBILITY,
    countdowns: true,
    ...details.visibility
  },

  numberOfDaysUntil,

  withinOneMonth:
    numberOfDaysUntil <= 31,

  withinThreeMonths:
    numberOfDaysUntil <= 92,

  withinSixMonths:
    numberOfDaysUntil <= 183,

  withinTwelveMonths:
    numberOfDaysUntil <= 365,

  createdAt: Date.now(),

  createdBy: userId
};

      const eventRef = doc(db, "familyGroups", familyGroupId, "customEvents", eventId);
      const target = holidayTarget(event.holidayLink);
      if (target) {
        const parentRef = doc(db, "familyGroups", familyGroupId, target.collection, target.id);
        await runTransaction(db, async (transaction) => {
          const parent = await transaction.get(parentRef);
          if (!parent.exists()) throw new Error("The linked holiday no longer exists.");
          transaction.update(parentRef, { linkRevision: (parent.data().linkRevision || 0) + 1 });
          transaction.set(eventRef, event);
        });
      } else {
        await setDoc(eventRef, event);
      }

      customEventsRevision += 1;
      if (get().familyGroupId !== familyGroupId) return;
      set((state) => ({
        customEvents: [
          ...state.customEvents,
          event
        ]
      }));
    },

  updateCustomEvent:
    async (
      eventId,
      updates
    ) => {
      const familyGroupId =
        get().familyGroupId;

      if (
        !familyGroupId ||
        !eventId
      ) {
        throw new Error("Cannot update a calendar event without a family and event ID.");
      }

      const eventRef = doc(db, "familyGroups", familyGroupId, "customEvents", eventId);
      const target = holidayTarget(updates.holidayLink);
      if (target) {
        if (target.collection === "customEvents" && target.id === eventId) throw new Error("An event cannot link to itself.");
        const parentRef = doc(db, "familyGroups", familyGroupId, target.collection, target.id);
        await runTransaction(db, async (transaction) => {
          const [current, parent] = await Promise.all([transaction.get(eventRef), transaction.get(parentRef)]);
          if (!current.exists() || !parent.exists()) throw new Error("The event or linked holiday no longer exists.");
          if (current.data().holidayLink?.key !== updates.holidayLink.key) {
            throw new Error("The event's holiday link changed. Reload the calendar before editing.");
          }
          transaction.update(eventRef, updates);
        });
      } else {
        await updateDoc(eventRef, updates);
      }

      customEventsRevision += 1;
      if (get().familyGroupId !== familyGroupId) return;
      set((state) => ({
        customEvents:
          state.customEvents.map(
            (event) =>
              event.id ===
              eventId
                ? {
                    ...event,
                    ...updates
                  }
                : event
          )
      }));
    },

  deleteCustomEvent:
    async (
      eventId
    ) => {
      return get().deleteEventWithLinks(eventId, false);
    },

  deleteEventWithLinks: async (eventId, deleteLinked) => {
    const familyId = get().familyGroupId;
    if (!familyId || !eventId) throw new Error("Cannot delete the event without a family and event ID.");
    const snapshot = await getDocs(collection(db, "familyGroups", familyId, "customEvents"));
    const records = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
    const parent = records.find((item) => item.id === eventId);
    if (!parent) throw new Error("The event no longer exists.");
    const keyFor = (item) => JSON.stringify(["custom", item.sourceId || "", item.id]);
    const linked = [];
    const keys = new Set([keyFor(parent)]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const item of records) {
        if (item.id !== eventId && !linked.some((entry) => entry.id === item.id) &&
            keys.has(item.holidayLink?.key)) {
          linked.push(item);
          keys.add(keyFor(item));
          changed = true;
        }
      }
    }
    const direct = linked.filter((item) => item.holidayLink?.key === keyFor(parent));
    const embedded = deleteLinked ? [] : (parent.childEvents || []);
    if (embedded.some((item) => !item.date)) {
      throw new Error("A timeline item has no date. Add its date before preserving it as a separate event.");
    }
    const added = [];
    embedded.forEach((item) => {
      const id = crypto.randomUUID();
      added.push({
        ...item, id, name: item.name?.trim() || item.label || "Activity",
        eventType: item.type || "other", source: "user", sourceType: "custom",
        sourceId: parent.sourceId || "", holidayLink: null, isAllDay: false,
        categories: [item.type || "other", "family"], visibility: { ...DEFAULT_VISIBILITY, countdowns: false },
        createdAt: Date.now()
      });
    });
    const affected = [parent, ...(deleteLinked ? linked : direct)];
    await runTransaction(db, async (transaction) => {
      const current = await Promise.all(affected.map((item) =>
        transaction.get(doc(db, "familyGroups", familyId, "customEvents", item.id))));
      current.forEach((item, index) => {
        const previous = affected[index];
        if (!item.exists() || (item.data().linkRevision || 0) !== (previous.linkRevision || 0) ||
            item.data().holidayLink?.key !== previous.holidayLink?.key ||
            (index === 0 && JSON.stringify(item.data().childEvents || []) !== JSON.stringify(previous.childEvents || []))) {
          throw new Error("The event or its links changed. Reload the calendar before deleting.");
        }
      });
      transaction.delete(doc(db, "familyGroups", familyId, "customEvents", eventId));
      if (deleteLinked) {
        linked.forEach((item) => transaction.delete(doc(db, "familyGroups", familyId, "customEvents", item.id)));
      } else {
        direct.forEach((item) => transaction.update(doc(db, "familyGroups", familyId, "customEvents", item.id), { holidayLink: null }));
        added.forEach((item) => transaction.set(doc(db, "familyGroups", familyId, "customEvents", item.id), item));
      }
    });
    customEventsRevision += 1;
    if (get().familyGroupId !== familyId) return;
    const deletedIds = new Set([eventId, ...(deleteLinked ? linked.map((item) => item.id) : [])]);
    const detachedIds = new Set(deleteLinked ? [] : direct.map((item) => item.id));
    set((state) => ({
      customEvents: [
        ...state.customEvents.filter((item) => !deletedIds.has(item.id))
          .map((item) => detachedIds.has(item.id) ? { ...item, holidayLink: null } : item),
        ...added
      ]
    }));
  },

  deleteEmbeddedEvent: async (parent, childId) => {
    if (!parent?.id || !childId) throw new Error("Cannot delete the timeline item.");
    const familyId = get().familyGroupId;
    if (!familyId) throw new Error("Cannot delete the timeline item without a family.");
    const ref = doc(db, "familyGroups", familyId, "customEvents", parent.id);
    let childEvents;
    await runTransaction(db, async (transaction) => {
      const current = await transaction.get(ref);
      if (!current.exists()) throw new Error("The parent event no longer exists.");
      childEvents = (current.data().childEvents || []).filter((item) => item.id !== childId);
      transaction.update(ref, { childEvents });
    });
    customEventsRevision += 1;
    if (get().familyGroupId !== familyId) return;
    set((state) => ({ customEvents: state.customEvents.map((item) =>
      item.id === parent.id ? { ...item, childEvents } : item) }));
  },

  // =========================================================
  // CLUB EVENTS
  // =========================================================

  loadClubEvents: async () => {
    const { familyGroupId, activeChild } = get();

    if (!familyGroupId || !activeChild) {
      throw new Error(
        "Select a child before loading club events."
      );
    }

    const revision = clubEventsRevision;

    const snapshot = await getDocs(
      collection(
        db,
        "familyGroups",
        familyGroupId,
        "clubEvents"
      )
    );

    if (
      get().familyGroupId !== familyGroupId ||
      get().activeChild !== activeChild
    ) {
      return;
    }

    // Prevent stale reads from replacing newer changes.
    if (revision !== clubEventsRevision) {
      return get().loadClubEvents();
    }

    const clubEvents = snapshot.docs.map((item) => ({
      ...item.data(),
      id: item.id,
    }));

    set({ clubEvents });
  },

  saveClubEvent: async (event) => {
    const {
      familyGroupId,
      activeChild,
      user,
    } = get();

    if (!familyGroupId || !activeChild) {
      throw new Error(
        "Select a child before saving a club event."
      );
    }

    if (!event || typeof event !== "object") {
      throw new Error("Invalid club event.");
    }

    const {
      id,
      childId,
      sportId,
      clubId,
      title,
      type,
      icon = "",
      startDate,
      endDate,
      startTime = "",
      endTime = "",
      location = "",
      description = "",
      bookingRequired = false,
      bookingUrl = "",
      cost = null,
      participation = "none",
    } = event;

    // ---------------------------------------------------------
    // VALIDATION
    // ---------------------------------------------------------

    const allowedTypes = [
      "competition",
      "exam",
      "performance",
      "camp",
      "special",
      "other",
    ];

    const allowedParticipation = [
      "none",
      "interested",
      "registered",
      "attending",
      "not_attending",
    ];

    if (
      childId !== activeChild ||
      !sportId ||
      !clubId
    ) {
      throw new Error(
        "The event must belong to the selected child and club."
      );
    }

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 150
    ) {
      throw new Error(
        "Enter a valid event name."
      );
    }

    if (!allowedTypes.includes(type)) {
      throw new Error(
        "Select a valid event type."
      );
    }

    const finalEndDate = endDate || startDate;

    if (
      !validDateKey(startDate) ||
      !validDateKey(finalEndDate) ||
      finalEndDate < startDate
    ) {
      throw new Error(
        "Enter a valid event date range."
      );
    }

    const validTime = (value) =>
      typeof value === "string" &&
      (
        value === "" ||
        /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
      );

    if (
      !validTime(startTime) ||
      !validTime(endTime)
    ) {
      throw new Error(
        "Enter a valid event time."
      );
    }

    if (
      startTime &&
      endTime &&
      startDate === finalEndDate &&
      endTime < startTime
    ) {
      throw new Error(
        "The end time cannot be before the start time."
      );
    }

    if (
      typeof location !== "string" ||
      location.length > 250 ||
      typeof description !== "string" ||
      description.length > 2000
    ) {
      throw new Error(
        "Event details are too long."
      );
    }

    if (
      typeof bookingRequired !== "boolean" ||
      typeof bookingUrl !== "string" ||
      bookingUrl.length > 2000
    ) {
      throw new Error(
        "Invalid booking information."
      );
    }

    if (bookingUrl.trim()) {
      try {
        const url = new URL(bookingUrl.trim());

        if (
          url.protocol !== "https:" &&
          url.protocol !== "http:"
        ) {
          throw new Error("Unsupported booking URL.");
        }
      } catch {
        throw new Error(
          "Enter a valid booking URL."
        );
      }
    }

    if (!allowedParticipation.includes(participation)) {
      throw new Error(
        "Select a valid participation status."
      );
    }

    const finalCost =
      cost === null ||
      cost === undefined ||
      cost === ""
        ? null
        : Number(cost);

    if (
      finalCost !== null &&
      (
        !Number.isFinite(finalCost) ||
        finalCost < 0 ||
        Math.round(finalCost * 100) !== finalCost * 100
      )
    ) {
      throw new Error(
        "Enter a valid event cost."
      );
    }

    // ---------------------------------------------------------
    // CREATE OR UPDATE
    // ---------------------------------------------------------

    const eventId = id || crypto.randomUUID();

    const eventRef = doc(
      db,
      "familyGroups",
      familyGroupId,
      "clubEvents",
      eventId
    );

    const now = Date.now();

    const record = {
      childId,
      sportId,
      clubId,

      title: title.trim(),
      type,
      icon,

      startDate,
      endDate: finalEndDate,

      startTime,
      endTime,

      location: location.trim(),
      description: description.trim(),

      bookingRequired,
      bookingUrl: bookingUrl.trim(),

      cost: finalCost,
      participation,

      source: "family",

      updatedAt: now,
      updatedBy: user?.uid || null,
    };

    // A club-published event must not be overwritten
    // through the family-managed event form.
    await runTransaction(db, async (transaction) => {
      const existing = await transaction.get(eventRef);

      if (id && !existing.exists()) {
        throw new Error(
          "The event no longer exists. Reload and try again."
        );
      }

      if (existing.exists()) {
        const previous = existing.data();

        if (previous.source === "club") {
          throw new Error(
            "Club-published events cannot be edited here."
          );
        }

        if (
          previous.childId !== activeChild ||
          previous.sportId !== sportId ||
          previous.clubId !== clubId
        ) {
          throw new Error(
            "The event belongs to a different child or club."
          );
        }

        transaction.set(eventRef, {
          ...record,
          createdAt: previous.createdAt || now,
          createdBy: previous.createdBy || user?.uid || null,
        });
      } else {
        transaction.set(eventRef, {
          ...record,
          createdAt: now,
          createdBy: user?.uid || null,
        });
      }
    });

    clubEventsRevision += 1;

    if (
      get().familyGroupId !== familyGroupId ||
      get().activeChild !== activeChild
    ) {
      return;
    }

    // Preserve creation metadata in local state.
    const previousEvent = get().clubEvents.find(
      (item) => item.id === eventId
    );

    const savedEvent = {
      ...record,
      id: eventId,
      createdAt: previousEvent?.createdAt || now,
      createdBy:
        previousEvent?.createdBy || user?.uid || null,
    };

    set((state) => ({
      clubEvents: [
        ...state.clubEvents.filter(
          (item) => item.id !== eventId
        ),
        savedEvent,
      ],
    }));

    return savedEvent;
  },

  deleteClubEvent: async (id) => {
    const {
      familyGroupId,
      activeChild,
    } = get();

    if (
      !familyGroupId ||
      !activeChild ||
      !id
    ) {
      throw new Error(
        "Cannot delete the club event."
      );
    }

    const eventRef = doc(
      db,
      "familyGroups",
      familyGroupId,
      "clubEvents",
      id
    );

    await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(eventRef);

      if (!snapshot.exists()) {
        throw new Error(
          "The event no longer exists."
        );
      }

      const event = snapshot.data();

      if (event.source === "club") {
        throw new Error(
          "Club-published events cannot be deleted here."
        );
      }

      if (event.childId !== activeChild) {
        throw new Error(
          "The event belongs to a different child."
        );
      }

      transaction.delete(eventRef);
    });

    clubEventsRevision += 1;

    if (
      get().familyGroupId !== familyGroupId ||
      get().activeChild !== activeChild
    ) {
      return;
    }

    set((state) => ({
      clubEvents: state.clubEvents.filter(
        (item) => item.id !== id
      ),
    }));
  },

  // =========================================================
  // SYNC
  // =========================================================

  syncCalendarSource:
    async (
      sourceId
    ) => {
      const source =
        get().calendarSources.find(
          (source) =>
            source.id ===
            sourceId
        );

      if (
        !source ||
        !source.enabled ||
        source.type !==
          "ics"
      ) {
        return;
      }

      try {
        const response =
          await fetch(
            source.syncUrl
          );

        if (
          !response.ok
        ) {
          throw new Error(
            "Failed to download ICS file"
          );
        }

        const icsText =
          await response.text();

        if (!/BEGIN:VCALENDAR/i.test(icsText) || !/END:VCALENDAR/i.test(icsText)) {
          throw new Error("The source did not return a complete calendar.");
        }

        const events =
          parseICS(
            icsText,
            source
          );

        await get()
          .saveImportedEvents(
            source.id,
            events
          );

        await get()
          .updateCalendarSource(
            source.id,
            {
              lastSync:
                Date.now()
            }
          );
      } catch (error) {
        console.error(
          `Failed syncing ${source.name}`,
          error
        );
        throw error;
      }
    },

  syncAllCalendarSources:
    async () => {
      const sources =
        get().calendarSources;

      set({
        isSyncingCalendars: true
      });

      try {
        const activeSources =
          sources.filter(
            (source) =>
              source.enabled &&
              source.type ===
                "ics"
          );

        for (const source of activeSources) {
          await get()
            .syncCalendarSource(
              source.id
            );
        }

        set({
          lastCalendarSync:
            Date.now()
        });
      } finally {
        set({
          isSyncingCalendars: false
        });
      }
    },

  // =========================================================
  // RESET
  // =========================================================

  // =========================================================
  // RESET
  // =========================================================

    clearCalendarSyncData: () => {
      customEventsRevision += 1;
      sportsCalendarRevision += 1;
      clubEventsRevision += 1;

      set({
        customEvents: [],
        bankHolidays: [],
        calendarSources: [],
        importedEvents: [],
        hiddenImportedEvents: [],
        attendanceOverrides: [],
        clubClosures: [],
        clubEvents: [],
        isSyncingCalendars: false,
        lastCalendarSync: null,
      });
    }
  });
};