import {
  DATE_CATEGORIES,
  VISIBILITY
} from "../utils/dates";

export function mapBankHoliday(
  holiday
) {
  return {
    id: `bank-holiday-${holiday.date}`,

    name: holiday.title,

    categories: [
      DATE_CATEGORIES.BANK_HOLIDAY,
      DATE_CATEGORIES.PUBLIC_HOLIDAY
    ],

    description:
      holiday.notes || "",

    image: "./bankholiday.png",

    visibleWhen:
      VISIBILITY.THREE_MONTHS,

    visibility: {
      calendar: true,
      agenda: false,
      countdowns: true,
      weekView: true,
      monthView: true,
      yearView: true
    },

    dateType: "imported",

    date: holiday.date,

    source: "gov.uk",
    
  };
}