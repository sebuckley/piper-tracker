import {
  DATE_CATEGORIES,
  DATE_RELIGIONS,
  VISIBILITY
} from "../../utils/dates";

export const hinduEvents = [
  {
    id: "diwali",

    name: "Diwali",

    categories: [

    ],

    religions: [
      DATE_RELIGIONS.HINDU,
      DATE_RELIGIONS.SIKH
    ],

    festivalType: "Festival",

    description:
      "Festival of Lights.",

    image: "./diwali.jpg",

    visibleWhen:
      VISIBILITY.ONE_MONTH,

    dateType: "generated",

    generator: "diwali",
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
    id: "holi",

    name: "Holi",

    categories: [
      DATE_CATEGORIES.FAMILY,
      DATE_CATEGORIES.FESTIVAL
    ],

    religions: [
      DATE_RELIGIONS.HINDU
    ],

    festivalType: "Festival",

    description:
      "Festival of Colours.",

    image: "./holi.jpg",

    visibleWhen:
      VISIBILITY.THREE_MONTHS,

    dateType: "generated",

    generator: "holi",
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