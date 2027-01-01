import { formatAddress } from "../../../utils/formatAddress";
import ClubEvents from "./ClubEvents";
import ClubClosures from "./ClubClosures";

/* =========================================================
   DESIGN
========================================================= */

const C = {
  navy: "#1f2a44",
  purple: "#b300ff",
  purpleLight: "#f9efff",
  purpleBorder: "#ead5f5",
  white: "#ffffff",
  border: "#e5e7eb",
  muted: "#64748b",
  red: "#cc0033",
  amber: "#b45309",
  amberLight: "#fffbeb",
  amberBorder: "#fde68a",
  blue: "#1d4ed8",
  blueLight: "#eff6ff",
  blueBorder: "#bfdbfe",
};

const secondaryButton = {
  background: C.white,
  color: C.navy,
  border: `1px solid ${C.border}`,
  borderRadius: 10,
  padding: "8px 15px",
  fontWeight: 600,
};

const dangerButton = {
  background: C.white,
  color: C.red,
  border: "1px solid #f2c5d0",
  borderRadius: 10,
  padding: "8px 15px",
  fontWeight: 600,
};

/* =========================================================
   SOCIAL MEDIA
========================================================= */

const SOCIAL_BASE_URLS = {
  Facebook: "https://facebook.com/",
  Instagram: "https://instagram.com/",
  "Twitter / X": "https://twitter.com/",
  TikTok: "https://www.tiktok.com/@",
  YouTube: "https://youtube.com/",
  Snapchat: "https://www.snapchat.com/add/",
  LinkedIn: "https://www.linkedin.com/in/",
};

const SOCIAL_ICONS = {
  Facebook: "bi-facebook",
  Instagram: "bi-instagram",
  "Twitter / X": "bi-twitter-x",
  TikTok: "bi-tiktok",
  YouTube: "bi-youtube",
  Snapchat: "bi-snapchat",
  LinkedIn: "bi-linkedin",
};

function getSocialUrl(platform, handle) {
  if (!handle) return null;

  const value = String(handle).trim();

  if (!value) return null;

  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);

      return ["http:", "https:"].includes(url.protocol)
        ? url.href
        : null;
    } catch {
      return null;
    }
  }

  const base = SOCIAL_BASE_URLS[platform];

  if (!base) return null;

  return `${base}${encodeURIComponent(
    value.replace(/^@/, "")
  )}`;
}

/* =========================================================
   DATE HELPERS
========================================================= */

function parseDate(value) {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value?.toDate === "function") {
    const date = value.toDate();

    return Number.isNaN(date.getTime())
      ? null
      : date;
  }

  if (typeof value?.seconds === "number") {
    const date = new Date(value.seconds * 1000);

    return Number.isNaN(date.getTime())
      ? null
      : date;
  }

  const text = String(value);

  const date = /^\d{4}-\d{2}-\d{2}$/.test(text)
    ? new Date(`${text}T12:00:00`)
    : new Date(text);

  return Number.isNaN(date.getTime())
    ? null
    : date;
}



