import { useId, useState, useEffect, useRef } from "react";

const COLORS = {
  navy: "#1f2a44",
  purple: "#b300ff",
  softPurple: "#f8edff",
  border: "#e5e7eb",
};

const buttonStyle = {
  width: 38,
  height: 44,
  borderRadius: 10,
  border: `1px solid ${COLORS.border}`,
  backgroundColor: COLORS.softPurple,
  color: COLORS.purple,
  fontSize: 22,
  fontWeight: 700,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  flexShrink: 0,
};

const inputStyle = {
  width: 52,
  height: 44,
  borderRadius: 10,
  border: `1px solid ${COLORS.border}`,
  backgroundColor: "#fff",
  textAlign: "center",
  fontSize: 17,
  fontWeight: 700,
  color: COLORS.navy,
  outlineColor: COLORS.purple,
  padding: "4px",
};

const toPence = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    return 0;
  }

  return Math.min(
    Number.MAX_SAFE_INTEGER,
    Math.round(number * 100)
  );
};

const splitAmount = (value) => {
  const total = toPence(value);

  return {
    pounds: Math.floor(total / 100),
    pence: total % 100,
  };
};

export default function CurrencyInput({
  value = 0,
  onChange,
  disabled = false,
  min = 0,
  max,
  id,
  className = "",
  style = {},
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  const [poundsText, setPoundsText] = useState(
    String(splitAmount(value).pounds)
  );

  const [penceText, setPenceText] = useState(
    String(splitAmount(value).pence).padStart(2, "0")
  );

  const [editingField, setEditingField] = useState(null);

  // Keep the latest amount available to event handlers.
  const latestValue = useRef(value);

  useEffect(() => {
    latestValue.current = value;

    const amount = splitAmount(value);

    if (editingField !== "pounds") {
      setPoundsText(String(amount.pounds));
    }

    if (editingField !== "pence") {
      setPenceText(String(amount.pence).padStart(2, "0"));
    }
  }, [value, editingField]);

  const updateAmount = (totalPence) => {
    if (disabled) return;

    const minPence = toPence(min);

    const maxPence =
      max === undefined || max === null
        ? Number.MAX_SAFE_INTEGER
        : toPence(max);

    const nextPence = Math.max(
      minPence,
      Math.min(maxPence, Math.round(totalPence))
    );

    const nextValue = (nextPence / 100).toFixed(2);

    latestValue.current = nextValue;
    onChange?.(nextValue);

    return nextPence;
  };

  const handlePoundsChange = (event) => {
    const text = event.target.value.replace(/\D/g, "");

    setPoundsText(text);

    const pounds = Number(text || 0);
    const pence = splitAmount(latestValue.current).pence;

    updateAmount(pounds * 100 + pence);
  };

  const handlePenceChange = (event) => {
    const text = event.target.value
      .replace(/\D/g, "")
      .slice(0, 2);

    // Preserve exactly what the user is typing.
    setPenceText(text);

    const pounds = splitAmount(latestValue.current).pounds;
    const pence = Number(text || 0);

    updateAmount(pounds * 100 + pence);
  };

  const handlePoundsFocus = (event) => {
    setEditingField("pounds");
    event.target.select();
  };

  const handlePenceFocus = (event) => {
    setEditingField("pence");
    event.target.select();
  };

  const handlePoundsBlur = () => {
    setEditingField(null);

    const amount = splitAmount(latestValue.current);
    setPoundsText(String(amount.pounds));
  };

  const handlePenceBlur = () => {
    setEditingField(null);

    const amount = splitAmount(latestValue.current);
    setPenceText(String(amount.pence).padStart(2, "0"));
  };

  const adjustPounds = (direction) => {
    const amount = splitAmount(latestValue.current);

    const nextPounds = Math.max(
      0,
      amount.pounds + direction
    );

    const nextTotal = updateAmount(
      nextPounds * 100 + amount.pence
    );

    if (nextTotal !== undefined) {
      const next = splitAmount(nextTotal / 100);
      setPoundsText(String(next.pounds));
      setPenceText(String(next.pence).padStart(2, "0"));
    }
  };

  const adjustPence = (direction) => {
    const current = toPence(latestValue.current);
    const nextTotal = updateAmount(current + direction);

    if (nextTotal !== undefined) {
      const next = splitAmount(nextTotal / 100);
      setPoundsText(String(next.pounds));
      setPenceText(String(next.pence).padStart(2, "0"));
    }
  };

  return (
    <div
      className={`d-flex align-items-center flex-wrap gap-2 ${className}`}
      style={style}
    >
      {/* CURRENCY SYMBOL */}
      <span
        aria-hidden="true"
        style={{
          fontSize: 24,
          fontWeight: 700,
          color: COLORS.navy,
        }}
      >
        £
      </span>

      {/* POUNDS */}
      <div className="d-flex align-items-center gap-1">
        <button
          type="button"
          aria-label="Decrease pounds"
          disabled={disabled}
          onClick={() => adjustPounds(-1)}
          style={{
            ...buttonStyle,
            opacity: disabled ? 0.5 : 1,
          }}
        >
          −
        </button>

        <input
          id={`${inputId}-pounds`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label="Pounds"
          disabled={disabled}
          value={poundsText}
          onFocus={handlePoundsFocus}
          onChange={handlePoundsChange}
          onBlur={handlePoundsBlur}
          style={inputStyle}
        />

        <button
          type="button"
          aria-label="Increase pounds"
          disabled={disabled}
          onClick={() => adjustPounds(1)}
          style={{
            ...buttonStyle,
            opacity: disabled ? 0.5 : 1,
          }}
        >
          +
        </button>
      </div>

      {/* DECIMAL POINT */}
      <span
        aria-hidden="true"
        style={{
          fontSize: 24,
          fontWeight: 700,
          color: COLORS.navy,
        }}
      >
        .
      </span>

      {/* PENCE */}
      <div className="d-flex align-items-center gap-1">
        <button
          type="button"
          aria-label="Decrease pence"
          disabled={disabled}
          onClick={() => adjustPence(-1)}
          style={{
            ...buttonStyle,
            opacity: disabled ? 0.5 : 1,
          }}
        >
          −
        </button>

        <input
          id={`${inputId}-pence`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={2}
          aria-label="Pence"
          disabled={disabled}
          value={penceText}
          onFocus={handlePenceFocus}
          onChange={handlePenceChange}
          onBlur={handlePenceBlur}
          style={inputStyle}
        />

        <button
          type="button"
          aria-label="Increase pence"
          disabled={disabled}
          onClick={() => adjustPence(1)}
          style={{
            ...buttonStyle,
            opacity: disabled ? 0.5 : 1,
          }}
        >
          +
        </button>
      </div>
    </div>
  );
}