import { useState } from "react";

import { useAppStore }
  from "../../store/useAppStore";

import EventTypeSelector
  from "./EventTypeSelector";

import EventBasicDetails
  from "./EventBasicDetails";

import TripDetailsSection
  from "./TripDetailsSection";

import TravelDetailsSection
  from "./TravelDetailsSection";

import ChildEventBuilder
  from "./ChildEventBuilder";

import { EVENT_TYPES } from "../../data/eventTypes";
import { getDateKey, normaliseDate } from "../../utils/dates";
import { calendarDateKey, clampCalendarDate } from "../../utils/calendarDetails";
import FlightFields from "./FlightFields";

function formDate(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return getDateKey(normaliseDate(value)) || "";
}

const DEFAULT_FORM = {
  eventType: "",

  status: "planned",

  name: "",

  description: "",

  image: "📅",

  date: "",

  startDate: "",

  endDate: "",

  destination: "",

  accommodation: "",

  venue: "",

  from: "",

  to: "",

  departureDate: "",

  departureTime: "",

  arrivalDate: "",

  arrivalTime: "",

  allDay: true,

  time: "09:00",

  duration: 60,

  visibilityWhen: "always",

  countdownVisibility: "automatic",

  categories: [],
  isCruise: false,
  cruiseDays: {},
};


export default function EventForm({
  mode = "create",
  formType = "modal",
  event = null,
  isOpen = true,
  onClose,
  onSave,
  initialDate = "",
  holiday = null,
  holidayMissing = false,
  selectedChildId = null,
}) {

  console.log(event)

  const addEvent =
    useAppStore(
      (state) =>
        state.addEvent
    );
  const customEvents = useAppStore((state) => state.customEvents || []);
  const deleteEventWithLinks = useAppStore((state) => state.deleteEventWithLinks);
  const deleteEmbeddedEvent = useAppStore((state) => state.deleteEmbeddedEvent);

  const [saving, setSaving] =
    useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveError, setSaveError] =
    useState("");
  const [cruiseDate, setCruiseDate] = useState(initialDate || formDate(event?.startDate || event?.date));

const [childEvents,
  setChildEvents] =
    useState(
      event?.childEvents || []
    );

