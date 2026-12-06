import {
  DATE_CATEGORIES,
  DATE_RELIGIONS,
  VISIBILITY
} from "../../utils/dates";

export const sikhEvents = [
  {
    id: "vaisakhi",

    name: "Vaisakhi",

    categories: [

    ],

    religions: [
      DATE_RELIGIONS.SIKH
    ],

    festivalType: "Festival",

    description:
      "Celebrates the founding of the Khalsa.",

    image: "./vaisakhi.jpg",

    visibleWhen:
      VISIBILITY.SIX_MONTHS,

    dateType: "generated",

    generator: "vaisakhi",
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
    id: "guru-nanak-gurpurab",

    name: "Guru Nanak Gurpurab",

    categories: [
   
    ],

    religions: [
      DATE_RELIGIONS.SIKH
    ],

    festivalType: "Holy Day",

    description:
      "Birth anniversary of Guru Nanak.",

    image: "./guru-nanak.jpg",

    visibleWhen:
      VISIBILITY.ONE_MONTH,

    dateType: "generated",

    generator: "guruNanakGurpurab",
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