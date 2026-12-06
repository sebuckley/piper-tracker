import {
  DATE_CATEGORIES,
  DATE_RELIGIONS,
  VISIBILITY
} from "../../utils/dates";

export const jewishEvents = [
  {
    id: "rosh-hashanah",

    name: "Rosh Hashanah",

    categories: [
      DATE_CATEGORIES.FAMILY,
      DATE_CATEGORIES.FESTIVAL
    ],

    religions: [
      DATE_RELIGIONS.JEWISH
    ],

    festivalType: "New Year",

    description:
      "Jewish New Year.",

    image: "./rosh-hashanah.jpg",

    visibleWhen:
      VISIBILITY.THREE_MONTHS,

    dateType: "generated",

    generator: "roshHashanah",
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
    id: "yom-kippur",

    name: "Yom Kippur",

    categories: [],

    religions: [
      DATE_RELIGIONS.JEWISH
    ],

    festivalType: "Holy Day",

    description:
      "Day of Atonement.",

    image: "./yom-kippur.jpg",

    visibleWhen:
      VISIBILITY.THREE_MONTHS,

    dateType: "generated",

    generator: "yomKippur"
  },

  {
    id: "hanukkah",

    name: "Hanukkah",

    categories: [

    ],

    religions: [
      DATE_RELIGIONS.JEWISH
    ],

    festivalType: "Festival",

    description:
      "Festival of Lights.",

    image: "./hanukkah.jpg",

    visibleWhen:
      VISIBILITY.ONE_MONTH,

    dateType: "generated",

    generator: "hanukkah",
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
    id: "passover",

    name: "Passover",

    categories: [

    ],

    religions: [
      DATE_RELIGIONS.JEWISH
    ],

    festivalType: "Festival",

    description:
      "Commemorates the Exodus from Egypt.",

    image: "./passover.jpg",

    visibleWhen:
      VISIBILITY.SIX_MONTHS,

    dateType: "generated",

    generator: "passover",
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