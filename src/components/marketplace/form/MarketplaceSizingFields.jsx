import React, { useMemo, useState } from "react";

import { useAppStore } from "../../../store/useAppStore";

import {
  getMarketplaceSizeSystems,
  formatMarketplaceSize,
} from "../../../data/marketplace/clothingSizes";

import {
  getItemSizeSystems,
} from "./MarketplaceSizingConfig";

// ============================================================
// AUDIENCE OPTIONS
// ============================================================

const AUDIENCES = [
  {
    id: "boys",
    label: "Boys",
    icon: "👦",
  },
  {
    id: "girls",
    label: "Girls",
    icon: "👧",
  },
  {
    id: "unisex",
    label: "Unisex",
    icon: "🧒",
  },
  {
    id: "unspecified",
    label: "Not specified",
    icon: "🏷️",
  },
];

// ============================================================
// COUNTRY SIZE PREFERENCES
// ============================================================

const COUNTRY_SIZE_PREFERENCES = {
  GB: {
    clothing: "uk-clothing",
    footwear: ["uk-child", "uk-adult"],
  },

  IE: {
    clothing: "uk-clothing",
    footwear: ["uk-child", "uk-adult"],
  },

  US: {
    clothing: "us-clothing",
    footwear: ["us-child", "us-adult"],
  },

  CA: {
    clothing: "us-clothing",
    footwear: ["us-child", "us-adult"],
  },

  AU: {
    clothing: "au-clothing",
    footwear: ["au-footwear"],
  },

  NZ: {
    clothing: "au-clothing",
    footwear: ["au-footwear"],
  },

  JP: {
    clothing: "jp-clothing",
    footwear: ["jp-footwear"],
  },

  IT: {
    clothing: "it-clothing",
    footwear: ["eu"],
  },

  DE: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },

  FR: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },

  ES: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },

  NL: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },

  BE: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },

  PT: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },

  PL: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },

  SE: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },

  NO: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },

  DK: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },

  FI: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },

  AT: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },

  CH: {
    clothing: "eu-clothing",
    footwear: ["eu"],
  },
};

// ============================================================
// STYLES
// ============================================================

const css = `
  .marketplace-sizing {
    width: 100%;
    display: grid;
    gap: 20px;
  }

  .marketplace-sizing * {
    box-sizing: border-box;
  }

  .marketplace-sizing .ms-field {
    min-width: 0;
  }

  .marketplace-sizing .ms-label {
    display: block;
    font-size: 0.91rem;
    font-weight: 650;
    color: #27365a;
    margin-bottom: 9px;
  }

  /* AUDIENCE */

  .marketplace-sizing .ms-audience {
    display: grid;
    grid-template-columns: repeat(
      4,
      minmax(0, 1fr)
    );
    gap: 10px;
  }

  .marketplace-sizing .ms-audience-button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 13px 8px;
    min-height: 85px;
    border: 1px solid #e4ddf2;
    border-radius: 13px;
    background: #faf8ff;
    color: #543b86;
    cursor: pointer;
    font: inherit;
    font-weight: 650;
    font-size: 0.84rem;
    text-align: center;
  }

  .marketplace-sizing .ms-audience-button[aria-pressed="true"] {
    background: #eee7fc;
    border: 2px solid #6742af;
    color: #44277e;
  }

  .marketplace-sizing .ms-icon {
    font-size: 1.5rem;
  }

  /* SIZE SYSTEM BUTTONS */

  .marketplace-sizing .ms-system-options {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .marketplace-sizing .ms-system-button {
    padding: 10px 14px;
    border: 1px solid #e4ddf2;
    border-radius: 11px;
    background: #faf8ff;
    color: #543b86;
    font: inherit;
    font-size: 0.88rem;
    font-weight: 650;
    cursor: pointer;
  }

  .marketplace-sizing .ms-system-button[aria-pressed="true"] {
    background: #6742af;
    color: white;
    border-color: #6742af;
  }

  /* OTHER SIZING PANEL */

  .marketplace-sizing .ms-other-panel {
    margin-top: 14px;
    padding: 16px;
    border: 1px solid #e4ddf2;
    border-radius: 14px;
    background: #faf8ff;
  }

  .marketplace-sizing .ms-other-title {
    margin: 0 0 12px;
    font-size: 0.9rem;
    font-weight: 750;
    color: #27365a;
  }

  .marketplace-sizing .ms-other-panel .ms-system-button {
    background: white;
  }

  .marketplace-sizing .ms-other-panel
  .ms-system-button[aria-pressed="true"] {
    background: #6742af;
    color: white;
  }

  /* INPUTS */

  .marketplace-sizing .ms-select,
  .marketplace-sizing .ms-input {
    width: 100%;
    min-width: 0;
    padding: 13px;
    border: 1px solid #d5d8e5;
    border-radius: 11px;
    background: white;
    color: #1c2947;
    font: inherit;
  }

  /* HELP TEXT */

  .marketplace-sizing .ms-hint {
    margin: 7px 0 0;
    color: #68758b;
    font-size: 0.84rem;
    line-height: 1.5;
  }

  /* SUMMARY */

  .marketplace-sizing .ms-summary {
    padding: 12px 15px;
    border-radius: 12px;
    background: #f4effc;
    color: #543b86;
    font-size: 0.9rem;
  }

  /* FOCUS */

  .marketplace-sizing button:focus-visible,
  .marketplace-sizing select:focus-visible,
  .marketplace-sizing input:focus-visible {
    outline: 3px solid #aa90eb;
    outline-offset: 2px;
  }

  /* MOBILE */

  @media (max-width: 640px) {
    .marketplace-sizing .ms-audience {
      grid-template-columns: repeat(
        2,
        minmax(0, 1fr)
      );
    }

    .marketplace-sizing .ms-other-panel {
      padding: 12px;
    }
  }
`;

