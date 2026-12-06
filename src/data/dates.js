import { enrichDate } from "../utils/dates";

import { fixedDates } from "./dates/fixedDatesData";
import { christianEvents } from "./dates/christianData";
import { buddhistEvents } from "./dates/buddhistData"; 
import { hinduEvents } from "./dates/hinduData";
import { islamicEvents } from "./dates/islamicData";
import { jewishEvents } from "./dates/jewishData";
import { sikhEvents } from "./dates/sikhData";


const keyDates = [
  ...fixedDates,
  ...christianEvents,
  ...buddhistEvents,
  ...hinduEvents,
  ...islamicEvents,
  ...jewishEvents,
  ...sikhEvents
];

export const getAllKeyDates = (today) => keyDates.map((event) => enrichDate(event, today));