const [form, setForm] =
  useState(
    event
      ? {
          ...DEFAULT_FORM,
          ...event,
          eventType: EVENT_TYPES.some((type) => type.value === event.eventType)
            ? event.eventType
            : EVENT_TYPES.find((type) => event.categories?.includes(type.value))?.value || "other",
          date: clampCalendarDate(formDate(event.date), holiday?.startDate, holiday?.endDate),
          startDate: clampCalendarDate(formDate(event.startDate || event.date), holiday?.startDate, holiday?.endDate),
          endDate: clampCalendarDate(formDate(event.endDate), holiday?.startDate, holiday?.endDate),
          departureDate: clampCalendarDate(formDate(event.departureDate), holiday?.startDate, holiday?.endDate),
          departureDateTime: event.departureDateTime && holiday
            ? `${clampCalendarDate(event.departureDateTime.slice(0, 10), holiday.startDate, holiday.endDate)}${event.departureDateTime.slice(10)}`
            : event.departureDateTime || "",
          arrivalDateTime: event.arrivalDateTime && holiday
            ? `${clampCalendarDate(event.arrivalDateTime.slice(0, 10), holiday.startDate, holiday.endDate)}${event.arrivalDateTime.slice(10)}`
            : event.arrivalDateTime || "",
          ...(event.flightDepartureDate && holiday ? {
            flightDepartureDate: clampCalendarDate(event.flightDepartureDate, holiday.startDate, holiday.endDate),
          } : {}),
          ...(event.flightArrivalDate && holiday ? {
            flightArrivalDate: clampCalendarDate(event.flightArrivalDate, holiday.startDate, holiday.endDate),
          } : {}),
          allDay: event.isAllDay ?? event.allDay ?? !event.duration,
          time: event.time ?? DEFAULT_FORM.time,
          duration: event.duration ?? DEFAULT_FORM.duration,
        }
      : { ...DEFAULT_FORM, date: initialDate, startDate: initialDate, departureDate: initialDate,
          holidayLink: holiday ? { key: holiday.key, name: holiday.name } : null }
  );

  const updateField =
    (
      field,
      value
    ) => {

      setForm((current) => {
        let adjusted = value;
        if (holiday && ["flightDepartureDate", "flightArrivalDate"].includes(field)) {
          adjusted = clampCalendarDate(value, holiday.startDate, holiday.endDate);
        }
        if (holiday && ["date", "startDate", "endDate", "departureDate", "arrivalDate"].includes(field)) {
          adjusted = clampCalendarDate(value, holiday.startDate, holiday.endDate);
        }
        if (holiday && value && ["departureDateTime", "arrivalDateTime"].includes(field)) {
          adjusted = `${clampCalendarDate(value.slice(0, 10), holiday.startDate, holiday.endDate)}${value.slice(10)}`;
        }
        return {
          ...current,
          [field]: adjusted,
          ...(field === "flightDepartureDate" ? { date: adjusted } : {}),
          ...(field === "flightDepartureTime" ? { time: adjusted } : {}),
          ...(field === "departureDateTime" && adjusted ? { date: adjusted.slice(0, 10), time: adjusted.slice(11, 16) } : {}),
        };
      });

    };

  const isTrip =
    [
      "holiday",
      "weekendAway",
    ].includes(
      form.eventType
    );

  const isTravel =
    form.eventType ===
    "travel";

  const isTimedEvent =
    [
      "meal",
      "show",
      "sport",
    ].includes(
      form.eventType
    ) || form.eventType === "flight" || (!isTrip && !isTravel && !form.allDay);

  const resetForm =
    () => {

      setChildEvents(
        []
      );

      setForm({

        eventType:
          "holiday",

        status:
          "planned",

        name: "",

        description:
          "",

        image: "📅",

        date: "",

        startDate: "",

        endDate: "",

        destination: "",

        accommodation: "",

        venue: "",

        from: "",

        to: "",

        departureDate: "",

        departureTime: "",

        arrivalDate: "",

        arrivalTime: "",

        allDay: true,

        time: "09:00",

        duration: 60,

        visibilityWhen:
          "always",

        categories: [],
      });

    };

  const handleSave =
    async () => {

      if (
        !form.name?.trim()
      ) {
        setSaveError("Enter an event name.");
        return;
      }

      if (holidayMissing) {
        setSaveError("The linked holiday is no longer available. Reload the calendar before editing this event.");
        return;
      }

      const start = isTrip
        ? form.startDate
        : isTravel
        ? form.departureDate
        : form.date;

      if (!start || (!isTimedEvent && !isTravel && form.endDate && form.endDate < start)) {
        setSaveError(
          !start
            ? "Enter a start date for the event."
            : "The end date must not be before the start date."
        );
        return;
      }

      if (isTimedEvent && (!Number.isInteger(Number(form.duration)) ||
          Number(form.duration) <= 0 || Number(form.duration) >= 1440)) {
        setSaveError("Duration must be between 1 and 1439 minutes.");
        return;
      }

      if ((isTrip || isTravel) && childEvents.some((child) => !formDate(child.date))) {
        setSaveError("Enter a date for each trip timeline item.");
        return;
      }

      const tripEnd = form.endDate || form.startDate;
      if (isTrip && event?.id) {
        const key = JSON.stringify(["custom", event.sourceId || "", event.id]);
        const outside = customEvents.filter((item) => item.holidayLink?.key === key).some((item) => {
          const dates = [item.startDate || item.date, item.endDate, item.departureDateTime, item.arrivalDateTime,
            item.flightDepartureDate, item.flightArrivalDate,
            ...(item.childEvents || []).flatMap((child) => [child.date, child.departureDateTime, child.arrivalDateTime,
              child.flightDepartureDate, child.flightArrivalDate])]
            .filter(Boolean).map((value) => typeof value === "string" && value.includes("T") && /^\d{4}-\d{2}-\d{2}T/.test(value) && value.length === 16
              ? value.slice(0, 10) : calendarDateKey(value));
          return dates.some((date) => date < form.startDate || date > tripEnd);
        });
        if (outside) {
          setSaveError("Move linked events into the new holiday dates before changing the holiday range.");
          return;
        }
      }
      if (isTrip && Object.keys(form.cruiseDays || {}).some((date) => date < form.startDate || date > tripEnd)) {
        setSaveError("Cruise day details must be within the holiday dates. Update those details before changing the range.");
        return;
      }

      const childStart = isTrip ? form.startDate : holiday?.startDate;
      const childEnd = isTrip ? tripEnd : holiday?.endDate;
      if (childStart && childEnd && childEvents.some((child) =>
        [formDate(child.date), child.departureDateTime?.slice(0, 10), child.arrivalDateTime?.slice(0, 10),
          child.flightDepartureDate, child.flightArrivalDate]
          .filter(Boolean).some((date) => date < childStart || date > childEnd))) {
        setSaveError("Move each trip timeline item and flight date into the holiday dates before saving.");
        return;
      }

      try {

        setSaveError("");
        setSaving(
          true
        );

        const payload = {

        sourceType:
            "custom",

        ...form,

        date:
          new Date(`${start}T00:00:00`).toISOString(),

        startDate: isTrip ? form.startDate : "",
        endDate: isTimedEvent || isTravel ? "" : form.endDate,
        allDay: !isTimedEvent,
        isAllDay: !isTimedEvent,
        duration: isTimedEvent ? Number(form.duration) : null,
        ...(form.eventType === "flight" ? {
          time: form.flightDepartureTime ?? (form.departureDateTime?.slice(11, 16) || event?.time || ""),
        } : {}),

        childEvents,
        type: form.eventType === "flight" ? "flight" : null,

        categories: [
            ...new Set([
            form.eventType,
            ...(form.categories || []),
            ]),
        ],

        visibility: event?.visibility || {
            calendar: true,
            agenda: true,
            countdowns: true,
            weekView: true,
            monthView: true,
            yearView: true,
        },
        };

        if (onSave) {

        await onSave(
            payload
        );

        } else {

        await addEvent(
            payload
        );

        }

        resetForm();

        if (
        formType === "modal"
        ) {
        onClose?.();
        }

      } catch (
        error
      ) {

        console.error(
          error
        );
        setSaveError("Could not save the event. Please try again.");

      } finally {

        setSaving(
          false
        );

      }
    };

