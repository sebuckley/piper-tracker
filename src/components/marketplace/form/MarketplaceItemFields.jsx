import React from "react";

import MarketplaceSizingFields from "./MarketplaceSizingFields";

// ============================================================
// MARKETPLACE ITEM FIELDS
// ============================================================

export function MarketplaceItemFields({
  category,
  form,
  update,
}) {
  if (!category) {
    return null;
  }

  return (
    <>

      {/* ================================================
          CLOTHING
      ================================================ */}

      {category === "Clothing" && (
        <div className="field wide">

          <MarketplaceSizingFields
            category={category}
            form={form}
          />

        </div>
      )}

      {/* ================================================
          FOOTWEAR
      ================================================ */}

      {category === "Footwear" && (
        <div className="field wide">

          <MarketplaceSizingFields
            category={category}
            form={form}
          />

        </div>
      )}

      {/* ================================================
          EQUIPMENT
      ================================================ */}

      {category === "Equipment" && (
        <>

          <div className="field">

            <label htmlFor="mf-brand">
              Brand (optional)
            </label>

            <input
              id="mf-brand"
              value={form.brand || ""}
              maxLength={80}
              onChange={(event) =>
                update(
                  "brand",
                  event.target.value
                )
              }
              placeholder="e.g. Adidas"
            />

          </div>

          <div className="field">

            <label htmlFor="mf-model">
              Model (optional)
            </label>

            <input
              id="mf-model"
              value={form.model || ""}
              maxLength={80}
              onChange={(event) =>
                update(
                  "model",
                  event.target.value
                )
              }
              placeholder="e.g. Training Series"
            />

          </div>

        </>
      )}

      {/* ================================================
          ACCESSORIES
      ================================================ */}

      {category === "Accessories" && (
        <>

          <div className="field">

            <label htmlFor="mf-brand">
              Brand (optional)
            </label>

            <input
              id="mf-brand"
              value={form.brand || ""}
              maxLength={80}
              onChange={(event) =>
                update(
                  "brand",
                  event.target.value
                )
              }
              placeholder="e.g. Nike"
            />

          </div>

          <div className="field">

            <label htmlFor="mf-size">
              Size or dimensions (optional)
            </label>

            <input
              id="mf-size"
              value={form.size || ""}
              maxLength={50}
              onChange={(event) =>
                update(
                  "size",
                  event.target.value
                )
              }
              placeholder="e.g. Small / 30 cm"
            />

          </div>

        </>
      )}

      {/* ================================================
          OTHER
      ================================================ */}

      {category === "Other" && (
        <div className="field wide">

          <p className="hint">
            Describe your item below so other families
            know exactly what you're offering.
          </p>

        </div>
      )}

    </>
  );
}

export default MarketplaceItemFields;