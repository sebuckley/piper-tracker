export const fixedDates = [
  {
    id: "new-years-day",
    name: "New Year's Day",
    categories: ["publicHoliday"],
    religions: [],
    description:
      "Celebration of the first day of the calendar year.",
    image: "./new-year.png",
    visibleWhen: "threeMonths",
    dateType: "fixed",
    month: 1,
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
    id: "valentines-day",
    name: "Valentine's Day",
    categories: ["family"],
    religions: [],
    description:
      "A day celebrating love and friendship.",
    image: "./valentines-day.jpg",
    visibleWhen: "oneMonth",
    dateType: "fixed",
    month: 2,
    day: 14,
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
    id: "april-fools-day",
    name: "April Fools' Day",
    categories: ["family"],
    religions: [],
    description:
      "A day for harmless jokes and pranks.",
    image: "./april-fools.jpg",
    visibleWhen: "oneMonth",
    dateType: "fixed",
    month: 4,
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
    id: "halloween",
    name: "Halloween",
    categories: ["publicHoliday", "family"],
    religions: [],
    description:
      "Annual celebration with costumes and trick-or-treating.",
    image: "./halloween.jpg",
    visibleWhen: "oneMonth",
    dateType: "fixed",
    month: 10,
    day: 31,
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
    id: "bonfire-night",
    name: "Bonfire Night",
    categories: ["publicHoliday", "family"],
    religions: [],
    description:
      "UK celebration marked by fireworks and bonfires.",
    image: "./fireworks.jpg",
    visibleWhen: "oneMonth",
    dateType: "fixed",
    month: 11,
    day: 5,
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
    id: "christmas-eve",
    name: "Christmas Eve",
    categories: ["family"],
    religions: ["christian"],
    description:
      "The day before Christmas Day.",
    image: "./christmas-eve.jpg",
    visibleWhen: "always",
    dateType: "fixed",
    month: 12,
    day: 24,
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
    id: "christmas-day",
    name: "Christmas Day",
    categories: ["publicHoliday", "family"],
    religions: ["christian"],
    description:
      "Celebrates the birth of Jesus Christ.",
    image: "./christmas.jpg",
    visibleWhen: "always",
    dateType: "fixed",
    month: 12,
    day: 25,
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
    id: "boxing-day",
    name: "Boxing Day",
    categories: ["publicHoliday", "family"],
    religions: [],
    description:
      "Traditional UK public holiday following Christmas Day.",
    image: "./boxing-day.jpg",
    visibleWhen: "always",
    dateType: "fixed",
    month: 12,
    day: 26,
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
    id: "new-years-eve",
    name: "New Year's Eve",
    categories: ["publicHoliday", "family"],
    religions: [],
    description:
      "The final day of the year, often celebrated with parties and fireworks.",
    image: "./new-years-eve.jpg",
    visibleWhen: "always",
    dateType: "fixed",
    month: 12,
    day: 31,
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