if (
  formType === "modal" &&
  !isOpen
) {
  return null;
}

const formContent = (

    <div
      className={
        formType === "modal"
          ? "modal-panel"
          : ""
      }
      style={{
        background:"#fff",
        border:"1px solid #e5e7eb",
        borderRadius:20,
        padding:24,
        maxWidth:
          formType === "modal"
            ? "1000px"
            : "100%",
        margin:
          formType === "modal"
            ? "0 auto"
            : "12px 0px",
      }}
    >
      <h2>
        {mode === "edit"
          ? "Edit Event"
          : "Create Event"}
      </h2>

      <p
        style={{
          color:
            "#64748b",
          marginBottom:
            24,
        }}
      >
        Create holidays,
        trips, meals,
        travel plans,
        activities and
        future family
        events.
      </p>

      {holiday && <p>Linked holiday: {holiday.name} ({holiday.startDate} – {holiday.endDate})</p>}
      {holidayMissing && <p role="alert">The linked holiday is no longer available. Reload the calendar before editing this event.</p>}

      <EventTypeSelector
        value={
          form.eventType
        }
        onChange={(
          value
        ) =>
              updateField(
                "eventType",
                value
              )
        }
      />

      { form.event !== "" && (

        <>

          <EventBasicDetails
            form={form}
            updateField={
              updateField
            }
          />

          <div className="mt-3">
            <label htmlFor="event-countdown-visibility" className="form-label">Countdown visibility</label>
            <select id="event-countdown-visibility" className="form-select"
              value={form.countdownVisibility || "automatic"}
              onChange={(e) => updateField("countdownVisibility", e.target.value)}>
              <option value="automatic">Automatic</option>
              <option value="show">Show in countdown</option>
              <option value="hide">Hide from countdown</option>
            </select>
            {holiday && <small className="text-muted">Automatic uses the linked holiday's countdown.</small>}
          </div>

          {isTrip && (
            <>
            <TripDetailsSection
              form={form}
              updateField={
                updateField
              }
            />
            {form.isCruise && (
              <div className="mt-3">
                <h5>Cruise day details</h5>
                <label>Date
                  <input type="date" className="form-control" value={cruiseDate}
                    min={form.startDate || undefined} max={form.endDate || form.startDate || undefined}
                    onChange={(e) => setCruiseDate(clampCalendarDate(e.target.value, form.startDate, form.endDate || form.startDate))} />
                </label>
                {cruiseDate && (
                  <>
                    <label className="d-block mt-2">
                      <input type="checkbox" checked={!!form.cruiseDays?.[cruiseDate]?.isSeaDay}
                        onChange={(e) => updateField("cruiseDays", {
                          ...form.cruiseDays, [cruiseDate]: { port: e.target.checked ? "" : (form.cruiseDays?.[cruiseDate]?.port || ""), isSeaDay: e.target.checked },
                        })} />{" "}At sea
                    </label>
                    <label>Port
                      <input className="form-control" value={form.cruiseDays?.[cruiseDate]?.port || ""}
                        disabled={!!form.cruiseDays?.[cruiseDate]?.isSeaDay}
                        onChange={(e) => updateField("cruiseDays", {
                          ...form.cruiseDays, [cruiseDate]: { port: e.target.value, isSeaDay: false },
                        })} />
                    </label>
                    <button type="button" className="btn btn-sm app-btn-secondary ms-2" onClick={() => {
                      const days = { ...form.cruiseDays };
                      delete days[cruiseDate];
                      updateField("cruiseDays", days);
                    }}>Clear day details</button>
                  </>
                )}
              </div>
            )}
            </>
          )}

          {isTravel && (
            <TravelDetailsSection
              form={form}
              updateField={
                updateField
              }
            />
          )}

          {form.eventType === "flight" && (
            <div className="mt-3"><FlightFields flight={form} updateField={updateField}
              minDate={holiday?.startDate} maxDate={holiday?.endDate} /></div>
          )}

          {!isTrip &&
          !isTravel && form.eventType !== "flight" && (
            <div
              style={{
                marginTop: 24,
              }}
            >
              <label>
                Date
              </label>

              <input
                type="date"
                min={holiday?.startDate}
                max={holiday?.endDate}
                className="form-control"
                value={
                  form.date
                }
                onChange={(
                  e
                ) =>
                  updateField(
                    "date",
                    e.target.value
                  )
                }
              />
              {!isTimedEvent && (
                <>
                  <label>
                    End Date (optional)
                  </label>
                  <input
                    type="date"
                    min={holiday?.startDate}
                    max={holiday?.endDate}
                    className="form-control"
                    value={form.endDate}
                    onChange={(e) => updateField("endDate", e.target.value)}
                  />
                </>
              )}
              {!["meal", "show", "sport"].includes(form.eventType) && (
                <label>
                  <input
                    type="checkbox"
                    checked={!form.allDay}
                    onChange={(e) => updateField("allDay", !e.target.checked)}
                  />{" "}
                  Timed event
                </label>
              )}
            </div>
          )}

          {isTimedEvent && form.eventType !== "flight" && (
            <div
              className="row g-3 mt-2"
            >
              <div className="col-md-6">
                <label>
                  Time
                </label>

                <input
                  type="time"
                  className="form-control"
                  value={
                    form.time
                  }
                  onChange={(
                    e
                  ) =>
                    updateField(
                      "time",
                      e.target.value
                    )
                  }
                />
              </div>

              <div className="col-md-6">
                <label>
                  Duration
                </label>

                <input
                  type="number"
                  className="form-control"
                  min="1"
                  max="1439"
                  value={
                    form.duration
                  }
                  onChange={(
                    e
                  ) =>
                    updateField(
                      "duration",
                      Number(
                        e.target.value
                      )
                    )
                  }
                />
              </div>
            </div>
          )}

          {(isTrip ||
            isTravel) && (
            <ChildEventBuilder
              childEvents={
                childEvents
              }
              setChildEvents={
                setChildEvents
              }
              minDate={isTrip ? form.startDate : holiday?.startDate}
              maxDate={isTrip ? (form.endDate || form.startDate) : holiday?.endDate}
              selectedChildId={selectedChildId}
              defaultDate={isTrip ? clampCalendarDate(initialDate || form.startDate, form.startDate, form.endDate || form.startDate) : initialDate}
            />
          )}

        </>

      )}

      <div
        className="d-flex justify-content-end gap-2 mt-4"
      >
        {saveError && <p role="alert">{saveError}</p>}
        {mode === "edit" && event && !confirmDelete && (
          <button type="button" className="btn btn-outline-danger" onClick={() => setConfirmDelete(true)}>
            Delete
          </button>
        )}
        <button
          type="button"
          className="btn app-btn-secondary"
            onClick={() => {

            resetForm();

            onClose?.();

            }}
        >
          Cancel
        </button>

        <button
          type="button"
          className="btn app-btn-primary"
          onClick={
            handleSave
          }
          disabled={
            saving
          }
        >
        {saving
        ? "Saving..."
        : mode === "edit"
        ? "Save Changes"
        : "Create Event"}
        </button>
      </div>

      {confirmDelete && (
        <div role="alert" className="mt-3">
          <p>Delete {selectedChildId ? "this timeline item" : `"${event.name}"`}? This cannot be undone.</p>
          {!selectedChildId && <p>Deleting only this event preserves linked events and timeline items as separate events.</p>}
          <div className="d-flex flex-wrap gap-2">
            {[false, ...(!selectedChildId && (event.childEvents?.length || customEvents.some((item) =>
              item.holidayLink?.key === JSON.stringify(["custom", event.sourceId || "", event.id]))) ? [true] : [])].map((deleteLinked) => (
              <button key={String(deleteLinked)} type="button" disabled={saving} className="btn btn-danger" onClick={async () => {
                try {
                  setSaving(true);
                  setSaveError("");
                  if (selectedChildId) await deleteEmbeddedEvent(event, selectedChildId);
                  else await deleteEventWithLinks(event.id, deleteLinked);
                  onClose?.();
                } catch (error) {
                  console.error("Could not delete event", error);
                  setSaveError(error.message || "Could not delete the event.");
                } finally {
                  setSaving(false);
                }
              }}>
                {selectedChildId ? "Delete timeline item" : deleteLinked ? "Delete event and linked items" : "Delete event only"}
              </button>
            ))}
            <button type="button" className="btn app-btn-secondary" onClick={() => setConfirmDelete(false)}>Keep event</button>
          </div>
        </div>
      )}

    </div>

);

if (
  formType === "modal"
) {

  if (!isOpen) {
    return null;
  }

  return (
    <div
      onClick={() =>
        onClose?.()
      }
      style={{
        position: "fixed",
        inset: 0,
        background:
          "rgba(0,0,0,0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        zIndex: 9999,
      }}
    >
      <div
        onClick={(e) =>
          e.stopPropagation()
        }
        style={{
          background:
            "#fff",
          borderRadius: 20,
          width: "100%",
          maxWidth: "1000px",
          maxHeight: "90vh",
          overflowY: "auto",
          padding: 24,
          boxShadow:
            "0 20px 60px rgba(0,0,0,0.3)",
        }}
      >
        {formContent}
      </div>
    </div>
  );
}

  return (
    <div
      style={{
        background:
          "#fff",
        border:
          "1px solid #e5e7eb",
        borderRadius: 20,
        padding: 24,
      }}
    >
      {formContent}
    </div>
  );
}