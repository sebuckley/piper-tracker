import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { MarketplaceForm } from "./MarketplaceForm";
import MarketplaceCard from "./MarketplaceCard";
import MarketplaceDrafts  from "./MarketplaceDrafts";

import { useAppStore } from "../../store/useAppStore";

// ============================================================
// HELPERS
// ============================================================

export const formatPrice = (value) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(Number(value) || 0);

// ============================================================
// STYLES
// ============================================================

const styles = `
  .pm {
    color: #182544;
    font-family: inherit;
    max-width: 1180px;
    margin: auto;
    padding: 20px 14px 60px;
  }

  .pm * {
    box-sizing: border-box;
  }

  .pm h1,
  .pm h2,
  .pm h3,
  .pm p {
    margin-top: 0;
  }

  .pm h1 {
    font-size: clamp(1.65rem, 4vw, 2.4rem);
    margin-bottom: 7px;
  }

  .pm .muted {
    color: #66718a;
  }

  /* HERO */

  .pm .hero {
    background: linear-gradient(115deg, #1d2b53, #6542aa);
    color: white;
    border-radius: 22px;
    padding: 26px;
    margin-bottom: 20px;
  }

  .pm .hero .muted {
    color: #e0d9f8;
  }

  /* BUTTONS */

  .pm button {
    border: 0;
    border-radius: 12px;
    padding: 11px 16px;
    cursor: pointer;
    font: inherit;
    font-weight: 650;
  }

  .pm button:focus-visible,
  .pm input:focus-visible,
  .pm select:focus-visible {
    outline: 3px solid #a78bfa;
    outline-offset: 2px;
  }

  .pm .primary {
    background: #6d42ba;
    color: white;
  }

  .pm .light {
    background: #eee9fa;
    color: #52319a;
  }

  .pm .outline {
    background: white;
    border: 1px solid #dcd6e9;
    color: #46336f;
  }

  .pm .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 9px;
    margin-top: 18px;
  }

  /* TABS */

  .pm .tabs {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 20px;
  }

  .pm .tabs button {
    background: #eee9fa;
    color: #52319a;
  }

  .pm .tabs button[aria-pressed="true"] {
    background: #6240ab;
    color: white;
  }

  /* FILTERS */

  .pm .filters {
    background: white;
    border: 1px solid #e5e3ef;
    border-radius: 18px;
    padding: 17px;
    margin-bottom: 18px;
  }

  .pm .filtergrid {
    display: grid;
    grid-template-columns: repeat(
      auto-fit,
      minmax(160px, 1fr)
    );
    gap: 12px;
  }

  .pm label {
    display: block;
    font-size: 0.88rem;
    font-weight: 650;
    margin-bottom: 6px;
  }

  .pm input,
  .pm select {
    width: 100%;
    border: 1px solid #d9dce8;
    border-radius: 10px;
    padding: 11px;
    background: white;
    color: #182544;
    font: inherit;
  }

  /* SECTION HEADINGS */

  .pm .sectionhead {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    align-items: center;
    margin: 24px 0 12px;
  }

  /* MARKETPLACE GRID */

  .pm .grid {
    display: grid;
    grid-template-columns: repeat(
      auto-fill,
      minmax(240px, 1fr)
    );
    gap: 16px;
  }

  /* EMPTY STATE */

  .pm .empty {
    padding: 32px;
    text-align: center;
    border: 1px dashed #d5cbe9;
    border-radius: 16px;
    background: #faf8ff;
  }

  /* LISTING DETAILS */

  .pm .detail {
    background: white;
    border: 1px solid #e5e3ef;
    border-radius: 18px;
    padding: 22px;
  }

  .pm .detailgrid {
    display: grid;
    grid-template-columns:
      minmax(0, 1fr)
      minmax(0, 1.3fr);
    gap: 22px;
  }

  .pm .detailphoto {
    width: 100%;
    max-height: 360px;
    object-fit: contain;
    background: #f4effc;
    border-radius: 15px;
  }

  .pm .thumb {
    height: 165px;
    background: #f0eafb;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 64px;
    border-radius: 15px;
  }

  .pm .badge {
    display: inline-block;
    background: #eee9fa;
    color: #58389d;
    border-radius: 99px;
    padding: 4px 9px;
    font-size: 0.76rem;
    font-weight: 750;
    margin: 0 5px 7px 0;
  }

  .pm .price {
    font-size: 1.25rem;
    font-weight: 800;
    margin: 8px 0;
  }

  /* NOTICES */

  .pm .notice {
    padding: 12px 15px;
    background: #fff7dc;
    border-radius: 12px;
    color: #654c10;
    margin: 12px 0;
    font-size: 0.88rem;
  }

  @media (max-width: 640px) {
    .pm .detailgrid {
      grid-template-columns: 1fr;
    }

    .pm .hero {
      padding: 20px;
    }

    .pm .grid {
      grid-template-columns: repeat(
        auto-fill,
        minmax(155px, 1fr)
      );
    }

    .pm .sectionhead {
      align-items: flex-start;
    }
  }
`;

