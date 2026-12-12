import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";
import { parseICS } from "../services/parseICS";
import CalendarSourceList from "./CalendarSourceList";
import CalendarSourceForm from "./CalendarSourcesForm";

const VISIBILITY_KEYS = [
  "agenda",
  "week",
  "month",
  "year",
  "countdowns"
];

export default function CalendarSourcesPage() {
  const location = useLocation();
  const calendarSources = useAppStore(
    (state) => state.calendarSources
  );

  
  const children = useAppStore(
    (state) => state.children
  );

  const selectedChild = useAppStore(
    (state) => state.activeChild
  );

  const saveImportedEvents = useAppStore(
    (state) => state.saveImportedEvents
  );

  const child = children.find(
    (child) => child.id === selectedChild
  );

  const loadCalendarSources = useAppStore(
    (state) => state.loadCalendarSources
  );

  const addCalendarSource = useAppStore(
    (state) => state.addCalendarSource
  );

  const deleteCalendarSource = useAppStore(
    (state) => state.deleteCalendarSource
  );

  const toggleCalendarSource = useAppStore(
    (state) => state.toggleCalendarSource
  );

  const updateSourceVisibility = useAppStore(
    (state) =>
      state.updateSourceVisibility
  );

  const syncCalendarSource = useAppStore(
    (state) => state.syncCalendarSource
  );

  const [name, setName] = useState("");
  const [syncUrl, setSyncUrl] = useState("");
  const [category, setCategory] = useState("schoolHoliday");
  const [icsFile, setIcsFile] = useState(null);
  const [sourceError, setSourceError] = useState("");

  const runSourceAction = async (action) => {
    try { await action(); setSourceError(""); }
    catch (error) {
      console.error("Calendar source action failed", error);
      setSourceError(error.message || "Calendar source action failed.");
    }
  };

  useEffect(() => {
    loadCalendarSources().catch((error) => {
      console.error("Could not load calendar sources", error);
      setSourceError("Could not load calendar sources.");
    });
  }, [loadCalendarSources]);

const handleAddSource = async (
  e
) => {
  e.preventDefault();

  if (!name.trim()) return;

  const sourceId =
    crypto.randomUUID();

  try {
    await addCalendarSource({
      id: sourceId,
      name,
      syncUrl,
      category,
      type: "ics"
    });
  } catch (error) {
    console.error("Could not create calendar source", error);
    setSourceError("Could not create the calendar source.");
    return;
  }

  if (icsFile) {
    try {
      const icsText =
        await icsFile.text();

      if (!/BEGIN:VCALENDAR/i.test(icsText) || !/END:VCALENDAR/i.test(icsText)) {
        throw new Error("The file is not a complete calendar.");
      }

      const events =
        parseICS(
          icsText,
          {
            id: sourceId,
            name,
            category
          }
        );

      await saveImportedEvents(
        sourceId,
        events
      );
    } catch (error) {
      console.error(
        "ICS import failed",
        error
      );
      setSourceError("The calendar source was created, but importing its events failed.");
      setName("");
      setSyncUrl("");
      setIcsFile(null);
      return;
    }
  }

  setName("");
  setSyncUrl("");
  setCategory("schoolHoliday");
  setIcsFile(null);
  setSourceError("");
};

  const handleVisibilityToggle =
    async (
      source,
      visibilityKey
    ) => {
      await updateSourceVisibility(
        source.id,
        {
          ...source.visibility,
          [visibilityKey]:
            !source.visibility?.[
              visibilityKey
            ]
        }
      );
    };

    const school = child?.school || "";
    const schoolAuthority = child?.schoolAuthority || "";

    const calendarCardStyle = {
    display: "block",
    textDecoration: "none",
    background: "white",
    border: "1px solid #e6e6e6",
    borderRadius: "16px",
    padding: "16px",
    color: "#1f2a44"
    };

    const calendarCardTextStyle = {
    marginTop: "8px",
    color: "#64748b",
    fontSize: "0.9rem"
    };

    return (
    <div
        style={{
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "24px"
        }}
    >
        <Link className="btn btn-outline-primary" to="/calendar">Back to calendar</Link>
        <h2
        className="h3 mt-3 mb-4 text-center"
        style={{
            color: "#b300ff",
            fontWeight: 700,
            letterSpacing: "0.5px"
        }}
        >
        Calendar Sources
        </h2>
        {sourceError && <div role="alert" className="alert alert-danger">{sourceError}</div>}

        {child && (
        <div
            style={{
            background: "white",
            border: "1px solid #e6e6e6",
            borderRadius: "16px",
            padding: "16px",
            marginBottom: "24px"
            }}
        >
            <h3
            className="h4"
            style={{
                color: "#1f2a44",
                fontWeight: 600,
                marginBottom: "8px"
            }}
            >
            Active Child
            </h3>

            <div
            style={{
                color: "#64748b"
            }}
            >
            School: {child.school || "Not set"}
            <br />
            Local Authority:{" "}
            {child.schoolAuthority ||
                "Not set"}
            </div>
        </div>
        )}

        <div
        style={{
            background: "white",
            border: "1px solid #e6e6e6",
            borderRadius: "16px",
            padding: "24px",
            marginBottom: "24px"
        }}
        >
        <h3
            className="h4 mb-3"
            style={{
            color: "#1f2a44",
            fontWeight: 600
            }}
        >
            Find Calendars
        </h3>

        <p
            style={{
            color: "#64748b",
            marginBottom: "20px"
            }}
        >
            Search for school calendars,
            holiday calendars and downloadable
            calendar subscriptions.
        </p>

        <div
            style={{
            display: "grid",
            gridTemplateColumns:
                "repeat(auto-fit,minmax(240px,1fr))",
            gap: "16px"
            }}
        >
            <a
            href={`https://www.google.com/search?q=${encodeURIComponent(
                `${schoolAuthority === "" ? "" : schoolAuthority} council school term dates`
            )}`}
            target="_blank"
            rel="noreferrer"
            style={calendarCardStyle}
            >
            <strong>
                {schoolAuthority === "" ? "School" : schoolAuthority} Holidays
            </strong>

            <div
                style={calendarCardTextStyle}
            >
                {schoolAuthority === "" ? "" : schoolAuthority + " "}Local authority term dates
                and holiday calendars.
            </div>
            </a>

            <a
            href={`https://www.google.com/search?q=${encodeURIComponent(
                `${school === "" ? "" : school} calendar`
            )}`}
            target="_blank"
            rel="noreferrer"
            style={calendarCardStyle}
            >
            <strong>
                {school === "" ? "School Calendar" : school + " Calendar"}
            </strong>

            <div
                style={calendarCardTextStyle}
            >
                {school === "" ? "School" : school} events and notices.
            </div>
            </a>

            <a
            href={`https://www.google.com/search?q=${encodeURIComponent(
                `${school === "" ? "" : school} ics calendar`
            )}`}
            target="_blank"
            rel="noreferrer"
            style={calendarCardStyle}
            >
            <strong>
                {school === "" ? "ICS Calendar" : school + " ICS Calendar"}
            </strong>

            <div
                style={calendarCardTextStyle}
            >
                Search for {school === "" ? "school" : school} downloadable
                .ics files.
            </div>
            </a>

            <a
            href="https://school-term-dates.co.uk/"
            target="_blank"
            rel="noreferrer"
            style={calendarCardStyle}
            >
            <strong>
                School Term Dates UK
            </strong>

            <div
                style={calendarCardTextStyle}
            >
                Find school term dates across the UK.
            </div>
            </a>

            <a
            href="https://school-term-dates.co.uk/"
            target="_blank"
            rel="noreferrer"
            style={calendarCardStyle}
            >
            <strong>
                School Term Dates UK
            </strong>

            <div
                style={calendarCardTextStyle}
            >
                Find school term dates across the UK.
            </div>
            </a>

            <a
            href="https://calendar.google.com"
            target="_blank"
            rel="noreferrer"
            style={calendarCardStyle}
            >
            <strong>
                Google Calendar
            </strong>

            <div
                style={calendarCardTextStyle}
            >
                Export and manage
                calendars.
            </div>
            </a>

            <a
            href="https://outlook.live.com/calendar"
            target="_blank"
            rel="noreferrer"
            style={calendarCardStyle}
            >
            <strong>
                Outlook Calendar
            </strong>

            <div
                style={calendarCardTextStyle}
            >
                Export Outlook calendars.
            </div>
            </a>
        </div>
        </div>

        <div
        style={{
            background: "white",
            border: "1px solid #e6e6e6",
            borderRadius: "16px",
            padding: "24px",
            marginBottom: "24px"
        }}
        >
        <h3
            className="h4 mb-3"
            style={{
            color: "#1f2a44",
            fontWeight: 600
            }}
        >
            Tips
        </h3>

        <ul
            style={{
            marginBottom: 0,
            color: "#64748b"
            }}
        >
            <li>
            Check your school's website
            first.
            </li>

            <li>
            Many schools publish
            downloadable .ics files.
            </li>

            <li>
            Google and Outlook calendars
            can usually be exported.
            </li>

            <li>
            Sports clubs often provide
            fixture subscriptions.
            </li>
        </ul>
        </div>

        <CalendarSourceForm
        initialShowForm={location.state?.showAddForm === true}
        name={name}
        setName={setName}
        syncUrl={syncUrl}
        setSyncUrl={setSyncUrl}
        category={category}
        setCategory={setCategory}
        icsFile={icsFile}
        setIcsFile={setIcsFile}
        handleAddSource={handleAddSource}
        />

        <CalendarSourceList
        calendarSources={
            calendarSources
        }
        handleVisibilityToggle={
            (source, key) => runSourceAction(() => handleVisibilityToggle(source, key))
        }
        syncCalendarSource={
            (id) => runSourceAction(() => syncCalendarSource(id))
        }
        toggleCalendarSource={
            (id) => runSourceAction(() => toggleCalendarSource(id))
        }
        deleteCalendarSource={
            (id) => {
              if (window.confirm("Remove this source and its local imported events? The external calendar is unchanged.")) {
                runSourceAction(() => deleteCalendarSource(id));
              }
            }
        }
        />
    </div>
    );
}