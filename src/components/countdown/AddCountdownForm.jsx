import { useState } from "react";
import { useAppStore } from "../../store/useAppStore";

import EmojiPicker from "../reusable/EmojiPicker";

import {
  DATE_EMOJIS,
  resolveDateEmoji,
  searchDateEmojis,
} from "../../utils/dateEmojis";

export default function AddCountdownForm() {
  const addCountdown = useAppStore(
    (state) => state.addCountdown
  );

  const [showForm, setShowForm] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [newCategory, setNewCategory] =
    useState("");

  const [form, setForm] =
    useState({
      name: "",
      description: "",
      image: "📅",
      date: "",
      countdownType: "holiday",
      categories: ["countdown"],
      allDay: true,
      time: "09:00",
      duration: 60,
      visibilityWhen: "always",
    });

  const COUNTDOWN_TYPES = [
    {
      value: "holiday",
      label: "Holiday",
      icon: "🏖️",
    },
    {
      value: "weekendAway",
      label: "Weekend Away",
      icon: "🚗",
    },
    {
      value: "dayOut",
      label: "Day Out",
      icon: "🎢",
    },
    {
      value: "meal",
      label: "Meal",
      icon: "🍽️",
    },
    {
      value: "birthday",
      label: "Birthday",
      icon: "🎂",
    },
    {
      value: "celebration",
      label: "Celebration",
      icon: "🎉",
    },
    {
      value: "show",
      label: "Show",
      icon: "🎭",
    },
    {
      value: "sport",
      label: "Sport",
      icon: "⚽",
    },
    {
      value: "travel",
      label: "Travel",
      icon: "✈️",
    },
    {
      value: "other",
      label: "Other",
      icon: "📅",
    },
  ];

  const updateField = (
    field,
    value
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setForm({
      name: "",
      description: "",
      image: "📅",
      date: "",
      countdownType: "holiday",
      categories: ["countdown"],
      allDay: true,
      time: "09:00",
      duration: 60,
      visibilityWhen: "always",
    });

    setNewCategory("");
  };

  const handleSave =
    async () => {
      if (
        !form.name.trim() ||
        !form.date
      ) {
        return;
      }

      try {
        setSaving(true);

        await addCountdown({
          sourceType: "custom",

          name: form.name.trim(),

          description:
            form.description || "",

          image:
            form.image || "📅",

          date: new Date(
            `${form.date}T00:00:00`
          ).toISOString(),

          allDay:
            form.allDay,

          time:
            form.time,

          duration:
            form.allDay
              ? null
              : Number(
                  form.duration
                ),

          category: [
            "countdown",
            form.countdownType,
          ],

          categories: [
            "countdown",
            ...(form.categories ||
              []).filter(
              (category) =>
                category !==
                "countdown"
            ),
          ],

          countdownType:
            form.countdownType,

          visibilityWhen:
            form.visibilityWhen,
        });

        resetForm();
        setShowForm(false);
      } catch (error) {
        console.error(error);
      } finally {
        setSaving(false);
      }
    };

  const handleCancel = () => {
    resetForm();
    setShowForm(false);
  };

  return (
    <div className="mb-4">

      <div className="d-flex justify-content-end mb-3">
        <button
          type="button"
          className="btn"
          onClick={() =>
            setShowForm(
              (current) =>
                !current
            )
          }
          style={{
            background:
              "#b300ff",
            color: "#fff",
            border: "none",
            borderRadius:
              "12px",
            fontWeight: 600,
          }}
        >
          {showForm
            ? "Close"
            : "Add Countdown"}
        </button>
      </div>

      {showForm && (
        <div
          style={{
            background:
              "#fff",
            border:
              "1px solid #e5e7eb",
            borderRadius:
              "20px",
            width: "100%",
            overflow:
              "visible",
          }}
        >

          <div
            style={{
              padding: "24px",
              borderBottom:
                "1px solid #e5e7eb",
            }}
          >
            <div
              style={{
                fontSize:
                  "3rem",
                marginBottom:
                  "12px",
              }}
            >
              {form.image ||
                "📅"}
            </div>

            <h2
              style={{
                margin: 0,
                color:
                  "#1f2a44",
              }}
            >
              New Countdown
            </h2>

            <p
              style={{
                marginTop:
                  "8px",
                color:
                  "#64748b",
              }}
            >
              Create a new
              countdown event.
            </p>
          </div>

          <div
            style={{
              padding: "24px",
            }}
          >

            <div
              style={{
                display:
                  "grid",
                gridTemplateColumns:
                  "repeat(auto-fit,minmax(320px,1fr))",
                gap: "20px",
              }}
            >

              <div>
                <label>
                  Name
                </label>

                <input
                  className="form-control"
                  value={
                    form.name
                  }
                  onChange={(
                    e
                  ) =>
                    updateField(
                      "name",
                      e.target
                        .value
                    )
         }
                />
              </div>

              <div>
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
                      e.target
                        .value
                    )
                  }
                />
              </div>

              <div>
                <label>
                  Visibility
                </label>

                <select
                  className="form-select"
                  value={
                    form.visibilityWhen
                  }
                  onChange={(
                    e
                  ) =>
                    updateField(
                      "visibilityWhen",
                      e.target
                        .value
                    )
                  }
                >
                  <option value="always">
                    Always
                  </option>

                  <option value="withinOneMonth">
                    Within One
                    Month
                  </option>

                  <option value="withinThreeMonths">
                    Within Three
                    Months
                  </option>

                  <option value="withinSixMonths">
                    Within Six
                    Months
                  </option>

                  <option value="withinTwelveMonths">
                    Within Twelve
                    Months
                  </option>
                </select>
              </div>

              <div>
                <label>
                  Emoji / Image
                </label>

                <EmojiPicker
                  value={
                    form.image
                  }
                  onChange={(
                    emoji
                  ) =>
                    updateField(
                      "image",
                      emoji
                    )
                  }
                  suggestions={
                    DATE_EMOJIS
                  }
                  resolve={
                    resolveDateEmoji
                  }
                  searchFn={
                    searchDateEmojis
                  }
                />
              </div>
            </div>

            <div
              style={{
                marginTop:
                  "20px",
              }}
            >
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={
                    form.allDay
                  }
                  onChange={(
                    e
                  ) =>
                    updateField(
                      "allDay",
                      e.target
                        .checked
                    )
                  }
                />

                <span>
                  All Day Event
                </span>
              </label>
            </div>

            {!form.allDay && (
              <div
                style={{
                  display:
                    "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit,minmax(220px,1fr))",
                  gap: "20px",
                  marginTop:
                    "20px",
                }}
              >
                <div>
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
                        e.target
                          .value
                      )
                    }
                  />
                </div>

                <div>
                  <label>
                    Duration
                  </label>

                  <select
                    className="form-select"
                    value={
                      form.duration
                    }
                    onChange={(
                      e
                    ) =>
                      updateField(
                        "duration",
                        Number(
                          e.target
                            .value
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

            <div
              style={{
                marginTop:
                  "24px",
              }}
            >
              <label>
                Countdown Type
              </label>

              <div className="countdown-types">
                {COUNTDOWN_TYPES.map(
                  (
                    type
                  ) => (
                    <button
                      key={
                        type.value
                      }
                      type="button"
                      className={`type-pill ${
                        form.countdownType ===
                        type.value
                          ? "active"
                          : ""
                      }`}
                      onClick={() =>
                        updateField(
                          "countdownType",
                          type.value
                        )
                      }
                    >
                      {
                        type.icon
                      }{" "}
                      {
                        type.label
                      }
                    </button>
                  )
                )}
              </div>
            </div>

            <div
              style={{
                marginTop:
                  "24px",
              }}
            >
              <label>
                Description
              </label>

              <textarea
                className="form-control"
                rows={4}
                value={
                  form.description
                }
                onChange={(
                  e
                ) =>
                  updateField(
                    "description",
                    e.target
                      .value
                  )
                }
              />
            </div>

            <div
              style={{
                marginTop:
                  "24px",
              }}
            >
              <label>
                Categories
              </label>

              <div className="categories-container">

                {form.categories?.map(
                  (
                    category
                  ) => (
                    <span
                      key={
                        category
                      }
                      className="category-pill"
                    >
                      {
                        category
                      }

                      <button
                        type="button"
                        className="remove-pill"
                        onClick={() =>
                          updateField(
                            "categories",
                            form.categories.filter(
                              (
                                c
                              ) =>
                                c !==
                                category
                            )
                          )
                        }
                      >
                        ✕
                      </button>
                    </span>
                  )
                )}

                <input
                  className="category-input"
                  value={
                    newCategory
                  }
                  placeholder="Add category..."
                  onChange={(
                    e
                  ) =>
                    setNewCategory(
                      e.target
                        .value
                    )
                  }
                  onKeyDown={(
                    e
                  ) => {
                    if (
                      e.key ===
                        "Enter" &&
                      newCategory.trim()
                    ) {
                      e.preventDefault();

                      updateField(
                        "categories",
                        [
                          ...(form.categories ||
                            []),
                          newCategory.trim(),
                        ]
                      );

                      setNewCategory(
                        ""
                      );
                    }
                  }}
                />

              </div>
            </div>

          </div>

          <div
            style={{
              borderTop:
                "1px solid #e5e7eb",
              padding:
                "20px 24px",
              display:
                "flex",
              justifyContent:
                "flex-end",
              gap: "12px",
            }}
          >
            <button
              type="button"
              className="secondary-button"
              onClick={
                handleCancel
              }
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
                : "Create Countdown"}
            </button>
          </div>

        </div>
      )}
    </div>
  );
}