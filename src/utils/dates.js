
import {
  easterGenerator,
  goodFridayGenerator,
  palmSundayGenerator,
  maundyThursdayGenerator,
  holySaturdayGenerator,
  easterMondayGenerator,
  ascensionDayGenerator,
  pentecostGenerator,
  ashWednesdayGenerator,

} from "./dateGenerater/christianGenerator";

import {
  vesakGenerator,
  maghaPujaGenerator
} from "./dateGenerater/bhuddistGenerator";

import {
  diwaliGenerator,
  holiGenerator
} from "./dateGenerater/hinduGenarator";

import {
  ramadanGenerator,
  eidAlFitrGenerator,
  eidAlAdhaGenerator
} from "./dateGenerater/islamicGenerators";

import {
  roshHashanahGenerator,
  yomKippurGenerator,
  hanukkahGenerator,
  passoverGenerator
} from "./dateGenerater/jewishGenerator";

import {
  vaisakhiGenerator,
  guruNanakGurpurabGenerator
} from "./dateGenerater/sikhGenerator";

/* ---------------------------------------------------------
 * GENERATOR REGISTRY
 * --------------------------------------------------------- */


export const dateGenerators = {
  easter: easterGenerator,
  goodFriday:goodFridayGenerator,
  palmSunday: palmSundayGenerator,
  maundyThursday: maundyThursdayGenerator,
  holySaturday: holySaturdayGenerator,
  easterMonday: easterMondayGenerator,
  ascensionDay: ascensionDayGenerator,
  pentecost: pentecostGenerator,
  ashWednesday: ashWednesdayGenerator,
  vesak:vesakGenerator,
  maghaPuja:maghaPujaGenerator,
  diwali:diwaliGenerator,
  holi:holiGenerator,
  ramadan: ramadanGenerator,
  eidAlFitr: eidAlFitrGenerator,
  eidAlAdha: eidAlAdhaGenerator,
  roshHashanah: roshHashanahGenerator,
  yomKippur: yomKippurGenerator,
  hanukkah: hanukkahGenerator,
  passover: passoverGenerator,
  vaisakhi: vaisakhiGenerator,
  guruNanakGurpurab: guruNanakGurpurabGenerator
};

export const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

/* ---------------------------------------------------------
 * CATEGORIES
 * --------------------------------------------------------- */

export const DATE_CATEGORIES = {
  PUBLIC_HOLIDAY:
    "publicHoliday",

  BANK_HOLIDAY:
    "bankHoliday",

  CHRISTIAN:
    "christian",

  ISLAMIC:
    "islamic",

  JEWISH:
    "jewish",

  HINDU:
    "hindu",

  BUDDHIST:
    "buddhist",

  SIKH:
    "sikh",

  SCHOOL_HOLIDAY:
    "schoolHoliday",

  FAMILY:
    "family",

  BIRTHDAY:
    "birthday",

  CUSTOM:
    "custom",

  IMPORTED:
    "imported"
};

export const DATE_RELIGIONS = {
  CHRISTIAN: "christian",
  ISLAM: "islamic",
  JEWISH: "jewish",
  HINDU: "hindu",
  BUDDHIST: "buddhist",
  SIKH: "sikh"
};

export const RELIGIOUS_CATEGORIES = [
  DATE_CATEGORIES.CHRISTIAN,
  DATE_CATEGORIES.ISLAMIC,
  DATE_CATEGORIES.JEWISH,
  DATE_CATEGORIES.HINDU,
  DATE_CATEGORIES.BUDDHIST,
  DATE_CATEGORIES.SIKH
];

/* ---------------------------------------------------------
 * VISIBILITY
 * --------------------------------------------------------- */

export const VISIBILITY = {
  ALWAYS: "always",
  ONE_MONTH: "oneMonth",
  THREE_MONTHS: "threeMonths",
  SIX_MONTHS: "sixMonths",
  TWELVE_MONTHS: "twelveMonths"
};

export function getEventPriority(event) {
  // Christmas from christianEvents should always win
  if (
    event.categories?.includes(
      DATE_CATEGORIES.CHRISTIAN
    )
  ) {
    return 100;
  }

  if (
    event.categories?.includes(
      DATE_CATEGORIES.ISLAMIC
    )
  ) {
    return 100;
  }

  if (
    event.categories?.includes(
      DATE_CATEGORIES.HINDU
    )
  ) {
    return 100;
  }

  if (
    event.categories?.includes(
      DATE_CATEGORIES.SIKH
    )
  ) {
    return 100;
  }

  if (
    event.categories?.includes(
      DATE_CATEGORIES.JEWISH
    )
  ) {
    return 100;
  }

  if (
    event.categories?.includes(
      DATE_CATEGORIES.BUDDHIST
    )
  ) {
    return 100;
  }

  if (
    event.categories?.includes(
      DATE_CATEGORIES.PUBLIC_HOLIDAY
    )
  ) {
    return 10;
  }

  return 0;
}

