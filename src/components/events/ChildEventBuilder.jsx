import ChildEventCard from "./ChildEventCard";

import {
  CHILD_EVENT_TYPES,
} from "../../data/eventTypes";

export default function ChildEventBuilder({
  childEvents,
  setChildEvents,
  minDate,
  maxDate,
  selectedChildId,
  defaultDate = "",
}) {

  const addChild =
    (typeDef) => {

      setChildEvents(
        (current) => [

          ...current,

          {
            id:
              crypto.randomUUID(),

            type:
              typeDef.value,

            icon:
              typeDef.icon,

            label:
              typeDef.label,

            name: "",

            description:
              "",

            date: defaultDate,

            time: "",
          },

        ]
      );
    };

  const removeChild =
    (id) => {

      setChildEvents(
        (current) =>
          current.filter(
            (item) =>
              item.id !== id
          )
      );

    };

const updateChild =
  (
    id,
    field,
    value
  ) => {

    setChildEvents(
      (current) =>
        current.map(
          (
            item
          ) =>
            item.id === id
              ? {
                  ...item,

                  [field]: value,
                }
              : item
        )
    );

  };

  return (
    <div
      style={{
        marginTop: 32,
      }}
    >
      <h4>
        Trip Timeline
      </h4>

      <p
        style={{
          color:
            "#64748b",
        }}
      >
        Flights,
        hotels,
        activities,
        meals and
        reminders.
      </p>

      <div
        className="d-flex flex-wrap gap-2 mb-4"
      >
        {CHILD_EVENT_TYPES.map(
          (type) => (
            <button
              key={
                type.value
              }
              type="button"
              className="btn app-btn-secondary"
              onClick={() =>
                addChild(
                  type
                )
              }
            >
              {type.icon}{" "}
              {type.label}
            </button>
          )
        )}
      </div>

      {childEvents.map(
        (child) => (
          <ChildEventCard
            key={child.id}
            child={child}
            onUpdate={
              updateChild
            }
            onRemove={
              removeChild
            }
            minDate={minDate}
            maxDate={maxDate}
            selected={child.id === selectedChildId}
          />
        )
      )}
    </div>
  );
}