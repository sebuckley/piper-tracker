import React from "react";

// ============================================================
// HELPERS
// ============================================================

const formatPrice = (value) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(Number(value) || 0);

const getCategoryIcon = (category) => {
  switch (category) {
    case "Clothing":
      return "👕";

    case "Footwear":
      return "👟";

    case "Equipment":
      return "🏅";

    case "Accessories":
      return "🎒";

    default:
      return "🏅";
  }
};

// ============================================================
// STYLES
// ============================================================

const css = `
  .marketplace-card {
    background: white;
    border: 1px solid #e5e3ef;
    border-radius: 18px;
    overflow: hidden;
    box-shadow: 0 4px 16px #2020500b;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .marketplace-card * {
    box-sizing: border-box;
  }

  .marketplace-card .mc-thumb {
    height: 165px;
    background: #f0eafb;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 64px;
    overflow: hidden;
  }

  .marketplace-card .mc-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .marketplace-card .mc-body {
    padding: 16px;
    display: flex;
    flex-direction: column;
    flex: 1;
  }

  .marketplace-card .mc-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 9px;
  }

  .marketplace-card .mc-badge {
    display: inline-flex;
    align-items: center;
    background: #eee9fa;
    color: #58389d;
    border-radius: 99px;
    padding: 4px 9px;
    font-size: 0.76rem;
    font-weight: 750;
  }

  .marketplace-card .mc-badge.green {
    background: #e3f5eb;
    color: #12623d;
  }

  .marketplace-card .mc-badge.amber {
    background: #fff1cf;
    color: #805b0c;
  }

  .marketplace-card .mc-title {
    margin: 4px 0 8px;
    font-size: 1.05rem;
    font-weight: 750;
    color: #182544;
    line-height: 1.4;
  }

  .marketplace-card .mc-price {
    font-size: 1.25rem;
    font-weight: 800;
    color: #182544;
    margin: 6px 0;
  }

  .marketplace-card .mc-muted {
    color: #66718a;
    font-size: 0.85rem;
    line-height: 1.5;
    margin: 5px 0;
  }

  .marketplace-card .mc-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: auto;
    padding-top: 14px;
  }

  .marketplace-card .mc-button {
    flex: 1;
    min-width: 100px;
    border: 0;
    border-radius: 11px;
    padding: 11px 13px;
    font: inherit;
    font-size: 0.88rem;
    font-weight: 700;
    cursor: pointer;
  }

  .marketplace-card .mc-button.primary {
    background: #6742af;
    color: white;
  }

  .marketplace-card .mc-button.secondary {
    background: #eee9fa;
    color: #52319a;
  }

  .marketplace-card .mc-button.danger {
    background: #fff0f0;
    color: #a12626;
  }

  .marketplace-card .mc-button:focus-visible {
    outline: 3px solid #aa90eb;
    outline-offset: 2px;
  }

  @media (max-width: 640px) {
    .marketplace-card .mc-thumb {
      height: 125px;
    }

    .marketplace-card .mc-body {
      padding: 13px;
    }

    .marketplace-card .mc-actions {
      flex-direction: column;
    }

    .marketplace-card .mc-button {
      width: 100%;
    }
  }
`;

// ============================================================
// MARKETPLACE CARD
// ============================================================

export function MarketplaceCard({
  listing,

  variant = "listing",

  onView = null,
  onEdit = null,
  onDelete = null,

  showStatus = true,
}) {
  if (!listing) {
    return null;
  }

  const isDraft =
    variant === "draft" ||
    listing.status === "draft";

  const isDonation =
    listing.listingType === "donation";

  const title =
    String(listing.title || "").trim() ||
    "Untitled listing";

  const updatedAt =
    listing.updatedAt ||
    listing.createdAt;

  const formattedDate =
    updatedAt &&
    !Number.isNaN(
      new Date(updatedAt).getTime()
    )
      ? new Date(updatedAt).toLocaleDateString(
          "en-GB",
          {
            day: "numeric",
            month: "short",
            year: "numeric",
          }
        )
      : "";

  return (
    <article className="marketplace-card">

      <style>{css}</style>

      {/* ================================================
          IMAGE
      ================================================ */}

      <div className="mc-thumb">

        {listing.image ? (
          <img
            src={listing.image}
            alt={title}
          />
        ) : (
          getCategoryIcon(listing.category)
        )}

      </div>

      {/* ================================================
          BODY
      ================================================ */}

      <div className="mc-body">

        {/* BADGES */}

        <div className="mc-badges">

          {isDraft ? (
            <span className="mc-badge amber">
              📝 Draft
            </span>
          ) : (
            <span className="mc-badge">
              {isDonation
                ? "🎁 Free"
                : "♻️ Second-hand"}
            </span>
          )}

          {listing.visibility === "club" && (
            <span className="mc-badge green">
              Club only
            </span>
          )}

          {showStatus && !isDraft && (
            <span className="mc-badge">
              {listing.status || "active"}
            </span>
          )}

        </div>

        {/* TITLE */}

        <h3 className="mc-title">
          {title}
        </h3>

        {/* PRICE */}

        <div className="mc-price">
          {isDonation
            ? "Free"
            : listing.price !== "" &&
                listing.price != null
              ? formatPrice(listing.price)
              : isDraft
                ? "Price not set"
                : formatPrice(0)}
        </div>

        {/* SPORT / CLUB */}

        <p className="mc-muted">
          {listing.sportName ||
            "Sport not selected"}

          {listing.clubName
            ? ` · ${listing.clubName}`
            : ""}
        </p>

        {/* CONDITION / STATUS */}

        <p className="mc-muted">
          {listing.condition || "Good"}

          {!isDraft && listing.status
            ? ` · ${listing.status}`
            : ""}
        </p>

        {/* LAST UPDATED */}

        {isDraft && formattedDate && (
          <p className="mc-muted">
            Last updated: {formattedDate}
          </p>
        )}

        {/* ================================================
            ACTIONS
        ================================================ */}

        <div className="mc-actions">

          {onView && !isDraft && (
            <button
              type="button"
              className="mc-button primary"
              onClick={() => onView(listing)}
            >
              View details
            </button>
          )}

          {onEdit && (
            <button
              type="button"
              className="mc-button secondary"
              onClick={() => onEdit(listing)}
            >
              {isDraft
                ? "Continue editing"
                : "Edit listing"}
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              className="mc-button danger"
              onClick={() => onDelete(listing)}
            >
              Delete
            </button>
          )}

        </div>

      </div>

    </article>
  );
}

export default MarketplaceCard;