// CalendarSourceForm.jsx

import { useState } from "react";

export default function CalendarSourceForm({
  initialShowForm = false,
  name,
  setName,
  syncUrl,
  setSyncUrl,
  category,
  setCategory,
  icsFile,
  setIcsFile,
  handleAddSource
}) {
  const [showForm, setShowForm] =
    useState(initialShowForm);

  return (
    <>
      <div
        className="d-flex justify-content-between align-items-center mb-3"
      >
        <h3
          className="h4"
          style={{
            color: "#1f2a44",
            fontWeight: 600,
            margin: 0
          }}
        >
          Calendar Sources
        </h3>

        <button
          className="btn"
          onClick={() =>
            setShowForm(
              !showForm
            )
          }
          style={{
            background: "#b300ff",
            color: "white",
            borderRadius: "10px",
            padding: "6px 14px",
            fontWeight: 600
          }}
        >
          {showForm
            ? "Cancel"
            : "Add Source"}
        </button>
      </div>

      {showForm && (
        <div
          style={{
            background: "white",
            border:
              "1px solid #e6e6e6",
            borderRadius: "16px",
            padding: "16px",
            marginBottom: "24px"
          }}
        >
          <form
            onSubmit={async (e) => {
              await handleAddSource(
                e
              );
              setShowForm(false);
            }}
          >
            <div
              style={{
                display: "grid",
                gap: "12px"
              }}
            >
              <label
                style={{
                  fontWeight: 600,
                  color:
                    "#1f2a44"
                }}
              >
                Source Name
              </label>

              <input
                type="text"
                className="form-control"
                style={{
                  borderRadius:
                    "12px"
                }}
                placeholder="School Calendar"
                value={name}
                onChange={(e) =>
                  setName(
                    e.target.value
                  )
                }
              />

              <label
                style={{
                  fontWeight: 600,
                  color:
                    "#1f2a44"
                }}
              >
                ICS URL
              </label>

              <input
                type="text"
                className="form-control"
                style={{
                  borderRadius:
                    "12px"
                }}
                placeholder="https://example.com/calendar.ics"
                value={syncUrl}
                onChange={(e) =>
                  setSyncUrl(
                    e.target.value
                  )
                }
              />

              <label
                style={{
                  fontWeight: 600,
                  color:
                    "#1f2a44"
                }}
              >
                Or Upload ICS File
              </label>

              <input
                type="file"
                accept=".ics"
                className="form-control"
                style={{
                  borderRadius:
                    "12px"
                }}
                onChange={(e) =>
                  setIcsFile(
                    e.target
                      .files?.[0] ||
                      null
                  )
                }
              />

              {icsFile && (
                <small
                  style={{
                    color:
                      "#64748b"
                  }}
                >
                  Selected:{" "}
                  {
                    icsFile.name
                  }
                </small>
              )}

              <label
                style={{
                  fontWeight: 600,
                  color:
                    "#1f2a44"
                }}
              >
                Category
              </label>

              <select
                className="form-select"
                style={{
                  borderRadius:
                    "12px"
                }}
                value={category}
                onChange={(e) =>
                  setCategory(
                    e.target.value
                  )
                }
              >
                <option value="schoolHoliday">
                  School Holiday
                </option>

                <option value="sportsClub">
                  Sports Club
                </option>

                <option value="familyCalendar">
                  Family Calendar
                </option>

                <option value="religious">
                  Religious
                </option>

                <option value="general">
                  General
                </option>
              </select>

              <div
                className="d-flex justify-content-end gap-2"
              >
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    setShowForm(
                      false
                    )
                  }
                  style={{
                    background:
                      "white",
                    border:
                      "1px solid #ccc",
                    borderRadius:
                      "10px"
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn"
                  style={{
                    background:
                      "#b300ff",
                    color:
                      "white",
                    borderRadius:
                      "10px",
                    padding:
                      "6px 14px",
                    fontWeight: 600
                  }}
                >
                  Save Source
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}