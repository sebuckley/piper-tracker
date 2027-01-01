import React, { useState, useEffect, useId } from "react";

/**
 * Reusable Star Rating Input
 *
 * Modes:
 * - "award": Only zero or positive stars
 * - "behaviour": Positive and negative stars
 *
 * Behaviour example:
 * -3 → -2 → -1 → 0 → +1 → +2 → +3
 *
 * Props:
 * value: Current signed star count
 * onChange: Callback returning updated count
 * label: Field label
 * type: "award" | "behaviour"
 * disabled: Disable editing
 * max: Optional maximum absolute star count
 * marginBottom: Bootstrap margin class
 * className: Additional CSS classes
 */

export default function StarRatingInput({
  value = 0,
  onChange,
  label = "Stars",
  type = "award",
  disabled = false,
  max = null,
  marginBottom = "mb-4",
  className = "",
}) {
  const inputId = useId();

  const isBehaviour = type === "behaviour";

  const normalise = (input) => {
    const parsed = Number(input);

    if (!Number.isFinite(parsed)) return 0;

    const integer = Math.trunc(parsed);

    const limit =
      max == null
        ? Number.MAX_SAFE_INTEGER
        : Math.max(0, Math.trunc(Number(max) || 0));

    return Math.min(
      limit,
      Math.max(isBehaviour ? -limit : 0, integer)
    );
  };

  const stars = normalise(value);

  const [inputValue, setInputValue] = useState(String(stars));

  useEffect(() => {
    setInputValue(String(stars));
  }, [stars]);

  const updateStars = (nextValue) => {
    const next = normalise(nextValue);

    setInputValue(String(next));
    onChange?.(next);
  };

  const handleInputChange = (event) => {
    const raw = event.target.value;

    // Allow clearing the field temporarily
    if (raw === "") {
      setInputValue("");
      return;
    }

    // Allow typing a minus sign in Behaviour mode
    if (isBehaviour && raw === "-") {
      setInputValue("-");
      return;
    }

    // Validate whole numbers
    const valid = isBehaviour
      ? /^-?\d+$/.test(raw)
      : /^\d+$/.test(raw);

    if (!valid) return;

    setInputValue(raw);
    onChange?.(normalise(raw));
  };

  const handleBlur = () => {
    updateStars(inputValue);
  };

  const limit =
    max == null
      ? Number.MAX_SAFE_INTEGER
      : Math.max(0, Math.trunc(Number(max) || 0));

  const canDecrease = isBehaviour
    ? stars > -limit
    : stars > 0;

  const canIncrease = stars < limit;

  const starCount = Math.abs(stars);

  return (
    <div
      className={[
        "star-rating-input",
        marginBottom,
        className,
      ].filter(Boolean).join(" ")}
    >
      {/* LABEL */}
      {label && (
        <label
          htmlFor={inputId}
          className="form-label fw-bold d-block mb-2"
          style={{ color: "#1f2a44" }}
        >
          {label}
        </label>
      )}

      {/* STAR DISPLAY */}
      <div
        className="mb-3"
        role="status"
        aria-label={
          stars < 0
            ? `${starCount} stars deducted`
            : `${starCount} stars awarded`
        }
        style={{
          minHeight: "32px",
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "4px",
        }}
      >
        {stars === 0 ? (
          <span
            style={{
              color: "#999",
              fontSize: "14px",
            }}
          >
            No stars
          </span>
        ) : (
          <>
            {stars < 0 && (
              <span
                style={{
                  color: "#dc3545",
                  fontSize: "22px",
                  fontWeight: 700,
                  marginRight: "4px",
                }}
              >
                −
              </span>
            )}

            <span
              aria-hidden="true"
              style={{
                color: stars < 0 ? "#dc3545" : "#f5b800",
                fontSize: "26px",
                letterSpacing: "2px",
              }}
            >
              {"⭐".repeat(Math.min(starCount, 5))}
            </span>

            {starCount > 5 && (
              <span
                style={{
                  fontSize: "15px",
                  fontWeight: 600,
                  color: stars < 0 ? "#dc3545" : "#172554",
                  marginLeft: "6px",
                }}
              >
                × {starCount}
              </span>
            )}
          </>
        )}
      </div>

      {/* NUMBER CONTROLS */}
      <div
        className="d-flex align-items-center gap-2"
        style={{ maxWidth: "240px" }}
      >
        {/* DECREASE */}
        <button
          type="button"
          className="btn app-btn-secondary"
          aria-label="Decrease stars by one"
          disabled={disabled || !canDecrease}
          onClick={() => updateStars(stars - 1)}
          style={{
            width: "42px",
            height: "42px",
            flexShrink: 0,
            borderRadius: "10px",
            fontSize: "20px",
          }}
        >
          −
        </button>

        {/* EDITABLE INPUT */}
        <input
          id={inputId}
          type="text"
          inputMode={isBehaviour ? "text" : "numeric"}
          pattern={isBehaviour ? "-?[0-9]*" : "[0-9]*"}
          className="form-control text-center fw-bold"
          value={inputValue}
          disabled={disabled}
          onChange={handleInputChange}
          onBlur={handleBlur}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
          }}
          style={{
            width: "90px",
            height: "42px",
            borderRadius: "10px",
            fontSize: "18px",
            color: stars < 0 ? "#dc3545" : "#1f2a44",
          }}
        />

        {/* INCREASE */}
        <button
          type="button"
          className="btn app-btn-secondary"
          aria-label="Increase stars by one"
          disabled={disabled || !canIncrease}
          onClick={() => updateStars(stars + 1)}
          style={{
            width: "42px",
            height: "42px",
            flexShrink: 0,
            borderRadius: "10px",
            fontSize: "20px",
          }}
        >
          +
        </button>
      </div>
    </div>
  );
}