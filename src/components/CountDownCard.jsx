
import { useState } from "react";
import "../styles/countdownCard.css";
import EventForm from "./events/EventForm";
import CogIcon from "./reusable/icons/cog";
import { useAppStore } from "../store/useAppStore";
import { getNumberOfDaysUntilDate } from "../utils/dates";

const CountdownCard = ({ date }) => {

  const isBirthday = date.dateType === "birthday";
  const days = date.numberOfDaysUntil;
  const image = date?.image;
  const [editingDate, setEditingDate] = useState(null);
  const [editError, setEditError] = useState("");
  const customEvents = useAppStore((state) => state.customEvents);
  const updateCustomEvent = useAppStore((state) => state.updateCustomEvent);

  return (

    <>
<div className="countdown-card">

  <div className="countdown-image">
    {image ? (
      image.startsWith("./") || image.startsWith("http") ? (
        <img src={image} alt={date.name} />
      ) : (
        <span className="countdown-emoji">{image}</span>
      )
    ) : (
      <span className="countdown-emoji">
        {isBirthday ? "🎂" : "📅"}
      </span>
    )}
  </div>

  <div className="countdown-content">
<div className="countdown-title-row">

  <div className="countdown-title">
    {isBirthday
      ? `${date.name}'s birthday`
      : date.name}
  </div>

  {date.sourceType === "custom" && (
    <div className="countdown-actions">
      <button
        className="card-action"
        onClick={() => {
          const original = customEvents.find(
            (event) => event.id === (date.originalEventId || date.id)
          );
          if (!original) {
            console.error("Could not find the original custom event", date.originalEventId || date.id);
            setEditError("Could not find this event to edit. Please reload and try again.");
            return;
          }
          setEditError("");
          setEditingDate(original);
        }}
        aria-label="Edit event"
        title="Edit event"
      >
        <CogIcon size={16} color="currentColor" />
      </button>
    </div>
  )}

</div>

    <div className="countdown-subtitle">
      {days === 0
        ? "Today!"
        : days === 1
        ? "Tomorrow"
        : `In ${days} days`}
    </div>

    {date.categories?.length > 0 && (
      <div className="countdown-tags">
        {date.categories.map(category => (
          <span className="piper-tag" key={category}>{category}</span>
        ))}
      </div>
    )}
  </div>

  <div className="countdown-number">
    <span>{days}</span>
    <small>{days === 1 ? "DAY" : "DAYS"}</small>


  </div>


</div>

  {editError && <p role="alert">{editError}</p>}

  {editingDate && (
    <EventForm
      mode="edit"
      event={editingDate}
      onClose={() => setEditingDate(null)}
      onSave={async (updates) => {
        const days = getNumberOfDaysUntilDate(updates.date);
        await updateCustomEvent(editingDate.id, {
          ...updates,
          numberOfDaysUntil: days,
          withinOneMonth: days <= 31,
          withinThreeMonths: days <= 92,
          withinSixMonths: days <= 183,
          withinTwelveMonths: days <= 365,
        });
      }}
    />
  )}

  </>

  );
};

export default CountdownCard;
