import {
  DATE_CATEGORIES,
  DATE_RELIGIONS,
  VISIBILITY
} from "../../utils/dates";

export const buddhistEvents = [
  {
    id: "vesak",

    name: "Vesak",

    categories: [],

    religions: [
      DATE_RELIGIONS.BUDDHIST
    ],

    festivalType: "Holy Day",

    description:
      "Celebrates the birth, enlightenment and passing of Buddha.",

    image: "./vesak.jpg",

    visibleWhen:
      VISIBILITY.SIX_MONTHS,

    dateType: "generated",

    generator: "vesak",
    
    visibility: {
      calendar: true,
      agenda: false,
      countdowns: true,
      weekView: true,
      monthView: true,
      yearView: true
    },

  },

  {
    id: "magha-puja",

    name: "Magha Puja",

    categories: [],

    religions: [
      DATE_RELIGIONS.BUDDHIST
    ],

    festivalType: "Holy Day",

    description:
      "Commemorates an important gathering of Buddha's disciples.",

    image: "./magha-puja.jpg",

    visibleWhen:
      VISIBILITY.THREE_MONTHS,

    dateType: "generated",

    generator: "maghaPuja",
    
    visibility: {
      calendar: true,
      agenda: false,
      countdowns: true,
      weekView: true,
      monthView: true,
      yearView: true
    },

  }
];