export const DAY_THEMES = {

  default: {
    header: "#b300ff",
    background: "#ffffff",
    border: "#e5e7eb",
    text: "#1f2a44",
    icon: null,
  },

  publicHoliday: {
    header: "#111827",
    background: "#fafafa",
    border: "#111827",
    text: "#111827",
    icon: "🏛️",
  },

  christmas: {
    header: "#991b1b",
    background: "#fef2f2",
    border: "#991b1b",
    text: "#7f1d1d",
    icon: "🎄",
  },

  newYear: {
    header: "#d4af37",
    background: "#fffbeb",
    border: "#d4af37",
    text: "#92400e",
    icon: "🎆",
  },

  holiday: {
    header: "#2563eb",
    background: "#eff6ff",
    border: "#2563eb",
    text: "#1e40af",
    icon: "☀️",
  },

  trip: {
    header: "#0891b2",
    background: "#ecfeff",
    border: "#0891b2",
    text: "#0e7490",
    icon: "✈️",
  },

  schoolHoliday: {
    header: "#16a34a",
    background: "#f0fdf4",
    border: "#16a34a",
    text: "#15803d",
    icon: "📚",
  },

  schoolReturn: {
    header: "#4f46e5",
    background: "#eef2ff",
    border: "#4f46e5",
    text: "#3730a3",
    icon: "🎒",
  },

  religiousHoliday: {
    header: "#c2410c",
    background: "#fff7ed",
    border: "#c2410c",
    text: "#c2410c",
    icon: "✝️",
  },

  easter: {
    header: "#0066cc",
    background: "#eff6ff",
    border: "#0066cc",
    text: "#1e40af",
    icon: "🐣",
  },

  birthday: {
    header: "#d97706",
    background: "#fffbeb",
    border: "#d97706",
    text: "#d97706",
    icon: "🎂",
  },
};

export const getThemeType = (item) => {


  const name = getObservedHolidayName(item).toLowerCase();
  const categories = [
    ...(Array.isArray(item.categories) ? item.categories : []),
    ...(Array.isArray(item.category) ? item.category : item.category ? [item.category] : []),
    item.eventType,
  ];

  if (name === "christmas eve") return "christmas";
  if (name === "christmas day") return "christmas";
  if (name === "boxing day") return "christmas";

  if (name === "new year's eve") return "newYear";
  if (name === "new year's day") return "newYear";
  if (name === "new year’s day") return "newYear";

  if (name === "all saints' day") return "religiousHoliday";
  if (name === "epiphany") return "religiousHoliday";
  if (name === "ash wednesday") return "religiousHoliday";
  if (name === "palm sunday") return "easter";
  if (name === "maundy thursday") return "easter";
  if (name === "ash wednesday") return "religiousHoliday";
  if (name === "good friday") return "easter";
  if (name === "holy saturday") return "easter";
  if (name === "easter sunday") return "easter";
  if (name === "easter monday") return "publicHoliday";
  if (name === "ascension day") return "religiousHoliday";
  if (name === "pentecost") return "religiousHoliday";

  if (categories.includes("holiday")) return "holiday";
  if (categories.includes("trip") || categories.includes("weekendAway")) return "trip";
  if (item.source === "bankHoliday" && categories.includes("bankHoliday")) return "publicHoliday";
  if (categories.includes("schoolHoliday") &&
      /\b(?:back to school|school returns?|pupils? returns?)\b/i.test(name)) return "schoolReturn";
  if (categories.includes("schoolHoliday")) return "schoolHoliday";
  if (categories.includes("religiousHoliday") || item.religions?.length) return "religiousHoliday";
  if (categories.includes("bankHoliday") || categories.includes("publicHoliday")) return "publicHoliday";
  if (categories.includes("birthday")) return "birthday";

  return "default";

};

export const getTheme = (item, dateCategories = []) => DAY_THEMES[getThemeType(item, dateCategories)];

/* ---------------------------------------------------------
 * DATE HELPERS
 * --------------------------------------------------------- */

export function getNumberOfDaysUntilDate(
  date,
  referenceDate = new Date()
) {
  if (!date) return null;

  const targetDate =
    date instanceof Date
      ? new Date(date)
      : new Date(
          String(date).includes("T")
            ? date
            : `${date}T00:00:00`
        );

  if (isNaN(targetDate.getTime())) {
    return null;
  }

  const today = new Date(referenceDate);
  if (Number.isNaN(today.getTime())) return null;

  const calendarDay = (value) => Date.UTC(
    value.getFullYear(),
    value.getMonth(),
    value.getDate()
  );
  return (calendarDay(targetDate) - calendarDay(today)) / (1000 * 60 * 60 * 24);
}

