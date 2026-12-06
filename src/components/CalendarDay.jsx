import {
  DAY_THEMES,
  getThemeType,
} from "../utils/dates";

export default function CalendarDay({
  day,
  primaryEvent = null,
  secondaryEvents = [],
  onDateChange,
  selectedDateCategories = [],
}) {
    
const resolvedThemeType =
  primaryEvent
    ? getThemeType(
        primaryEvent,
        selectedDateCategories
      )
    : "default";

  console.log(primaryEvent);

const theme =
  DAY_THEMES[
    resolvedThemeType
  ] ||
  DAY_THEMES.default;

  return (
<div
  onClick={() => {
    onDateChange?.(
      new Date(day.date)
    );
  }}
  style={{
    background: theme.background,
    border: `2px solid ${theme.border}`,
    borderRadius: 16,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    minHeight: 500,
    cursor: "pointer",
    transition: "all 0.2s ease",
  }}
>
      <div
        style={{
          background:
            theme.header,
          color: "#fff",
          padding: 12,
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontWeight: 700,
          }}
        >
          {day.name}
        </div>

        <div
          style={{
            opacity: 0.8,
            fontSize: 14,
          }}
        >
          {day.date.toLocaleDateString(
            "en-GB",
            {
              day: "numeric",
              month: "short",
            }
          )}
        </div>
      </div>

      {primaryEvent && (
        <div
          style={{
            padding: 14,
            textAlign: "center",
            borderBottom:
              "1px solid rgba(0,0,0,0.08)",
          }}
        >
          {theme.icon && (
            <div
              style={{
                fontSize: "2rem",
                marginBottom: 8,
              }}
            >
              {theme.icon}
            </div>
          )}

          <div
            style={{
              color: theme.text,
              fontWeight: 700,
              fontSize: "0.95rem",
            }}
          >
            {primaryEvent.name}
          </div>

          {secondaryEvents.length >
            0 && (
            <div
              style={{
                marginTop: 6,
                fontSize:
                  "0.85rem",
                color:
                  "rgba(0,0,0,0.6)",
              }}
            >
              {secondaryEvents.map((event) => (
                <div key={event.id}>
                  {event.name}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div
        style={{
          flex: 1,
          padding: 12,
        }}
      >
        {day.items.length ===
        0 ? (
          <div
            style={{
              color:
                "#94a3b8",
            }}
          >
            No activities
          </div>
        ) : (

            
        
          day.items.map(
            (item) => (
              <div
                key={
                  item.id ||
                  `${item.name}-${item.time}`
                }
                style={{
                  background:
                    "#fff",
                  border:
                    "1px solid #e5e7eb",
                  borderLeft:
                    item.colour
                      ? `4px solid ${item.colour}`
                      : "4px solid #b300ff",
                  borderRadius: 12,
                  padding: 10,
                  marginBottom: 10,
                }}
              >
                {item.sportName ? (
                  <>
                    <div
                      style={{
                        fontWeight:
                          700,
                        color:
                          "#1f2a44",
                      }}
                    >
                      {
                        item.sportName
                      }
                    </div>

                    <div
                      style={{
                        fontWeight:
                          600,
                        color:
                          item.colour ||
                          "#b300ff",
                      }}
                    >
                      {item.time}
                    </div>

                    <div>
                      {
                        item.clubName
                      }
                    </div>

                    {item
                      .categories
                      ?.length >
                      0 && (
                      <div
                        style={{
                          marginTop: 4,
                          fontSize:
                            "0.8rem",
                          color:
                            "#64748b",
                        }}
                      >
                        {item.categories.join(
                          ", "
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div
                      style={{
                        fontWeight:
                          700,
                        color:
                          "#1f2a44",
                      }}
                    >
                      {item.name}
                    </div>

                    {item.time && (
                      <div
                        style={{
                          color:
                            "#b300ff",
                          fontWeight:
                            600,
                          marginTop: 4,
                        }}
                      >
                        {item.time}
                      </div>
                    )}

                    {item.description && (
                      <div
                        style={{
                          marginTop: 4,
                          fontSize:
                            "0.85rem",
                          color:
                            "#64748b",
                        }}
                      >
                        {
                          item.description
                        }
                      </div>
                    )}
                  </>
                )}
              </div>
            )
          )
        )}
      </div>
    </div>
  );
}