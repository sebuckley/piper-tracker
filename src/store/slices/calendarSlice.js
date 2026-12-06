import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc
} from "firebase/firestore";

import {
  getBankHolidays
} from "../../services/bankHolidays";

import {
  mapBankHoliday
} from "../../services/mapBankHolidays";

import { parseICS } from "../../services/parseICS";

import {
  enrichDate, getNumberOfDaysUntilDate
} from "../../utils/dates";

import { db } from "../../hooks/firebaseConfig";

const DEFAULT_VISIBILITY = {
  agenda: true,
  week: true,
  month: true,
  year: true,
  countdowns: false
};

export const createCalendarSyncSlice = (
  set,
  get
) => {
  let customEventsRevision = 0;
  return ({
  // =========================================================
  // STATE
  // =========================================================

  customEvents: [],

  bankHolidays: [],

  calendarSources: [],

  importedEvents: [],

  isSyncingCalendars: false,

  lastCalendarSync: null,

  // =========================================================
  // SELECTORS
  // =========================================================

  getCalendarEvents: () => {
    return [
      ...get().customEvents,
      ...get().bankHolidays,
      ...get().importedEvents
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

      await deleteDoc(
        doc(
          db,
          "familyGroups",
          familyGroupId,
          "calendarSources",
          sourceId
        )
      );

      set((state) => ({
        calendarSources:
          state.calendarSources.filter(
            (source) =>
              source.id !==
              sourceId
          )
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

      const snapshot =
        await getDocs(
          collection(
            db,
            "familyGroups",
            familyGroupId,
            "importedEvents"
          )
        );

      const importedEvents =
        snapshot.docs.map(
          (doc) => ({
            id: doc.id,
            ...doc.data()
          })
        );

  

      set({
        importedEvents
      });
    },

  saveImportedEvents:
    async (
      sourceId,
      events
    ) => {
      const familyGroupId =
        get().familyGroupId;

      if (!familyGroupId) return;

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

      await Promise.all(
        sourceEvents.map(
          (eventDoc) =>
            deleteDoc(
              eventDoc.ref
            )
        )
      );

      await Promise.all(
        events.map((event) =>
          setDoc(
            doc(
              db,
              "familyGroups",
              familyGroupId,
              "importedEvents",
              event.id
            ),
            event
          )
        )
      );

      set((state) => ({
        importedEvents: [
          ...state.importedEvents.filter(
            (event) =>
              event.sourceId !==
              sourceId
          ),
          ...events
        ]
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

  visibilityWhen: "always",

  visibility: {
    ...DEFAULT_VISIBILITY,
    countdowns: true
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

      await setDoc(
        doc(
          db,
          "familyGroups",
          familyGroupId,
          "customEvents",
          eventId
        ),
        event
      );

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

      await updateDoc(
        doc(
          db,
          "familyGroups",
          familyGroupId,
          "customEvents",
          eventId
        ),
        updates
      );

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
      const familyGroupId =
        get().familyGroupId;

      if (
        !familyGroupId ||
        !eventId
      ) {
        return;
      }

      await deleteDoc(
        doc(
          db,
          "familyGroups",
          familyGroupId,
          "customEvents",
          eventId
        )
      );

      customEventsRevision += 1;
      if (get().familyGroupId !== familyGroupId) return;
      set((state) => ({
        customEvents:
          state.customEvents.filter(
            (event) =>
              event.id !==
              eventId
          )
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

  clearCalendarSyncData:
    () => {
      customEventsRevision += 1;
      set({
        customEvents: [],
        bankHolidays: [],
        calendarSources:
          [],
        importedEvents: [],
        isSyncingCalendars: false,
        lastCalendarSync:
          null
      });
    }
  });
};