// ============================================================
// MARKETPLACE
// ============================================================

export function Marketplace({
  sportId = "",
  clubId = "",
  currentUserId = "local-parent",
  onBack,
}) {
  // ==========================================================
  // ROUTER
  // ==========================================================

  const [searchParams, setSearchParams] =
    useSearchParams();

  // ==========================================================
  // STORE DATA
  // ==========================================================

  const defaultSports = useAppStore(
    (state) => state.defaultSports
  ) ?? [];

  const userSports = useAppStore(
    (state) => state.sportsClasses
  ) ?? [];

  // ============================================================
  // MY CLUBS
  // Extract clubs from the user's sports classes
  // ============================================================

  const myClubs = useMemo(() => {
    const unique = new Map();

    if (!Array.isArray(userSports)) {
      return [];
    }

    userSports.forEach((sport) => {
      if (!Array.isArray(sport.clubs)) {
        return;
      }

      sport.clubs.forEach((club) => {
        if (!club?.id) {
          return;
        }

        const item = {
          ...club,

          id: club.id,
          name: club.name,

          // Associate club with its parent sport
          templateId: sport.templateId,

          sportId: sport.id,
          sportName: sport.name,
        };

        // A club can appear in multiple sports
        const key = `${sport.templateId}:${club.id}`;

        unique.set(key, item);
      });
    });

    return [...unique.values()].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [userSports]);

  const listings = useAppStore(
    (state) => state.marketplaceListings
  ) ?? [];

  // ==========================================================
  // STORE ACTIONS
  // ==========================================================

  const startMarketplaceListing = useAppStore(
    (state) => state.startMarketplaceListing
  );

  const editMarketplaceListing = useAppStore(
    (state) => state.editMarketplaceListing
  );

  const updateMarketplaceListingStatus = useAppStore(
    (state) => state.updateMarketplaceListingStatus
  );

  // ==========================================================
  // SPORTS
  // ==========================================================

  const allSports = useMemo(
    () =>
      defaultSports.map((sport) => ({
        id: sport.id ?? sport.templateId,
        name: sport.name,
        templateId:
          sport.id ?? sport.templateId,
        icon: sport.icon,
      })),
    [defaultSports]
  );



  const mySports = useMemo(
    () =>
      userSports.map((sport) => ({
        id: sport.id,
        name: sport.name,
        templateId: sport.templateId,
        icon: sport.icon,
      })),
    [userSports]
  );

  // ==========================================================
  // LOCAL STATE
  // ==========================================================

  const [view, setView] = useState("browse");

  const [selectedListingId, setSelectedListingId] =
    useState(null);

  const [query, setQuery] = useState("");

  const [sport, setSport] = useState(
    String(sportId)
  );

  const [club, setClub] = useState(
    String(clubId)
  );

  const [category, setCategory] = useState("");

  const [type, setType] = useState("");

  // ==========================================================
  // SELECTED LISTING
  // ==========================================================

  const selected = useMemo(
    () =>
      listings.find(
        (item) =>
          String(item.id) ===
          String(selectedListingId)
      ) || null,
    [listings, selectedListingId]
  );

  // ==========================================================
  // DRAFT COUNT
  // ==========================================================

  const draftCount = useMemo(
    () =>
      listings.filter(
        (item) =>
          item.sellerId === currentUserId &&
          item.status === "draft"
      ).length,
    [listings, currentUserId]
  );

  // ==========================================================
  // EFFECTS
  // ==========================================================

  useEffect(() => {
    setSport(String(sportId));
  }, [sportId]);

  useEffect(() => {
    setClub(String(clubId));
  }, [clubId]);

  // ==========================================================
  // RETURN FROM ADD SPORT
  // ==========================================================

  useEffect(() => {
    const draftId = searchParams.get("draft");

    if (!draftId) {
      return;
    }

    const loaded = editMarketplaceListing(draftId);

    if (loaded) {
      setSelectedListingId(draftId);
      setView("form");
    }

    const next = new URLSearchParams(
      searchParams
    );

    next.delete("draft");

    setSearchParams(next, {
      replace: true,
    });
  }, [
    searchParams,
    setSearchParams,
    editMarketplaceListing,
  ]);

  // ==========================================================
  // CLUB MEMBERSHIP
  // ==========================================================

  const clubIds = useMemo(
    () =>
      myClubs.map((club) =>
        String(club.id)
      ),
    [myClubs]
  );

  // ==========================================================
  // FILTER LISTINGS
  // ==========================================================

  const visible = useMemo(() => {
    return listings
      .filter((item) => {
        // Public browsing
        if (
          view === "browse" &&
          item.status !== "active"
        ) {
          return false;
        }

        // My listings
        if (
          view === "mine" &&
          (
            item.sellerId !== currentUserId ||
            item.status === "draft"
          )
        ) {
          return false;
        }

        // Club visibility
        if (
          view === "browse" &&
          item.visibility === "club" &&
          !clubIds.includes(
            String(item.clubId)
          )
        ) {
          return false;
        }

        // Sport
        if (
          sport &&
          String(
            item.templateId ||
            item.sportId ||
            ""
          ) !== sport
        ) {
          return false;
        }

        // Club
        if (
          club &&
          String(item.clubId) !== club
        ) {
          return false;
        }

        // Category
        if (
          category &&
          item.category !== category
        ) {
          return false;
        }

        // Type
        if (
          type &&
          item.listingType !== type
        ) {
          return false;
        }

        // Search
        const searchText = `
          ${item.title || ""}
          ${item.description || ""}
          ${item.sportName || ""}
          ${item.clubName || ""}
        `.toLowerCase();

        return searchText.includes(
          query.toLowerCase()
        );
      })
      .sort((a, b) =>
        String(b.createdAt || "").localeCompare(
          String(a.createdAt || "")
        )
      );
  }, [
    listings,
    view,
    currentUserId,
    clubIds,
    sport,
    club,
    category,
    type,
    query,
  ]);

  // ==========================================================
  // NAVIGATION
  // ==========================================================

  const handleCreateListing = () => {
    startMarketplaceListing();

    setSelectedListingId(null);
    setView("form");
  };

  const handleEditListing = (listing) => {
    if (
      !listing ||
      listing.sellerId !== currentUserId
    ) {
      return;
    }

    const loaded = editMarketplaceListing(
      listing.id
    );

    if (!loaded) {
      return;
    }

    setSelectedListingId(listing.id);
    setView("form");
  };

  const handleViewListing = (listing) => {
    setSelectedListingId(listing.id);
    setView("details");
  };

  const handleFormSaved = (item) => {
    setSelectedListingId(null);

    if (item?.status === "draft") {
      setView("drafts");
    } else {
      setView("mine");
    }
  };

  const handleFormCancel = () => {
    setSelectedListingId(null);
    setView("browse");
  };

  // ==========================================================
  // UPDATE LISTING STATUS
  // ==========================================================

  const updateStatus = (item, status) => {
    if (
      !item ||
      item.sellerId !== currentUserId
    ) {
      return;
    }

    updateMarketplaceListingStatus(
      item.id,
      status,
      currentUserId
    );
  };

  // ==========================================================
  // FORM
  // ==========================================================

  if (view === "form") {
    return (
      <>
        <style>{styles}</style>

        <MarketplaceForm
          listing={
            selectedListingId
              ? selected
              : null
          }
          currentUserId={currentUserId}
          allSports={allSports}
          mySports={mySports}
          clubs={myClubs}
          onCancel={handleFormCancel}
          onSaved={handleFormSaved}
        />
      </>
    );
  }

  // ==========================================================
  // MAIN RENDER
  // ==========================================================

  return (
    <div className="pm">

      <style>{styles}</style>

      {/* HERO */}

      <div className="hero">

        <h1>🛍️ Sports Marketplace</h1>

        <p className="muted">
          Pass on outgrown kit, discover second-hand
          bargains and give sports equipment a new home.
        </p>

        <div className="actions">

          <button
            type="button"
            className="primary"
            style={{
              background: "white",
              color: "#4b2b89",
            }}
            onClick={handleCreateListing}
          >
            ＋ Create listing
          </button>

          {onBack && (
            <button
              type="button"
              className="outline"
              onClick={onBack}
            >
              Back
            </button>
          )}

        </div>

      </div>

      {/* PROTOTYPE NOTICE */}

      <div className="notice">
        Local prototype: listings are saved only in this
        browser. Club membership and seller identity are
        not verified yet. Do not use for real transactions.
      </div>

      {/* NAVIGATION TABS */}

      <div
        className="tabs"
        role="group"
        aria-label="Marketplace sections"
      >

        <button
          type="button"
          aria-pressed={view === "browse"}
          onClick={() => {
            setSelectedListingId(null);
            setView("browse");
          }}
        >
          Browse
        </button>

        <button
          type="button"
          aria-pressed={view === "mine"}
          onClick={() => {
            setSelectedListingId(null);
            setView("mine");
          }}
        >
          My Listings
        </button>

        <button
          type="button"
          aria-pressed={view === "drafts"}
          onClick={() => {
            setSelectedListingId(null);
            setView("drafts");
          }}
        >
          Drafts ({draftCount})
        </button>

      </div>

      {/* ================================================
          DRAFTS
      ================================================ */}

      {view === "drafts" ? (

        <MarketplaceDrafts
          currentUserId={currentUserId}
          onEdit={handleEditListing}
        />

      ) : view === "details" && selected ? (

        // ====================================================
        // LISTING DETAILS
        // ====================================================

        <div className="detail">

          <button
            type="button"
            className="light"
            onClick={() => {
              setSelectedListingId(null);
              setView("browse");
            }}
          >
            ← Back to listings
          </button>

          <div
            className="detailgrid"
            style={{ marginTop: 18 }}
          >

            {/* IMAGE */}

            <div>
              {selected.image ? (
                <img
                  className="detailphoto"
                  src={selected.image}
                  alt={selected.title}
                />
              ) : (
                <div
                  className="thumb"
                  style={{ height: 300 }}
                >
                  🏅
                </div>
              )}
            </div>

            {/* INFORMATION */}

            <div>

              <span className="badge">
                {selected.listingType === "donation"
                  ? "🎁 Free / donation"
                  : "♻️ For sale"}
              </span>

              <span className="badge">
                {selected.condition}
              </span>

              <h1>{selected.title}</h1>

              <div className="price">
                {selected.listingType === "donation"
                  ? "Free"
                  : formatPrice(selected.price)}
              </div>

              {/* CLUB PRICE */}

              {selected.clubPrice !== "" &&
                selected.clubPrice != null &&
                selected.listingType !== "donation" && (

                  <p className="muted">
                    Club member price:{" "}
                    {formatPrice(selected.clubPrice)}
                    {" "}
                    (eligibility must be verified before purchase)
                  </p>

                )}

              {/* DESCRIPTION */}

              <p>
                {selected.description ||
                  "No description supplied."}
              </p>

              {/* CATEGORY / SPORT / CLUB */}

              <p className="muted">
                {selected.category}
                {" · "}
                {selected.sportName || "Other sport"}

                {selected.clubName
                  ? ` · ${selected.clubName}`
                  : ""}
              </p>

              {/* SIZE / LOCATION */}

              <p className="muted">
                Size: {selected.size || "Not specified"}
                {" · "}
                Collection:{" "}
                {selected.location ||
                  "Arrange with seller"}
              </p>

              {/* STATUS */}

              <p className="muted">
                Status: {selected.status}
              </p>

              {/* NOTICE */}

              <div className="notice">
                Prototype only: no messaging, payment or
                seller contact is enabled.
              </div>

              {/* SELLER ACTIONS */}

              {selected.sellerId === currentUserId && (
                <div className="actions">

                  <button
                    type="button"
                    className="primary"
                    onClick={() =>
                      handleEditListing(selected)
                    }
                  >
                    Edit listing
                  </button>

                  {["active", "reserved", "sold"]
                    .filter(
                      (status) =>
                        status !== selected.status
                    )
                    .map((status) => (

                      <button
                        type="button"
                        key={status}
                        className="light"
                        onClick={() =>
                          updateStatus(
                            selected,
                            status
                          )
                        }
                      >
                        Mark {status}
                      </button>

                    ))}

                </div>
              )}

            </div>

          </div>

        </div>

      ) : (

        // ====================================================
        // BROWSE / MY LISTINGS
        // ====================================================

        <>

          {/* FILTERS */}

          <section className="filters">

            <h2 style={{ fontSize: "1.1rem" }}>
              Find equipment and clothing
            </h2>

            <div className="filtergrid">

              {/* SEARCH */}

              <div>
                <label htmlFor="pm-search">
                  Search
                </label>

                <input
                  id="pm-search"
                  value={query}
                  onChange={(event) =>
                    setQuery(event.target.value)
                  }
                  placeholder="Leotard, boots, uniform…"
                />
              </div>

              {/* SPORT */}

              <div>
                <label htmlFor="pm-sport">
                  Sport
                </label>

                <select
                  id="pm-sport"
                  value={sport}
                  onChange={(event) =>
                    setSport(event.target.value)
                  }
                >
                  <option value="">
                    All sports
                  </option>

                  {mySports.map((item) => (
                    <option
                      key={item.id}
                      value={item.id}
                    >
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* CLUB */}

              <div>
                <label htmlFor="pm-club">
                  Club
                </label>

                <select
                  id="pm-club"
                  value={club}
                  onChange={(event) =>
                    setClub(event.target.value)
                  }
                >
                  <option value="">
                    All clubs
                  </option>

                  {myClubs.map((item) => (
                    <option
                      key={item.id}
                      value={item.id}
                    >
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* CATEGORY */}

              <div>
                <label htmlFor="pm-category">
                  Category
                </label>

                <select
                  id="pm-category"
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value)
                  }
                >
                  <option value="">
                    All categories
                  </option>

                  {[
                    "Clothing",
                    "Equipment",
                    "Footwear",
                    "Accessories",
                    "Other",
                  ].map((item) => (
                    <option
                      key={item}
                      value={item}
                    >
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              {/* TYPE */}

              <div>
                <label htmlFor="pm-type">
                  Listing type
                </label>

                <select
                  id="pm-type"
                  value={type}
                  onChange={(event) =>
                    setType(event.target.value)
                  }
                >
                  <option value="">
                    All listings
                  </option>

                  <option value="sale">
                    For sale
                  </option>

                  <option value="donation">
                    Free / donation
                  </option>
                </select>
              </div>

            </div>

          </section>

          {/* SECTION HEADER */}

          <div className="sectionhead">

            <h2>
              {view === "mine"
                ? "My listings"
                : club
                  ? "Club marketplace"
                  : sport
                    ? "Sport marketplace"
                    : "All listings"}
            </h2>

            <span className="muted">
              {visible.length}{" "}
              item{visible.length === 1 ? "" : "s"}
            </span>

          </div>

          {/* LISTINGS */}

          {visible.length === 0 ? (

            <div className="empty">

              <h3>No listings found</h3>

              <p className="muted">
                Try changing your filters or add the first item.
              </p>

              <button
                type="button"
                className="primary"
                onClick={handleCreateListing}
              >
                Create listing
              </button>

            </div>

          ) : (

            <div className="grid">

              {visible.map((item) => (
                <MarketplaceCard
                  key={item.id}
                  listing={item}
                  onView={handleViewListing}
                  onEdit={
                    view === "mine"
                      ? handleEditListing
                      : null
                  }
                />
              ))}

            </div>

          )}

        </>

      )}

    </div>
  );
}

export default Marketplace;