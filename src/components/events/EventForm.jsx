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

  categories: [],
};


export default function EventForm({
  mode = "create",
  formType = "modal",
  event = null,
  isOpen = true,
  onClose,
  onSave,
}) {

  console.log(event)

  const addEvent =
    useAppStore(
      (state) =>
        state.addEvent
    );

  const [saving, setSaving] =
    useState(false);
  const [saveError, setSaveError] =
    useState("");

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
          date: formDate(event.date),
          startDate: formDate(event.startDate || event.date),
          endDate: formDate(event.endDate),
          departureDate: formDate(event.departureDate),
          allDay: event.allDay ?? !event.duration,
          time: event.time ?? DEFAULT_FORM.time,
          duration: event.duration ?? DEFAULT_FORM.duration,
        }
      : DEFAULT_FORM
  );

  const updateField =
    (
      field,
      value
    ) => {

      setForm(
        (current) => ({
          ...current,

          [field]:
            value,
        })
      );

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
    ) || (!isTrip && !isTravel && !form.allDay);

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
        duration: isTimedEvent ? Number(form.duration) : null,

        childEvents,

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

          {isTrip && (
            <TripDetailsSection
              form={form}
              updateField={
                updateField
              }
            />
          )}

          {isTravel && (
            <TravelDetailsSection
              form={form}
              updateField={
                updateField
              }
            />
          )}

          {!isTrip &&
          !isTravel && (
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

          {isTimedEvent && (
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
            />
          )}

        </>

      )}

      <div
        className="d-flex justify-content-end gap-2 mt-4"
      >
        {saveError && <p role="alert">{saveError}</p>}
        <button
          type="button"
          className="secondary-button"
            onClick={() => {

            resetForm();

            onClose?.();

            }}
        >
          Cancel
        </button>

        <button
          type="button"
          className="primary-button"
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