function formatDate(value) {
  const date = parseDate(value);

  if (!date) return value ? String(value) : "";

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStart(record) {
  return (
    record?.startDate ??
    record?.date ??
    record?.eventDate ??
    record?.closureDate ??
    record?.fromDate ??
    record?.start ??
    null
  );
}

function getEnd(record) {
  return (
    record?.endDate ??
    record?.toDate ??
    record?.untilDate ??
    record?.end ??
    getStart(record)
  );
}

/* =========================================================
   RECORD HELPERS
========================================================= */

function matchesClub(record, club) {
  if (!record || !club) return false;

  const clubIds = [
    club.id,
    club.clubId,
    club.providerId,
  ]
    .filter((value) => value != null)
    .map(String);

  const recordIds = [
    record.clubId,
    record.providerId,
    record.club?.id,
    record.provider?.id,
  ]
    .filter((value) => value != null)
    .map(String);

  if (recordIds.length > 0) {
    return recordIds.some((id) =>
      clubIds.includes(id)
    );
  }

  const clubName = String(club.name || "")
    .trim()
    .toLowerCase();

  const recordNames = [
    record.clubName,
    record.providerName,
    record.club?.name,
    record.provider?.name,
  ]
    .filter(Boolean)
    .map((value) =>
      String(value).trim().toLowerCase()
    );

  return Boolean(
    clubName && recordNames.includes(clubName)
  );
}

function collectRecords(
  club,
  sport,
  globalRecords,
  keys
) {
  const records = [];

  // Records stored directly against the club.
  for (const key of keys) {
    if (Array.isArray(club?.[key])) {
      records.push(...club[key]);
    }
  }

  // Records stored against the sport.
  for (const key of keys) {
    if (Array.isArray(sport?.[key])) {
      records.push(
        ...sport[key].filter((record) =>
          matchesClub(record, club)
        )
      );
    }
  }

  // Records supplied by the parent page.
  if (Array.isArray(globalRecords)) {
    records.push(
      ...globalRecords.filter((record) =>
        matchesClub(record, club)
      )
    );
  }

  const seen = new Set();

  return records.filter((record) => {
    const identifier =
      record.id ??
      record.eventId ??
      record.closureId;

    if (identifier == null) return true;

    const key = String(identifier);

    if (seen.has(key)) return false;

    seen.add(key);

    return true;
  });
}

function getNextRecord(
  records,
  includeActive = false
) {
  const today = new Date();

  today.setHours(0, 0, 0, 0);

  return [...records]
    .filter((record) => {
      const start = parseDate(getStart(record));
      const end = parseDate(getEnd(record));

      if (includeActive && end) {
        const endOfRecord = new Date(end);

        endOfRecord.setHours(23, 59, 59, 999);

        return endOfRecord >= today;
      }

      return Boolean(start && start >= today);
    })
    .sort((a, b) => {
      const aDate = parseDate(getStart(a));
      const bDate = parseDate(getStart(b));

      return aDate.getTime() - bDate.getTime();
    })[0] || null;
}

/* =========================================================
   UPCOMING INFORMATION PANEL
========================================================= */

/* =========================================================
   UPCOMING INFORMATION PANEL
========================================================= */

function UpcomingPanel({
  title,
  icon,
  record,
  variant,
  emptyMessage,
}) {
  const isClosure = variant === "closure";

  const background = isClosure
    ? "#f8fafc"
    : C.purpleLight;

  const border = isClosure
    ? C.border
    : C.purpleBorder;

  const accent = isClosure
    ? C.navy
    : C.purple;

  const start = getStart(record);
  const end = getEnd(record);

  const startDate = parseDate(start);
  const endDate = parseDate(end);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const closureActive =
    isClosure &&
    startDate &&
    endDate &&
    startDate <= today &&
    endDate >= today;

  const closureUpcoming =
    isClosure &&
    startDate &&
    startDate > today;

  const status = closureActive
    ? {
        label: "Currently Closed",
        colour: "#dc2626",
        background: "#fef2f2",
      }
    : closureUpcoming
    ? {
        label: "Closure Scheduled",
        colour: "#d97706",
        background: "#fffbeb",
      }
    : {
        label: "Currently Open",
        colour: "#15803d",
        background: "#f0fdf4",
      };

  const recordTitle =
    record?.title ||
    record?.name ||
    record?.eventName ||
    record?.reason ||
    (isClosure ? "Club closure" : "Club event");

  const recordType =
    record?.type ||
    record?.eventType ||
    record?.category ||
    "";

  const recordTime =
    record?.time ||
    record?.startTime ||
    record?.eventTime ||
    "";

  return (
    <div
      style={{
        height: "100%",
        background,
        border: `1px solid ${border}`,
        borderRadius: 14,
        padding: 18,
        minWidth: 0,
      }}
    >
      {/* HEADER */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex align-items-center gap-2">
          <span
            aria-hidden="true"
            style={{
              width: 40,
              height: 40,
              minWidth: 40,
              background: C.white,
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 21,
            }}
          >
            {icon}
          </span>

          <h5
            className="h6 mb-0"
            style={{
              color: accent,
              fontWeight: 750,
            }}
          >
            {title}
          </h5>
        </div>

        {/* CLOSURE STATUS */}
        {isClosure && (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "6px 10px",
              borderRadius: 20,
              background: status.background,
              color: status.colour,
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                background: status.colour,
                flexShrink: 0,
              }}
            />

            {status.label}
          </span>
        )}
      </div>

      {/* EMPTY STATE */}
      {!record ? (
        <div
          className="small"
          style={{
            color: C.muted,
            lineHeight: 1.6,
          }}
        >
          {emptyMessage}
        </div>
      ) : (
        <div style={{ overflowWrap: "anywhere" }}>
          {/* TITLE */}
          <div
            className="fw-semibold mb-2"
            style={{
              color: C.navy,
              fontSize: 15,
            }}
          >
            {recordTitle}
          </div>

          {/* DATE */}
          {start && (
            <div
              className="small fw-semibold mb-2"
              style={{ color: accent }}
            >
              📅 {formatDate(start)}
              {end &&
                formatDate(end) !== formatDate(start) &&
                ` – ${formatDate(end)}`}
            </div>
          )}

          {/* EVENT TYPE */}
          {recordType && (
            <div className="mb-2">
              <span
                style={{
                  display: "inline-block",
                  background: C.white,
                  border: `1px solid ${border}`,
                  color: accent,
                  borderRadius: 20,
                  padding: "5px 10px",
                  fontSize: 12,
                  fontWeight: 650,
                }}
              >
                {recordType}
              </span>
            </div>
          )}

          {/* TIME */}
          {recordTime && (
            <div
              className="small mb-1"
              style={{ color: C.muted }}
            >
              🕒 {recordTime}
            </div>
          )}

          {/* LOCATION */}
          {record.location && (
            <div
              className="small mb-1"
              style={{ color: C.muted }}
            >
              📍 {record.location}
            </div>
          )}

          {/* NOTES */}
          {record.notes && (
            <div
              className="small mt-2"
              style={{
                color: C.muted,
                lineHeight: 1.6,
              }}
            >
              {record.notes}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SHARED CLUB CARD
========================================================= */

export default function ClubCard({
  sport,
  club,
  mode = "view",
  onEdit,
  onRemove,
  closureRecords = [],
  eventRecords = [],
}) {
  const isEdit = mode === "edit";

  const socials = Array.isArray(club.socials)
    ? club.socials
    : [];

  const closures = collectRecords(
    club,
    sport,
    closureRecords,
    [
      "closures",
      "clubClosures",
      "providerClosures",
    ]
  );

  const events = collectRecords(
    club,
    sport,
    eventRecords,
    [
      "events",
      "clubEvents",
      "providerEvents",
    ]
  );

  const nextClosure = getNextRecord(
    closures,
    true
  );

  const nextEvent = getNextRecord(
    events,
    false
  );

  return (
    <div
      style={{
        background: C.white,
        border: `1px solid ${C.purpleBorder}`,
        borderRadius: 18,
        overflow: "hidden",
        boxShadow:
          "0 3px 12px rgba(31,42,68,0.04)",
      }}
    >
      {/* ============================================
          CLUB HEADER
      ============================================ */}

      <div
        style={{
          background:
            "linear-gradient(110deg, #f6e8ff 0%, #fcf8ff 65%, #ffffff 100%)",
          borderBottom: `1px solid ${C.purpleBorder}`,
          padding: "20px 22px",
        }}
      >
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div
            className="d-flex align-items-center gap-3"
            style={{
              minWidth: 0,
              flex: "1 1 220px",
            }}
          >
            <div
              aria-hidden="true"
              style={{
                width: 54,
                height: 54,
                minWidth: 54,
                borderRadius: 15,
                background: C.white,
                border: `1px solid ${C.purpleBorder}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 27,
              }}
            >
              🏟️
            </div>

            <div style={{ minWidth: 0 }}>
              <h4
                className="h5 mb-1"
                style={{
                  color: C.navy,
                  fontWeight: 750,
                  overflowWrap: "anywhere",
                }}
              >
                {club.name}
              </h4>

              <span
                style={{
                  display: "inline-block",
                  background: C.white,
                  color: C.purple,
                  border: `1px solid ${C.purpleBorder}`,
                  padding: "4px 10px",
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 650,
                }}
              >
                Club / Provider
              </span>
            </div>
          </div>

          {/* EDIT MODE ACTIONS */}

          {isEdit && (
            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-sm"
                style={secondaryButton}
                onClick={() => onEdit?.(club)}
              >
                Edit
              </button>

              <button
                type="button"
                className="btn btn-sm"
                style={dangerButton}
                onClick={() => onRemove?.(club)}
              >
                Remove
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ============================================
          CONTACT DETAILS
      ============================================ */}

      <div style={{ padding: "20px 22px" }}>
        <div className="row g-3 mb-3">
          <div className="col-12 col-lg-12">
            <div
              className="small"
              style={{
                color: C.muted,
                lineHeight: 1.9,
                overflowWrap: "anywhere",
              }}
            >
              {club.address && (
                <div>
                  <strong style={{ color: C.navy }}>
                    📍 Address:
                  </strong>{" "}
                  {formatAddress(club.address)}
                </div>
              )}

              {club.email && (
                <div>
                  <strong style={{ color: C.navy }}>
                    ✉️ Email:
                  </strong>{" "}
                  <a
                    href={`mailto:${club.email}`}
                    style={{ color: C.purple }}
                  >
                    {club.email}
                  </a>
                </div>
              )}

              {club.website && (
                <div>
                  <strong style={{ color: C.navy }}>
                    🌐 Website:
                  </strong>{" "}
                  <a
                    href={
                      /^https?:\/\//i.test(club.website)
                        ? club.website
                        : `https://${club.website}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: C.purple }}
                  >
                    {club.website}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* SOCIAL MEDIA */}

          {socials.length > 0 && (
            <div className="col-12 text-center">
              <div
                className="small fw-semibold mb-2"
                style={{ color: C.navy }}
              >
                Social Media
              </div>

              <div className="d-flex flex-wrap justify-content-center gap-2">
                {socials.map((social, index) => {
                  const url = getSocialUrl(
                    social.platform,
                    social.handle
                  );

                  if (!url) return null;

                  return (
                    <a
                      key={`${social.platform}-${index}`}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={social.platform}
                      aria-label={`Visit ${club.name} on ${social.platform}`}
                      style={{
                        width: 40,
                        height: 40,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: C.purpleLight,
                        border: `1px solid ${C.purpleBorder}`,
                        borderRadius: 11,
                        color: C.purple,
                        fontSize: 20,
                        textDecoration: "none",
                      }}
                    >
                      <i
                        className={`bi ${SOCIAL_ICONS[social.platform] || "bi-link-45deg"}`}
                        aria-hidden="true"
                      />
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

{/* =========================================================
    CLUB EVENTS AND CLOSURES
========================================================= */}

<div
  style={{
    borderTop: `1px solid ${C.border}`,
    paddingTop: 20,
  }}
>
  <div className="row g-3">

    {/* CLUB EVENTS */}
    <div className="col-12 col-lg-6">
      <div
        style={{
          height: "100%",
        }}
      >
        <ClubEvents
          sport={sport}
          club={club}
          isEdit={isEdit}
        />
      </div>
    </div>

    {/* CLUB CLOSURES */}
    <div className="col-12 col-lg-6">
      <div
        style={{
          height: "100%",

        }}
      >
        <ClubClosures
          sport={sport}
          club={club}
          isEdit={isEdit}
        />
      </div>
    </div>

  </div>
</div>
        {/* ============================================
            MANAGEMENT SECTIONS
            EDIT MODE ONLY
        ============================================ */}
{/* 
        {isEdit && (
          <div
            style={{
              borderTop: `1px solid ${C.border}`,
              marginTop: 20,
              paddingTop: 20,
            }}
          >
            <div className="mb-4">
              <ClubEvents
                sport={sport}
                club={club}
              />
            </div>

            <ClubClosures
              sport={sport}
              club={club}
            />
          </div>
        )} */}
      </div>
    </div>
  );
}