export function getDateKey(date) {
  if (!date) {
    return null;
  }

  const d =
    date instanceof Date
      ? new Date(date)
      : new Date(date);

  if (Number.isNaN(d.getTime())) {
    return null;
  }

  return `${d.getFullYear()}-${String(
    d.getMonth() + 1
  ).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function getObservedHolidayName(event) {

  const name = event.name || "";

  const date = new Date(event.date);

  const day = date.getDay();

  if (name === "Boxing Day" && day === 1) {
    return "Substitute Boxing Day";
  }

  if (name === "Christmas Day" && day === 1) {
    return "Substitute Christmas Day";
  }

  if (name === "New Year's Day" && day === 1) {
    return "Substitute New Year's Day";
  }

  return name;

}

export function shouldDisplay(
  daysUntil,
  visibleWhen = VISIBILITY.ALWAYS
) {
  switch (visibleWhen) {
    case VISIBILITY.ALWAYS:
      return true;

    case VISIBILITY.ONE_MONTH:
      return daysUntil <= 30;

    case VISIBILITY.THREE_MONTHS:
      return daysUntil <= 92;

    case VISIBILITY.SIX_MONTHS:
      return daysUntil <= 183;

    case VISIBILITY.TWELVE_MONTHS:
      return daysUntil <= 365;

    default:
      return true;
  }
}

/* ---------------------------------------------------------
 * DATE GENERATOR HELPERS
 * --------------------------------------------------------- */

export function addDays(
  date,
  days
) {
  const result = new Date(date);

  result.setDate(
    result.getDate() + days
  );

  return result;
}

/* ---------------------------------------------------------
 * DATE RESOLVER
 * --------------------------------------------------------- */

export function resolveEventDate(
  event,
  referenceDate = new Date()
) {
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);

  const currentYear =
    today.getFullYear();

  // Imported dates
  if (
    event.dateType ===
    "imported"
  ) {
    return new Date(
      event.date
    );
  }

  // Fixed dates
  if (event.dateType === "fixed") {
    let date = new Date(
      currentYear,
      event.month - 1,
      event.day
    );

    if (date < today) {
      date = new Date(
        currentYear + 1,
        event.month - 1,
        event.day
      );
    }

    return date;
  }

  // Generated dates
  if (event.dateType === "generated") {
    const generator =
      dateGenerators[
        event.generator
      ];

    if (!generator) {
      console.warn(
        `Missing date generator: ${event.generator}`
      );

      return null;
    }

    let date =
      generator(currentYear);

    if (date < today) {
      date = generator(
        currentYear + 1
      );
    }

    return date;
  }

  return null;
}

/* ---------------------------------------------------------
 * DATE ENRICHMENT
 * --------------------------------------------------------- */

export function enrichDate(
  event,
  referenceDate = new Date()
) {
  const date =
    resolveEventDate(event, referenceDate);

  if (!date) return null;

  const daysUntil =
    getNumberOfDaysUntilDate(
      date,
      referenceDate
    );

  return {
    ...event,

    date,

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

    show: shouldDisplay(
      daysUntil,
      event.visibleWhen
    )
  };
}

export function getDateString(event) {
  const value =
    event.date ||
    event.startDate ||
    event.endDate;

  let date;

  if (value?.toDate) {
    // Firestore Timestamp
    date = value.toDate();
  } else if (
    value?.seconds !== undefined
  ) {
    // Serialized Firestore timestamp
    date = new Date(
      value.seconds * 1000
    );
  } else if (
    value instanceof Date
  ) {
    date = value;
  } else {
    date = new Date(value);
  }

  if (
    Number.isNaN(date?.getTime())
  ) {
    console.warn(
      "Invalid event date",
      event
    );
    return null;
  }

  return date
    .toISOString()
    .split("T")[0];
}

export function normaliseDate(value) {
  if (!value) return null;

  if (value?.toDate) {
    return value.toDate();
  }

  if (value?.seconds !== undefined) {
    return new Date(
      value.seconds * 1000
    );
  }

  return new Date(value);
}

export function getEventDateKey(event) {
  const date =
    event.date instanceof Date
      ? event.date
      : new Date(event.date);

  if (Number.isNaN(date.getTime())) {
    console.warn("Invalid event date:", event);
    return null;
  }

  return date.toISOString().split("T")[0];
}