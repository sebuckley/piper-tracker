import { useEffect, useState } from "react";
import { useAppStore } from "../store/useAppStore";
import "../styles/editDateModal.css";
import EmojiPicker from "./reusable/EmojiPicker";
import {
  DATE_EMOJIS,
  resolveDateEmoji,
  searchDateEmojis,
} from "../utils/dateEmojis";

export default function EditDateModal({
  date,
  onClose,
}) {
  const updateCustomEvent = useAppStore(
    (state) => state.updateCustomEvent
  );

  const deleteCustomEvent = useAppStore(
    (state) => state.deleteCustomEvent
  );


  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [newCategory, setNewCategory] = useState("");

useEffect(() => {
  setForm({
    ...date,

    allDay:
      date?.allDay ??
      !date?.duration,

    duration:
      date?.duration ?? 60,

    time:
      date?.time ?? "09:00",
  });
}, [date]);

  if (
    !form ||
    form.sourceType !== "custom"
  ) {
    return null;
  }

  const updateField = (
    field,
    value
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      await updateCustomEvent(
        form.id,
        {
          name: form.name,
          description:
            form.description || "",
          image: form.image || "",
          date: form.date,

          allDay:
            form.allDay ?? true,

          time: form?.time || "00:00",

          duration:
            form.allDay
              ? null
              : Number(
                  form.duration || 60
                ),

          categories:
            form.categories || [],

          countdownType:
            form.countdownType ||
            null,

          visibilityWhen:
            form.visibilityWhen ||
            "always",
        }
      );

      onClose();
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete =
    async () => {
      const confirmed =
        window.confirm(
          `Delete "${form.name}"?`
        );

      if (!confirmed) {
        return;
      }

      try {
        await deleteCustomEvent(
          form.id
        );

        onClose();
      } catch (error) {
        console.error(error);
      }
    };

  return (
    <div
      className="edit-date-modal-overlay"
      onClick={onClose}
    >
      <div
        className="edit-date-modal"
        onClick={(e) =>
          e.stopPropagation()
        }
      >
<div className="edit-date-modal-header">
  <button
    className="edit-date-close"
    onClick={onClose}
  >
    ✕
  </button>

  <div className="event-preview">
    {form.image || "📅"}
  </div>

  <h2>Edit Event</h2>

  <p>
    Update event details, visibility,
    categories and countdown settings.
  </p>
</div>

<div className="edit-date-modal-body">

  <div className="form-group">
    <label>Name</label>
    <input
      value={form.name || ""}
      onChange={(e) =>
        updateField(
          "name",
          e.target.value
        )
      }
    />
  </div>

  <div className="form-group">
    <label>Description</label>

    <textarea
      value={form.description || ""}
      onChange={(e) =>
        updateField(
          "description",
          e.target.value
        )
      }
    />
  </div>

<div className="form-group">

  <label className="checkbox-row">

    <input
      type="checkbox"
      checked={form.allDay}
      onChange={(e) =>
        updateField(
          "allDay",
          e.target.checked
        )
      }
    />

    <span>
      All Day Event
    </span>

  </label>

</div>

  <div className="form-row">

    <div className="form-group">
      <label>Date</label>

      <input
        type="date"
        value={(form.date || "").slice(
          0,
          10
        )}
        onChange={(e) =>
          updateField(
            "date",
            new Date(
              `${e.target.value}T00:00:00`
            ).toISOString()
          )
        }
      />
    </div>

{!form.allDay && (
  <div className="form-row">

    <div className="form-group">

      <label>
        Time
      </label>

      <input
        type="time"
        value={
          form.time || "09:00"
        }
        onChange={(e) =>
          updateField(
            "time",
            e.target.value
          )
        }
      />

    </div>

    <div className="form-group">

      <label>
        Duration
      </label>

      <select
        value={
          form.duration || 60
        }
        onChange={(e) =>
          updateField(
            "duration",
            Number(
              e.target.value
            )
          )
        }
      >
        <option value={15}>
          15 mins
        </option>

        <option value={30}>
          30 mins
        </option>

        <option value={45}>
          45 mins
        </option>

        <option value={60}>
          60 mins
        </option>

        <option value={90}>
          90 mins
        </option>

        <option value={120}>
          2 hours
        </option>

        <option value={180}>
          3 hours
        </option>

        <option value={240}>
          4 hours
        </option>

      </select>

    </div>

  </div>
)}

    <div className="form-group">
      <label>Emoji / Image</label>

<EmojiPicker
  value={form.image}
  onChange={(emoji) =>
    updateField("image", emoji)
  }
  suggestions={DATE_EMOJIS}
  resolve={resolveDateEmoji}
  searchFn={searchDateEmojis}

/>
    </div>

  </div>

  <div className="form-group">
    <label>Countdown Type</label>

    <div className="countdown-types">

      {[
        "show",
        "holiday",
        "trip",
        "meal",
        "family",
        "birthday",
      ].map((type) => (
        <button
          key={type}
          type="button"
          className={`type-pill ${
            form.countdownType === type
              ? "active"
              : ""
          }`}
          onClick={() =>
            updateField(
              "countdownType",
              type
            )
          }
        >
          {type}
        </button>
      ))}
    </div>
  </div>


<div className="categories-container">

  {form.categories?.map((category) => (
    <span
      key={category}
      className="category-pill"
    >
      {category}

      <button
        type="button"
        className="remove-pill"
        onClick={() =>
          updateField(
            "categories",
            form.categories.filter(
              (c) => c !== category
            )
          )
        }
      >
        ✕
      </button>
    </span>
  ))}

  <input
    className="category-input"
    placeholder="Add category..."
    value={newCategory}
    onChange={(e) =>
      setNewCategory(e.target.value)
    }
    onKeyDown={(e) => {
      if (
        e.key === "Enter" &&
        newCategory.trim()
      ) {
        e.preventDefault();

        updateField(
          "categories",
          [
            ...(form.categories || []),
            newCategory.trim(),
          ]
        );

        setNewCategory("");
      }
    }}
  />

</div>

  <div className="form-group">
    <label>Visibility</label>

    <select
      value={
        form.visibilityWhen ||
        "always"
      }
      onChange={(e) =>
        updateField(
          "visibilityWhen",
          e.target.value
        )
      }
    >
      <option value="always">
        Always
      </option>

      <option value="withinOneMonth">
        Within One Month
      </option>

      <option value="withinThreeMonths">
        Within Three Months
      </option>

      <option value="withinSixMonths">
        Within Six Months
      </option>

      <option value="withinTwelveMonths">
        Within Twelve Months
      </option>
    </select>
  </div>

</div>

<div className="edit-date-modal-footer">



  <div className="footer-actions">

    <button
      className="secondary-button"
      onClick={onClose}
    >
      Cancel
    </button>

    <button
      className="primary-button"
      onClick={handleSave}
      disabled={saving}
    >
      {saving
        ? "Saving..."
        : "Save Changes"}
    </button>

  </div>

  <div>

    <button
    className="danger-button"
    onClick={handleDelete}
  >
    Delete Event
  </button>

  </div>
</div>
      </div>
    </div>
  );
}