// ============================================================
// COMPONENT
// ============================================================

export function MarketplaceSizingFields({
  category,
  form,
}) {
  // ==========================================================
  // STORE
  // ==========================================================

  const updateFields = useAppStore(
    (state) => state.updateMarketplaceDraftFields
  );

  const country = useAppStore(
    (state) =>
      state.userProfile?.country || "GB"
  );

  // ==========================================================
  // CATEGORY
  // ==========================================================

  const isClothing = category === "Clothing";
  const isFootwear = category === "Footwear";

  // ==========================================================
  // ALL AVAILABLE SYSTEMS
  // ==========================================================

  const availableSystems = useMemo(
    () => getMarketplaceSizeSystems(category),
    [category]
  );

  const itemSizeTypes = useMemo(
    () =>
      getItemSizeSystems(
        category,
        form.itemType
      ),
    [category, form.itemType]
  );

  // ==========================================================
  // COUNTRY PREFERENCES
  // ==========================================================

  const countryPreferences =
    COUNTRY_SIZE_PREFERENCES[country] ||
    COUNTRY_SIZE_PREFERENCES.GB;

  const localSizeIds = useMemo(() => {
    if (isClothing) {
      return [
        "age",
        countryPreferences.clothing,
        "letter",
      ];
    }

    if (isFootwear) {
      return countryPreferences.footwear;
    }

    return [];
  }, [
    isClothing,
    isFootwear,
    country,
  ]);

  // ==========================================================
  // PRIMARY SYSTEMS
  // ==========================================================

  const primarySystems = useMemo(() => {
    return localSizeIds
      .map((id) =>
        availableSystems.find(
          (system) => system.id === id
        )
      )
      .filter(Boolean);
  }, [
    localSizeIds,
    availableSystems,
  ]);

  // ==========================================================
  // OTHER SYSTEMS
  // ==========================================================

  const otherSystems = useMemo(() => {
    const primaryIds = new Set(
      primarySystems.map(
        (system) => system.id
      )
    );

    const preferredOrder = [
      ...itemSizeTypes,
      ...availableSystems.map(
        (system) => system.id
      ),
    ];

    const seen = new Set();

    return preferredOrder
      .filter((id) => {
        if (
          primaryIds.has(id) ||
          seen.has(id)
        ) {
          return false;
        }

        const exists = availableSystems.some(
          (system) => system.id === id
        );

        if (!exists) {
          return false;
        }

        seen.add(id);

        return true;
      })
      .map((id) =>
        availableSystems.find(
          (system) => system.id === id
        )
      )
      .filter(Boolean);
  }, [
    primarySystems,
    availableSystems,
    itemSizeTypes,
  ]);

  // ==========================================================
  // SELECTED SIZE TYPE
  // ==========================================================

  const storedSizeType =
    form.sizeType ||
    (form.size ? "custom" : "");

  const allSystems = [
    ...primarySystems,
    ...otherSystems,
  ];

  const validStoredType = allSystems.some(
    (system) => system.id === storedSizeType
  );

  const sizeType = validStoredType
    ? storedSizeType
    : primarySystems[0]?.id ||
      otherSystems[0]?.id ||
      "";

  // ==========================================================
  // OTHER PANEL STATE
  // ==========================================================

  const selectedIsOther = otherSystems.some(
    (system) => system.id === sizeType
  );

  const [showOther, setShowOther] = useState(false);

  const otherExpanded =
    showOther || selectedIsOther;

  // ==========================================================
  // SELECTED SYSTEM
  // ==========================================================

  const selectedSystem = allSystems.find(
    (system) => system.id === sizeType
  );

  const sizeOptions = selectedSystem?.options || [];

  // ==========================================================
  // UPDATE AUDIENCE
  // ==========================================================

  const chooseAudience = (audience) => {
    updateFields({
      audience,
    });
  };

  // ==========================================================
  // CHANGE SIZE SYSTEM
  // ==========================================================

  const chooseSizeType = (nextType) => {
    if (nextType === sizeType) {
      return;
    }

    updateFields({
      sizeType: nextType,
      size: "",
      sizeLabel: "",
    });
  };

  // ==========================================================
  // CHANGE SIZE
  // ==========================================================

  const chooseSize = (value) => {
    updateFields({
      sizeType,
      size: value,
      sizeLabel: formatMarketplaceSize(
        sizeType,
        value
      ),
    });
  };

  // ==========================================================
  // TOGGLE OTHER
  // ==========================================================

  const toggleOther = () => {
    setShowOther((current) => !current);
  };

  // ==========================================================
  // RENDER
  // ==========================================================

  if (!isClothing && !isFootwear) {
    return null;
  }

  return (
    <div className="marketplace-sizing">

      <style>{css}</style>

      {/* ================================================
          AUDIENCE
      ================================================ */}

      <div className="ms-field">

        <span className="ms-label">
          Who is this item designed for?
        </span>

        <div
          className="ms-audience"
          role="group"
          aria-label="Item audience"
        >
          {AUDIENCES.map((audience) => (
            <button
              key={audience.id}
              type="button"
              className="ms-audience-button"
              aria-pressed={
                form.audience === audience.id
              }
              onClick={() =>
                chooseAudience(audience.id)
              }
            >
              <span className="ms-icon">
                {audience.icon}
              </span>

              <span>
                {audience.label}
              </span>
            </button>
          ))}
        </div>

        <p className="ms-hint">
          Choose the category shown on the
          manufacturer's label. This does not
          describe the previous owner.
        </p>

      </div>

      {/* ================================================
          SIZE SYSTEM
      ================================================ */}

      <div className="ms-field">

        <span className="ms-label">
          {isFootwear
            ? "How is the footwear sized?"
            : "How is the clothing sized?"}
        </span>

        {/* PRIMARY SYSTEMS */}

        <div
          className="ms-system-options"
          role="group"
          aria-label="Primary sizing systems"
        >
          {primarySystems.map((system) => (
            <button
              key={system.id}
              type="button"
              className="ms-system-button"
              aria-pressed={
                sizeType === system.id
              }
              onClick={() =>
                chooseSizeType(system.id)
              }
            >
              {system.label}
            </button>
          ))}

          {/* OTHER BUTTON */}

          {otherSystems.length > 0 && (
            <button
              type="button"
              className="ms-system-button"
              aria-expanded={otherExpanded}
              aria-controls="marketplace-other-sizes"
              onClick={toggleOther}
            >
              {otherExpanded
                ? "Other sizes ▲"
                : "Other sizes ▼"}
            </button>
          )}
        </div>

        {/* OTHER PANEL */}

        {otherExpanded && (
          <div
            id="marketplace-other-sizes"
            className="ms-other-panel"
          >
            <p className="ms-other-title">
              Other sizing systems
            </p>

            <div
              className="ms-system-options"
              role="group"
              aria-label="Other sizing systems"
            >
              {otherSystems.map((system) => (
                <button
                  key={system.id}
                  type="button"
                  className="ms-system-button"
                  aria-pressed={
                    sizeType === system.id
                  }
                  onClick={() =>
                    chooseSizeType(system.id)
                  }
                >
                  {system.id === "custom"
                    ? "Custom / Manufacturer Size"
                    : system.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="ms-hint">
          Your country determines the main sizing
          options. Use Other sizes if the item
          has a different sizing label.
        </p>

      </div>

      {/* ================================================
          SIZE SELECTION
      ================================================ */}

      {sizeType && (
        <div className="ms-field">

          <label
            className="ms-label"
            htmlFor="marketplace-size"
          >
            {isFootwear
              ? "Footwear size"
              : "Clothing size"}
          </label>

          {sizeType === "custom" ? (

            <input
              id="marketplace-size"
              className="ms-input"
              value={form.size || ""}
              maxLength={50}
              onChange={(event) =>
                chooseSize(event.target.value)
              }
              placeholder={
                isFootwear
                  ? "e.g. Manufacturer size 2"
                  : "e.g. Size 28 / 116 cm"
              }
            />

          ) : (

            <select
              id="marketplace-size"
              className="ms-select"
              value={
                sizeOptions.includes(
                  String(form.size || "")
                )
                  ? String(form.size)
                  : ""
              }
              onChange={(event) =>
                chooseSize(event.target.value)
              }
            >
              <option value="">
                Choose size
              </option>

              {sizeOptions.map((size) => (
                <option
                  key={size}
                  value={size}
                >
                  {formatMarketplaceSize(
                    sizeType,
                    size
                  )}
                </option>
              ))}
            </select>

          )}

          <p className="ms-hint">
            Use the size shown on the item's label.
            Sizes can vary between manufacturers.
          </p>

        </div>
      )}

      {/* ================================================
          SUMMARY
      ================================================ */}

      {(form.audience || form.size) && (
        <div
          className="ms-summary"
          aria-live="polite"
        >
          <strong>Selected:</strong>{" "}

          {AUDIENCES.find(
            (item) =>
              item.id === form.audience
          )?.label || "Audience not specified"}

          {form.size
            ? ` · ${
                form.sizeLabel ||
                formatMarketplaceSize(
                  storedSizeType || sizeType,
                  form.size
                )
              }`
            : ""}
        </div>
      )}

    </div>
  );
}

export default MarketplaceSizingFields;