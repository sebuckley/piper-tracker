import {
  DATE_CATEGORIES,
  DATE_RELIGIONS,
  VISIBILITY
} from "../../utils/dates";

export const islamicEvents = [
  {
    id: "ramadan",

    name: "Ramadan Begins",

    categories: [
    
    ],

    religions: [
      DATE_RELIGIONS.ISLAM
    ],

    festivalType: "Holy Month",

    description:
      "Beginning of the month of fasting.",

    image: "./ramadan.jpg",

    visibleWhen:
      VISIBILITY.SIX_MONTHS,

    dateType: "generated",

    generator: "ramadan"
  },

  {
    id: "eid-al-fitr",

    name: "Eid al-Fitr",

    categories: [

    ],

    religions: [
      DATE_RELIGIONS.ISLAM
    ],

    festivalType: "Festival",

    description:
      "Celebration marking the end of Ramadan.",

    image: "./eid-fitr.jpg",

    visibleWhen:
      VISIBILITY.SIX_MONTHS,

    dateType: "generated",

    generator: "eidAlFitr",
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
    id: "eid-al-adha",

    name: "Eid al-Adha",

    categories: [
      DATE_CATEGORIES.FAMILY,
      DATE_CATEGORIES.FESTIVAL
    ],

    religions: [
      DATE_RELIGIONS.ISLAM
    ],

    festivalType: "Festival",

    description:
      "Festival of Sacrifice.",

    image: "./eid-adha.jpg",

    visibleWhen:
      VISIBILITY.SIX_MONTHS,

    dateType: "generated",

    generator: "eidAlAdha",
    visibility: {
      calendar: true,
      agenda: false,
      countdowns: true,
      weekView: true,
      monthView: true,
      yearView: true
    }
  }
];