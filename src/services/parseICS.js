function parseICSDate(value, hasTimeZone = false) {
  if (!value) return null;

  // All-day event (YYYYMMDD)
  if (/^\d{8}$/.test(value)) {
    const year = value.slice(0, 4);
    const month = value.slice(4, 6);
    const day = value.slice(6, 8);

    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    );
  }

  // UTC datetime (YYYYMMDDTHHmmssZ)
  if (/^\d{8}T\d{6}Z$/.test(value)) {
    const year = value.slice(0, 4);
    const month = value.slice(4, 6);
    const day = value.slice(6, 8);

    const hour = value.slice(9, 11);
    const minute = value.slice(11, 13);
    const second = value.slice(13, 15);

    return new Date(
      Date.UTC(
        Number(year),
        Number(month) - 1,
        Number(day),
        Number(hour),
        Number(minute),
        Number(second)
      )
    );
  }

  // Floating datetime (YYYYMMDDTHHmmss).
  if (!hasTimeZone && /^\d{8}T\d{6}$/.test(value)) {
    return new Date(
      Number(value.slice(0, 4)),
      Number(value.slice(4, 6)) - 1,
      Number(value.slice(6, 8)),
      Number(value.slice(9, 11)),
      Number(value.slice(11, 13)),
      Number(value.slice(13, 15))
    );
  }

  return new Date(value);
}

function getField(block, field) {
  const regex = new RegExp(
    `(?:^|\\r?\\n)${field}(?:;[^:]*)?:(.+)`,
    "i"
  );

  const match = block.match(regex);

  return match?.[1]?.trim() || "";
}

export function parseICS(
  icsText,
  source
) {
  if (!icsText) {
    return [];
  }

  const events = [];

  const blocks =
    icsText.replace(/\r?\n[ \t]/g, "").match(
      /BEGIN:VEVENT[\s\S]*?END:VEVENT/g
    ) || [];

  blocks.forEach((block) => {
    const uid =
      getField(block, "UID");

    const startValue = getField(block, "DTSTART");
    const startDate =
      parseICSDate(
        startValue,
        /(?:^|\r?\n)DTSTART;[^\r\n:]*TZID=/i.test(block)
      );

    const endDate =
      parseICSDate(
        getField(
          block,
          "DTEND"
        ),
        /(?:^|\r?\n)DTEND;[^\r\n:]*TZID=/i.test(block)
      );

    events.push({
      id:
        uid ||
        crypto.randomUUID(),

      externalId: uid,
      recurrenceId: getField(block, "RECURRENCE-ID"),

      sourceId: source.id,

      sourceType: source?.sourceType ?? "ics",

      category:
        source.category ||
        "general",

      name:
        getField(
          block,
          "SUMMARY"
        ) || "Untitled Event",

      description:
        getField(
          block,
          "DESCRIPTION"
        ) || "",

      location:
        getField(
          block,
          "LOCATION"
        ) || "",

      startDate,

      endDate,

      date: startDate,

      isAllDay: /^\d{8}$/.test(startValue),

      visibility:
        source.visibility || {
          agenda: true,
          week: true,
          month: true,
          year: true,
          countdowns: false
        },

      importedAt:
        Date.now()
    });
  });

  return events;
}