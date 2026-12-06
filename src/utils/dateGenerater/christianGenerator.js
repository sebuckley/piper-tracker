import { addDays } from "../dates";
/* ---------------------------------------------------------
 * CHRISTIAN DATE GENERATORS
 * --------------------------------------------------------- */

export function calculateEaster(
  year
) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor(
    (b - f + 1) / 3
  );

  const h =
    (19 * a +
      b -
      d -
      g +
      15) %
    30;

  const i = Math.floor(c / 4);
  const k = c % 4;

  const l =
    (32 +
      2 * e +
      2 * i -
      h -
      k) %
    7;

  const m = Math.floor(
    (a + 11 * h + 22 * l) / 451
  );

  const month = Math.floor(
    (h + l - 7 * m + 114) / 31
  );

  const day =
    ((h + l - 7 * m + 114) % 31) + 1;

  return new Date(
    year,
    month - 1,
    day
  );
}

export function easterGenerator(
  year
) {
  return calculateEaster(year);
}

export function goodFridayGenerator(
  year
) {
  return addDays(
    calculateEaster(year),
    -2
  );
}

export function palmSundayGenerator(
  year
) {
  return addDays(
    calculateEaster(year),
    -7
  );
}

export function maundyThursdayGenerator(
  year
) {
  return addDays(
    calculateEaster(year),
    -3
  );
}

export function holySaturdayGenerator(
  year
) {
  return addDays(
    calculateEaster(year),
    -1
  );
}


export function easterMondayGenerator(
  year
) {
  return addDays(
    calculateEaster(year),
    1
  );
}

export function ascensionDayGenerator(
  year
) {
  return addDays(
    calculateEaster(year),
    39
  );
}

export function pentecostGenerator(
  year
) {
  return addDays(
    calculateEaster(year),
    49
  );
}

export function ashWednesdayGenerator(
  year
) {
  return addDays(
    calculateEaster(year),
    -46
  );
}