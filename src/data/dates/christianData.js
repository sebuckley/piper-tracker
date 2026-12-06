import {
  DATE_CATEGORIES,
  VISIBILITY
} from "../../utils/dates";

export const christianEvents = [
  {
    id: "palm-sunday",
    name: "Palm Sunday",
    categories: [],
    religions: ["christian"],
    image: "./palm-sunday.jpg",
    visibleWhen: VISIBILITY.SIX_MONTHS,
    dateType: "generated",
    generator: "palmSunday",
    visibility: {
      calendar: true,
      agenda: false,
      countdowns: true,
      weekView: true,
      monthView: true,
      yearView: true,
    },
  },

  {
    id: "good-friday",
    name: "Good Friday",
    categories: [DATE_CATEGORIES.PUBLIC_HOLIDAY],
    religions: ["christian"],
    image: "./good-friday.jpg",
    visibleWhen: VISIBILITY.SIX_MONTHS,
    dateType: "generated",
    generator: "goodFriday",
    visibility: {
      calendar: true,
      agenda: false,
      countdowns: true,
      weekView: true,
      monthView: true,
      yearView: true,
    },
  },

  {
    id: "easter",
    name: "Easter Sunday",
    categories: [
      DATE_CATEGORIES.PUBLIC_HOLIDAY,
      DATE_CATEGORIES.FAMILY,
    ],
    religions: ["christian"],
    image: "./easter.jpg",
    visibleWhen: VISIBILITY.SIX_MONTHS,
    dateType: "generated",
    generator: "easter",
    visibility: {
      calendar: true,
      agenda: false,
      countdowns: true,
      weekView: true,
      monthView: true,
      yearView: true,
    },
  },

  {
    id: "easter-monday",
    name: "Easter Monday",
    categories: [
      DATE_CATEGORIES.PUBLIC_HOLIDAY,
    ],
    religions: [],
    image: "./easter-monday.jpg",
    visibleWhen: VISIBILITY.SIX_MONTHS,
    dateType: "generated",
    generator: "easterMonday",
    visibility: {
      calendar: true,
      agenda: false,
      countdowns: true,
      weekView: true,
      monthView: true,
      yearView: true,
    },
  },

  {
    id: "ascension-day",
    name: "Ascension Day",
    categories: [],
    religions: ["christian"],
    image: "./ascension.jpg",
    visibleWhen: VISIBILITY.SIX_MONTHS,
    dateType: "generated",
    generator: "ascensionDay",
    visibility: {
      calendar: true,
      agenda: false,
      countdowns: true,
      weekView: true,
      monthView: true,
      yearView: true,
    },
  },

  {
    id: "pentecost",
    name: "Pentecost",
    categories: [],
    religions: ["christian"],
    image: "./pentecost.jpg",
    visibleWhen: VISIBILITY.SIX_MONTHS,
    dateType: "generated",
    generator: "pentecost",
    visibility: {
      calendar: true,
      agenda: false,
      countdowns: true,
      weekView: true,
      monthView: true,
      yearView: true,
    },
  },

{
  id: "ash-wednesday",

  name: "Ash Wednesday",

  categories: [],

  religions: ["christian"],

  image: "./ash-wednesday.jpg",

  visibleWhen: VISIBILITY.THREE_MONTHS,

  dateType: "generated",

  generator: "ashWednesday",

  visibility: {
    calendar: true,
    agenda: false,
    countdowns: true,
    weekView: true,
    monthView: true,
    yearView: true
  }
},

{
  id: "all-saints-day",

  name: "All Saints' Day",

  categories: [],

  religions: ["christian"],

  image: "./all-saints-day.jpg",

  visibleWhen: VISIBILITY.THREE_MONTHS,

  dateType: "fixed",

  month: 11,

  day: 1,

  visibility: {
    calendar: true,
    agenda: false,
    countdowns: true,
    weekView: true,
    monthView: true,
    yearView: true
  }
},

{
  id: "epiphany",

  name: "Epiphany",

  categories: [],

  religions: ["christian"],

  image: "./epiphany.jpg",

  visibleWhen: VISIBILITY.THREE_MONTHS,

  dateType: "fixed",

  month: 1,

  day: 6,

  visibility: {
    calendar: true,
    agenda: false,
    countdowns: true,
    weekView: true,
    monthView: true,
    yearView: true
  }
},
];