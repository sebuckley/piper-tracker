// CalendarSourceList.jsx

const VISIBILITY_LABELS = {
  agenda: "Agenda",
  week: "Week",
  month: "Month",
  year: "Year",
  countdowns: "Countdowns"
};

export default function CalendarSourceList({
  calendarSources,
  handleVisibilityToggle,
  syncCalendarSource,
  toggleCalendarSource,
  deleteCalendarSource
}) {
  if (calendarSources.length === 0) {
    return (
      <div
        style={{
          background: "white",
          border: "1px solid #e6e6e6",
          borderRadius: "16px",
          padding: "24px",
          textAlign: "center",
          color: "#64748b"
        }}
      >
        No calendar sources have been
        added yet.
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "16px"
      }}
    >
      {calendarSources.map(
        (source) => (
          <div
            key={source.id}
            style={{
              background: "white",
              border:
                "1px solid #e6e6e6",
              borderRadius:
                "16px",
              padding: "20px"
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent:
                  "space-between",
                gap: "12px",
                alignItems:
                  "flex-start",
                flexWrap: "wrap"
              }}
            >
              <div>
                <h4
                  style={{
                    margin: 0,
                    color: "#1f2a44",
                    fontWeight: 600
                  }}
                >
                  {source.name}
                </h4>

                <small
                  style={{
                    color: "#64748b"
                  }}
                >
                  {source.category}
                </small>

                <div
                  style={{
                    marginTop: "8px",
                    color: "#64748b"
                  }}
                >
                  Last Sync:{" "}
                  {source.lastSync
                    ? new Date(
                        source.lastSync
                      ).toLocaleString()
                    : "Never"}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "8px",
                  flexWrap: "wrap"
                }}
              >
                <button
                  onClick={() =>
                    syncCalendarSource(
                      source.id
                    )
                  }
                  className="btn"
                  style={{
                    background:
                      "#b300ff",
                    color: "white",
                    borderRadius:
                      "10px",
                    padding:
                      "6px 14px",
                    fontWeight: 600
                  }}
                >
                  Sync
                </button>

                <button
                  onClick={() =>
                    toggleCalendarSource(
                      source.id
                    )
                  }
                  className="btn"
                  style={{
                    background:
                      "white",
                    border:
                      "1px solid #ccc",
                    borderRadius:
                      "10px",
                    padding:
                      "6px 14px",
                    fontWeight: 600
                  }}
                >
                  {source.enabled
                    ? "Disable"
                    : "Enable"}
                </button>

                <button
                  onClick={() =>
                    deleteCalendarSource(
                      source.id
                    )
                  }
                  className="btn"
                  style={{
                    background:
                      "#dc3545",
                    color: "white",
                    borderRadius:
                      "10px",
                    padding:
                      "6px 14px",
                    fontWeight: 600
                  }}
                >
                  Delete
                </button>
              </div>
            </div>

            <hr />

            <h6
              style={{
                color: "#1f2a44",
                fontWeight: 600
              }}
            >
              Visibility
            </h6>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "16px"
              }}
            >
              {Object.keys(
                VISIBILITY_LABELS
              ).map(
                (
                  visibilityKey
                ) => (
                  <label
                    key={
                      visibilityKey
                    }
                    style={{
                      display:
                        "flex",
                      gap: "6px",
                      cursor:
                        "pointer",
                      color:
                        "#1f2a44"
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(
                        source
                          .visibility?.[
                          visibilityKey
                        ]
                      )}
                      onChange={() =>
                        handleVisibilityToggle(
                          source,
                          visibilityKey
                        )
                      }
                    />

                    {
                      VISIBILITY_LABELS[
                        visibilityKey
                      ]
                    }
                  </label>
                )
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}