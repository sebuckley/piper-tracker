import React, { useMemo, useState } from "react";

import { useAppStore } from "../../store/useAppStore";

import MarketplaceCard from "./MarketplaceCard";

// ============================================================
// STYLES
// ============================================================

const css = `
  .marketplace-drafts {
    width: 100%;
    color: #182544;
  }

  .marketplace-drafts * {
    box-sizing: border-box;
  }

  .marketplace-drafts .md-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 18px;
  }

  .marketplace-drafts .md-header h2 {
    margin: 0;
    font-size: 1.35rem;
  }

  .marketplace-drafts .md-count {
    background: #eee9fa;
    color: #58389d;
    padding: 6px 11px;
    border-radius: 99px;
    font-size: 0.85rem;
    font-weight: 750;
  }

  .marketplace-drafts .md-grid {
    display: grid;
    grid-template-columns: repeat(
      auto-fill,
      minmax(240px, 1fr)
    );
    gap: 16px;
  }

  .marketplace-drafts .md-empty {
    padding: 32px 20px;
    text-align: center;
    border: 1px dashed #d5cbe9;
    border-radius: 16px;
    background: #faf8ff;
  }

  .marketplace-drafts .md-empty h3 {
    margin: 0 0 8px;
  }

  .marketplace-drafts .md-empty p {
    margin: 0;
    color: #66718a;
    line-height: 1.6;
  }

  .marketplace-drafts .md-error {
    background: #fff0f0;
    color: #9d2525;
    padding: 12px 14px;
    border-radius: 10px;
    margin-bottom: 16px;
  }

  .marketplace-drafts .md-success {
    background: #e3f5eb;
    color: #12623d;
    padding: 12px 14px;
    border-radius: 10px;
    margin-bottom: 16px;
  }

  @media (max-width: 640px) {
    .marketplace-drafts .md-grid {
      grid-template-columns: repeat(
        auto-fill,
        minmax(155px, 1fr)
      );
    }

    .marketplace-drafts .md-empty {
      padding: 24px 16px;
    }
  }
`;

// ============================================================
// MARKETPLACE DRAFTS
// ============================================================

export function MarketplaceDrafts({
  currentUserId = "local-parent",

  onEdit = () => {},
}) {
  // ==========================================================
  // STORE
  // ==========================================================

  const listings = useAppStore(
    (state) => state.marketplaceListings
  ) ?? [];

  const deleteMarketplaceListing = useAppStore(
    (state) => state.deleteMarketplaceListing
  );

  // ==========================================================
  // LOCAL STATE
  // ==========================================================

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");

  // ==========================================================
  // FILTER DRAFTS
  // ==========================================================

  const drafts = useMemo(() => {
    return listings
      .filter(
        (listing) =>
          listing.status === "draft" &&
          listing.sellerId === currentUserId
      )
      .sort((a, b) =>
        String(b.updatedAt || "").localeCompare(
          String(a.updatedAt || "")
        )
      );
  }, [listings, currentUserId]);

  // ==========================================================
  // DELETE DRAFT
  // ==========================================================

  const handleDelete = (draft) => {
    setMessage("");
    setError("");

    if (
      !draft ||
      draft.status !== "draft"
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${draft.title || "Untitled listing"}"? This cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    const deleted = deleteMarketplaceListing(
      draft.id,
      currentUserId
    );

    if (!deleted) {
      setError(
        "Could not delete the draft. Please try again."
      );

      return;
    }

    setMessage(
      "Draft deleted successfully."
    );
  };

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section className="marketplace-drafts">

      <style>{css}</style>

      {/* HEADER */}

      <div className="md-header">

        <h2>Saved drafts</h2>

        <span className="md-count">
          {drafts.length}{" "}
          draft{drafts.length === 1 ? "" : "s"}
        </span>

      </div>

      {/* FEEDBACK */}

      {error && (
        <div
          className="md-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {message && (
        <div
          className="md-success"
          role="status"
        >
          {message}
        </div>
      )}

      {/* EMPTY STATE */}

      {drafts.length === 0 ? (
        <div className="md-empty">

          <h3>No saved drafts</h3>

          <p>
            Listings you save as drafts will appear here.
            You can return to finish them whenever you're ready.
          </p>

        </div>
      ) : (

        <div className="md-grid">

          {drafts.map((draft) => (
            <MarketplaceCard
              key={draft.id}
              listing={draft}
              variant="draft"
              onEdit={onEdit}
              onDelete={handleDelete}
            />
          ))}

        </div>

      )}

    </section>
  );
}

export default MarketplaceDrafts;