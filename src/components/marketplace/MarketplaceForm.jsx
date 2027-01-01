import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAppStore } from "../../store/useAppStore";

import {
  MARKETPLACE_CATEGORIES,
  getMarketplaceItemTypes,
  suggestMarketplaceTitle,
} from "./form/MarketplaceCategories";

import MarketplaceItemFields from "./form/MarketplaceItemFields";

// ============================================================
// HELPERS
// ============================================================

const normaliseSport = (sport) => {
  if (!sport || typeof sport !== "object") {
    return null;
  }

  const templateId = String(
    sport.templateId || sport.id || ""
  ).trim();

  const name = String(
    sport.name || sport.sportName || ""
  ).trim();

  if (!templateId || !name) {
    return null;
  }

  return {
    templateId,
    name,
    icon: sport.icon || "🏅",
  };
};

const normaliseName = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

const isValidItemType = (itemType, types) =>
  types.includes(itemType);

// ============================================================
// STYLES
// ============================================================

const css = `
  .pmform {
    width: 100%;
    max-width: none;
    margin: 0;
    padding: clamp(12px, 2vw, 28px);
    color: #1c2947;
    font-family: inherit;
  }

  .pmform * {
    box-sizing: border-box;
  }

  .pmform .panel {
    width: 100%;
    background: white;
    border: 1px solid #e4e1ee;
    border-radius: 20px;
    padding: clamp(18px, 3vw, 32px);
  }

  .pmform h1 {
    margin: 0 0 8px;
    font-size: clamp(1.6rem, 3vw, 2.1rem);
  }

  .pmform h2 {
    margin: 0 0 16px;
    font-size: 1.1rem;
    color: #27365a;
  }

  .pmform .muted {
    color: #65718b;
  }

  .pmform .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px 24px;
  }

  .pmform .wide {
    grid-column: 1 / -1;
  }

  .pmform .field {
    min-width: 0;
  }

  .pmform label {
    display: block;
    font-size: 0.91rem;
    font-weight: 650;
    margin-bottom: 7px;
  }

  .pmform input,
  .pmform select,
  .pmform textarea {
    width: 100%;
    min-width: 0;
    padding: 13px;
    border: 1px solid #d5d8e5;
    border-radius: 11px;
    background: white;
    color: #1c2947;
    font: inherit;
  }

  .pmform textarea {
    min-height: 130px;
    resize: vertical;
  }

  .pmform input:focus-visible,
  .pmform select:focus-visible,
  .pmform textarea:focus-visible,
  .pmform button:focus-visible {
    outline: 3px solid #aa90eb;
    outline-offset: 2px;
  }

  .pmform button {
    border: 0;
    border-radius: 12px;
    padding: 12px 18px;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }

  .pmform button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .pmform .primary {
    background: #6742af;
    color: white;
  }

  .pmform .secondary {
    background: #eeeafa;
    color: #51368c;
  }

  .pmform .row {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 24px;
  }

  .pmform .section {
    margin-top: 25px;
    padding-top: 23px;
    border-top: 1px solid #ebe8f3;
  }

  .pmform .section-intro {
    margin: -6px 0 18px;
    color: #68758b;
    font-size: 0.9rem;
    line-height: 1.5;
  }

  .pmform .step-heading {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
  }

  .pmform .step-heading h2 {
    margin: 0;
  }

  .pmform .step-number {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    flex-shrink: 0;
    border-radius: 10px;
    background: #eee7fc;
    color: #6742af;
    font-size: 0.85rem;
    font-weight: 800;
  }

  /* SPORT TOGGLE */

  .pmform .toggle {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
  }

  .pmform .toggle button {
    background: #f1edf9;
    color: #543b86;
  }

  .pmform .toggle button[aria-pressed="true"] {
    background: #6742af;
    color: white;
  }

  /* ADD SPORT */

  .pmform .sport-add {
    margin-top: 16px;
    padding: 14px 16px;
    background: #f8f5ff;
    border: 1px solid #e8def8;
    border-radius: 12px;
  }

  .pmform .sport-add .hint {
    margin: 0 0 10px;
  }

  /* CATEGORY CARDS */

  .pmform .category-grid {
    display: grid;
    grid-template-columns: repeat(
      auto-fit,
      minmax(150px, 1fr)
    );
    gap: 12px;
  }

  .pmform .category-card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 7px;
    min-height: 120px;
    background: #faf8ff;
    border: 1px solid #e4ddf2;
    border-radius: 14px;
    padding: 16px;
    text-align: left;
    color: #27365a;
    transition:
      background 0.15s ease,
      border-color 0.15s ease;
  }

  .pmform .category-card:hover {
    background: #f2ecff;
  }

  .pmform .category-card.selected {
    background: #eee7fc;
    border: 2px solid #6742af;
  }

  .pmform .category-icon {
    font-size: 1.7rem;
  }

  .pmform .category-card small {
    color: #68758b;
    line-height: 1.4;
    font-weight: 400;
  }

  /* SELECTED ITEM SUMMARY */

  .pmform .selection-summary {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
  }

  .pmform .selection-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: #eee7fc;
    color: #543b86;
    border-radius: 99px;
    padding: 7px 12px;
    font-size: 0.84rem;
    font-weight: 700;
  }

  /* HELP TEXT */

  .pmform .hint {
    font-size: 0.84rem;
    color: #68758b;
    margin: 7px 0 0;
    line-height: 1.5;
  }

  /* NOTICES */

  .pmform .notice {
    background: #fff8df;
    color: #6c5215;
    padding: 12px;
    border-radius: 10px;
    margin: 16px 0 24px;
  }

  .pmform .error {
    background: #fff0f0;
    color: #9d2525;
    padding: 12px;
    border-radius: 10px;
    margin-top: 20px;
  }

  /* PHOTO */

  .pmform .preview {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 12px;
  }

  .pmform .preview img {
    width: 130px;
    height: 100px;
    object-fit: contain;
    border-radius: 12px;
    background: #f5f0fc;
  }

  /* MOBILE */

  @media (max-width: 640px) {
    .pmform .grid {
      grid-template-columns: 1fr;
      gap: 16px;
    }

    .pmform .panel {
      padding: 16px;
    }

    .pmform .section {
      margin-top: 18px;
      padding-top: 18px;
    }

    .pmform .category-grid {
      grid-template-columns: repeat(
        2,
        minmax(0, 1fr)
      );
      gap: 10px;
    }

    .pmform .category-card {
      min-height: 110px;
      padding: 12px;
    }

    .pmform .row button {
      flex: 1;
    }
  }

  @media (max-width: 380px) {
    .pmform .category-grid {
      grid-template-columns: 1fr;
    }
  }
`;

// ============================================================
// MARKETPLACE FORM
// ============================================================

export function MarketplaceForm({
  listing = null,
  currentUserId = "local-parent",
  mySports = [],
  allSports = [],
  clubs = [],
  onSaved = () => {},
  onCancel = () => {},
}) {
  const navigate = useNavigate();

  // ==========================================================
  // ZUSTAND STATE
  // ==========================================================

  const form = useAppStore(
    (state) => state.marketplaceDraft
  );

  const error = useAppStore(
    (state) => state.marketplaceError
  );

  const marketplaceEditingId = useAppStore(
    (state) => state.marketplaceEditingId
  );

  // ==========================================================
  // ZUSTAND ACTIONS
  // ==========================================================

  const updateMarketplaceDraft = useAppStore(
    (state) => state.updateMarketplaceDraft
  );

  const updateMarketplaceDraftFields = useAppStore(
    (state) => state.updateMarketplaceDraftFields
  );

  const selectMarketplaceSport = useAppStore(
    (state) => state.selectMarketplaceSport
  );

  const selectMarketplaceClub = useAppStore(
    (state) => state.selectMarketplaceClub
  );

  const editMarketplaceListing = useAppStore(
    (state) => state.editMarketplaceListing
  );

  const saveMarketplaceListing = useAppStore(
    (state) => state.saveMarketplaceListing
  );

  const saveMarketplaceDraft = useAppStore(
    (state) => state.saveMarketplaceDraft
  );

  const setMarketplaceError = useAppStore(
    (state) => state.setMarketplaceError
  );

  const clearMarketplaceDraft = useAppStore(
    (state) => state.clearMarketplaceDraft
  );

  // ==========================================================
  // LOCAL UI STATE
  // ==========================================================

  const [sportView, setSportView] = useState("mine");

  const [photoLoading, setPhotoLoading] = useState(false);

  const [customItemType, setCustomItemType] = useState("");

  // ==========================================================
  // INITIALISE EDITING
  // ==========================================================

  useEffect(() => {
    if (!listing?.id) {
      return;
    }

    if (marketplaceEditingId === listing.id) {
      return;
    }

    const loaded = editMarketplaceListing(
      listing.id
    );

    if (!loaded) {
      setMarketplaceError(
        "The listing could not be loaded for editing."
      );
    }
  }, [
    listing?.id,
    marketplaceEditingId,
    editMarketplaceListing,
    setMarketplaceError,
  ]);

  // ==========================================================
  // UPDATE FIELD
  // ==========================================================

  const update = (key, value) => {
    updateMarketplaceDraft(key, value);
  };

  // ==========================================================
  // MY SPORTS
  // ==========================================================

  const mine = useMemo(() => {
    const unique = new Map();

    if (Array.isArray(mySports)) {
      mySports.forEach((sport) => {
        const item = normaliseSport(sport);

        if (item) {
          unique.set(item.templateId, item);
        }
      });
    }

    return [...unique.values()].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [mySports]);

  // ==========================================================
  // MASTER SPORTS CATALOGUE
  // ==========================================================

  const catalogue = useMemo(() => {
    const unique = new Map();

    if (Array.isArray(allSports)) {
      allSports.forEach((sport) => {
        const item = normaliseSport(sport);

        if (item) {
          unique.set(item.templateId, item);
        }
      });
    }

    return [...unique.values()].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [allSports]);

  // ==========================================================
  // OTHER SPORTS
  // ==========================================================

  const otherSports = useMemo(() => {
    const myTemplateIds = new Set(
      mine.map((sport) => sport.templateId)
    );

    const myNames = new Set(
      mine.map((sport) =>
        normaliseName(sport.name)
      )
    );

    return catalogue.filter((sport) => {
      if (
        myTemplateIds.has(sport.templateId)
      ) {
        return false;
      }

      if (
        myNames.has(
          normaliseName(sport.name)
        )
      ) {
        return false;
      }

      return true;
    });
  }, [catalogue, mine]);

  // ==========================================================
  // AVAILABLE SPORTS
  // ==========================================================

  const available =
    sportView === "mine"
      ? mine
      : otherSports;

  const allAvailableSports = useMemo(
    () => [...mine, ...otherSports],
    [mine, otherSports]
  );

  // ==========================================================
  // SELECTED SPORT
  // ==========================================================

  const selectedSport = allAvailableSports.find(
    (sport) =>
      sport.templateId === form.templateId
  );

  const selectedOutside =
    Boolean(form.templateId) &&
    !available.some(
      (sport) =>
        sport.templateId === form.templateId
    );

  // ==========================================================
  // ITEM TYPES
  // ==========================================================

  const itemTypes = useMemo(
    () =>
      getMarketplaceItemTypes(
        form.templateId,
        form.category
      ),
    [form.templateId, form.category]
  );

  const isCustomItemType =
    Boolean(form.itemType) &&
    !isValidItemType(
      form.itemType,
      itemTypes
    );

  // ==========================================================
  // CLUBS FOR SELECTED SPORT
  // ==========================================================

  const availableClubs = useMemo(() => {
    if (
      !form.templateId ||
      !Array.isArray(clubs)
    ) {
      return [];
    }

    return clubs
      .filter(
        (club) =>
          club.templateId === form.templateId
      )
      .sort((a, b) =>
        String(a.name || "").localeCompare(
          String(b.name || "")
        )
      );
  }, [clubs, form.templateId]);

  // ==========================================================
  // SELECT SPORT
  // ==========================================================

  const chooseSport = (templateId) => {
    const sport = allAvailableSports.find(
      (item) =>
        item.templateId === templateId
    );

    if (!sport) {
      updateMarketplaceDraftFields({
        templateId: "",
        sportName: "",
        category: "",
        itemType: "",
        size: "",
        brand: "",
        model: "",
        clubId: "",
        clubName: "",
        clubPrice: "",
        visibility: "public",
      });

      setCustomItemType("");
      return;
    }

    const previousSport =
      form.templateId;

    selectMarketplaceSport(sport);

    if (
      previousSport &&
      previousSport !== templateId
    ) {
      updateMarketplaceDraftFields({
        category: "",
        itemType: "",
        size: "",
        brand: "",
        model: "",
      });

      setCustomItemType("");
    }
  };

  // ==========================================================
  // SELECT CATEGORY
  // ==========================================================

  const chooseCategory = (category) => {
    if (form.category === category) {
      return;
    }

    updateMarketplaceDraftFields({
      category,
      itemType: "",
      size: "",
      brand: "",
      model: "",
    });

    setCustomItemType("");
  };

  // ==========================================================
  // SELECT ITEM TYPE
  // ==========================================================

const chooseItemType = (itemType) => {
  if (itemType === "__custom__") {
    setCustomItemType("");

    updateMarketplaceDraftFields({
      itemType: "Other",
      sizeType: "",
      size: "",
      sizeLabel: "",
    });

    return;
  }

  setCustomItemType("");

  const suggestedTitle =
    suggestMarketplaceTitle({
      sportName: form.sportName,
      itemType,
    });

  updateMarketplaceDraftFields({
    itemType,

    sizeType: "",
    size: "",
    sizeLabel: "",

    title:
      !String(form.title || "").trim()
        ? suggestedTitle
        : form.title,
  });
};

  // ==========================================================
  // CUSTOM ITEM TYPE
  // ==========================================================

  const updateCustomItemType = (value) => {
    setCustomItemType(value);

    updateMarketplaceDraft(
      "itemType",
      value
    );
  };

  // ==========================================================
  // SELECT CLUB
  // ==========================================================

  const chooseClub = (clubId) => {
    const club = availableClubs.find(
      (item) =>
        String(item.id) === String(clubId)
    );

    selectMarketplaceClub(
      club || null
    );
  };

  // ==========================================================
  // ADD SPORT NAVIGATION
  // ==========================================================

  const handleAddSport = () => {
    const draft = saveMarketplaceDraft(
      currentUserId
    );

    if (!draft) {
      return;
    }

    navigate("/sports/add", {
      state: {
        marketplaceReturn: true,
        marketplaceDraftId: draft.id,
      },
    });
  };

  // ==========================================================
  // SAVE DRAFT
  // ==========================================================

  const handleSaveDraft = () => {
    setMarketplaceError("");

    const draft = saveMarketplaceDraft(
      currentUserId
    );

    if (!draft) {
      return;
    }

    onSaved(draft);
  };

  // ==========================================================
  // PUBLISH LISTING
  // ==========================================================

  const save = (event) => {
    event.preventDefault();

    setMarketplaceError("");

    const sportName =
      selectedSport?.name ||
      form.sportName ||
      "";

    if (
      !form.templateId ||
      !sportName
    ) {
      setMarketplaceError(
        "Please select a sport."
      );

      return;
    }

    if (!form.category) {
      setMarketplaceError(
        "Please choose an item category."
      );

      return;
    }

    if (
      !String(form.itemType || "").trim()
    ) {
      setMarketplaceError(
        "Please choose an item type."
      );

      return;
    }

    const club = availableClubs.find(
      (item) =>
        String(item.id) ===
        String(form.clubId)
    );

    if (
      form.clubId &&
      !club
    ) {
      setMarketplaceError(
        "Please select a club associated with this sport."
      );

      return;
    }

    // Update Zustand before saving.
    // Zustand actions update the store synchronously.

    updateMarketplaceDraftFields({
      sportName,
      clubId: club?.id || "",
      clubName: club?.name || "",
    });

    const item = saveMarketplaceListing(
      currentUserId
    );

    if (!item) {
      return;
    }

    onSaved(item);
  };

  // ==========================================================
  // PHOTO UPLOAD
  // ==========================================================

  const photo = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setMarketplaceError(
        "Choose an image file."
      );

      return;
    }

    if (file.size > 450000) {
      setMarketplaceError(
        "For this local prototype, use an image smaller than 450 KB."
      );

      return;
    }

    setPhotoLoading(true);

    const reader = new FileReader();

    reader.onload = () => {
      update(
        "image",
        String(reader.result)
      );

      setMarketplaceError("");
      setPhotoLoading(false);
    };

    reader.onerror = () => {
      setMarketplaceError(
        "Could not read the image."
      );

      setPhotoLoading(false);
    };

    reader.readAsDataURL(file);
  };

  // ==========================================================
  // CANCEL
  // ==========================================================

  const handleCancel = () => {
    clearMarketplaceDraft();
    onCancel();
  };

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="pmform">

      <style>{css}</style>

      <div className="panel">

        {/* HEADER */}

        <h1>
          {listing
            ? "Edit listing"
            : "Create a listing"}
        </h1>

        <p className="muted">
          Sell second-hand sports kit or give it away
          to another family.
        </p>

        <div className="notice">
          Local prototype only. Club membership,
          payments and seller identity are not verified.
          Use test data only.
        </div>

        <form onSubmit={save}>

          {/* ================================================
              STEP 1: SPORT
          ================================================ */}

          <section>

            <div className="step-heading">
              <span className="step-number">
                1
              </span>

              <h2>Which sport is this for?</h2>
            </div>

            <p className="section-intro">
              Choose the sport first so we can show
              relevant equipment and clubs.
            </p>

            <div className="field">

              <div
                className="toggle"
                role="group"
                aria-label="Sport list"
              >
                <button
                  type="button"
                  aria-pressed={
                    sportView === "mine"
                  }
                  onClick={() =>
                    setSportView("mine")
                  }
                >
                  My Sports ({mine.length})
                </button>

                <button
                  type="button"
                  aria-pressed={
                    sportView === "other"
                  }
                  onClick={() =>
                    setSportView("other")
                  }
                >
                  Other Sports ({otherSports.length})
                </button>
              </div>

              <label htmlFor="mf-sport">
                Sport *
              </label>

              <select
                id="mf-sport"
                required
                value={
                  selectedOutside
                    ? "__selected__"
                    : form.templateId
                }
                onChange={(event) =>
                  chooseSport(
                    event.target.value
                  )
                }
              >
                <option value="">
                  Choose sport
                </option>

                {selectedOutside && (
                  <option
                    value="__selected__"
                    disabled
                  >
                    {selectedSport?.icon || "🏅"}{" "}
                    {selectedSport?.name ||
                      form.sportName ||
                      "Previously selected sport"}
                  </option>
                )}

                {available.map((sport) => (
                  <option
                    key={sport.templateId}
                    value={sport.templateId}
                  >
                    {sport.icon} {sport.name}
                  </option>
                ))}
              </select>

              {mine.length === 0 &&
                sportView === "mine" && (
                  <p className="hint">
                    You haven't added any sports yet.
                    Select Other Sports or add a sport.
                  </p>
                )}

              {/* ADD SPORT */}

              <div className="sport-add">

                <p className="hint">
                  <strong>
                    Can't find your sport?
                  </strong>
                </p>

                <p className="hint">
                  Your listing will automatically be
                  saved as a draft while you add your
                  sport. Once finished, you'll return
                  here to continue.
                </p>

                <button
                  type="button"
                  className="secondary"
                  onClick={handleAddSport}
                >
                  💾 Save Draft & Add Sport →
                </button>

              </div>

            </div>

          </section>

          {/* ================================================
              STEP 2: CATEGORY
          ================================================ */}

          {form.templateId && (
            <section className="section">

              <div className="step-heading">
                <span className="step-number">
                  2
                </span>

                <h2>What are you listing?</h2>
              </div>

              <p className="section-intro">
                Select the category that best
                describes your item.
              </p>

              <div className="category-grid">

                {MARKETPLACE_CATEGORIES.map(
                  (category) => (

                    <button
                      key={category.id}
                      type="button"
                      className={
                        form.category === category.id
                          ? "category-card selected"
                          : "category-card"
                      }
                      aria-pressed={
                        form.category === category.id
                      }
                      onClick={() =>
                        chooseCategory(
                          category.id
                        )
                      }
                    >
                      <span className="category-icon">
                        {category.icon}
                      </span>

                      <strong>
                        {category.label}
                      </strong>

                      <small>
                        {category.description}
                      </small>
                    </button>

                  )
                )}

              </div>

            </section>
          )}

          {/* ================================================
              STEP 3: ITEM TYPE
          ================================================ */}

          {form.templateId &&
            form.category && (

              <section className="section">

                <div className="step-heading">
                  <span className="step-number">
                    3
                  </span>

                  <h2>
                    What type of item?
                  </h2>
                </div>

                <p className="section-intro">
                  These suggestions are based on
                  your selected sport and category.
                </p>

                <div className="grid">

                  <div className="field wide">

                    <label htmlFor="mf-itemtype">
                      Item type *
                    </label>

                    <select
                      id="mf-itemtype"
                      required
                      value={
                        isCustomItemType
                          ? "__custom__"
                          : form.itemType || ""
                      }
                      onChange={(event) =>
                        chooseItemType(
                          event.target.value
                        )
                      }
                    >
                      <option value="">
                        Choose item type
                      </option>

                      {itemTypes.map(
                        (itemType) => (

                          <option
                            key={itemType}
                            value={itemType}
                          >
                            {itemType}
                          </option>

                        )
                      )}

                      <option value="__custom__">
                        Other / Custom item
                      </option>
                    </select>

                  </div>

                  {isCustomItemType && (
                    <div className="field wide">

                      <label htmlFor="mf-customtype">
                        Describe your item type
                      </label>

                      <input
                        id="mf-customtype"
                        value={
                          customItemType ||
                          (
                            form.itemType === "Other"
                              ? ""
                              : form.itemType
                          )
                        }
                        maxLength={80}
                        onChange={(event) =>
                          updateCustomItemType(
                            event.target.value
                          )
                        }
                        placeholder="e.g. Training ribbon"
                      />

                    </div>
                  )}

                </div>

              </section>

            )}

          {/* ================================================
              STEP 4: ITEM DETAILS
          ================================================ */}

          {form.templateId &&
            form.category &&
            form.itemType && (

              <section className="section">

                <div className="step-heading">
                  <span className="step-number">
                    4
                  </span>

                  <h2>Item details</h2>
                </div>

                <div className="grid">

                  {/* TITLE */}

                  <div className="field wide">

                    <label htmlFor="mf-title">
                      Item title *
                    </label>

                    <input
                      id="mf-title"
                      maxLength={100}
                      required
                      value={form.title || ""}
                      onChange={(event) =>
                        update(
                          "title",
                          event.target.value
                        )
                      }
                      placeholder="Give your item a clear title"
                    />

                    <p className="hint">
                      We've suggested a title where
                      possible. You can change it.
                    </p>

                  </div>

                  {/* CATEGORY-SPECIFIC FIELDS */}

                  <MarketplaceItemFields
                    category={form.category}
                    form={form}
                    update={update}
                  />

                  {/* CONDITION */}

                  <div className="field">

                    <label htmlFor="mf-condition">
                      Condition
                    </label>

                    <select
                      id="mf-condition"
                      value={form.condition}
                      onChange={(event) =>
                        update(
                          "condition",
                          event.target.value
                        )
                      }
                    >
                      {[
                        "Like new",
                        "Good",
                        "Fair",
                      ].map((condition) => (
                        <option
                          key={condition}
                          value={condition}
                        >
                          {condition}
                        </option>
                      ))}
                    </select>

                  </div>

                  {/* DESCRIPTION */}

                  <div className="field wide">

                    <label htmlFor="mf-description">
                      Description
                    </label>

                    <textarea
                      id="mf-description"
                      maxLength={1500}
                      value={
                        form.description || ""
                      }
                      onChange={(event) =>
                        update(
                          "description",
                          event.target.value
                        )
                      }
                      placeholder="Describe the item, condition and any useful details"
                    />

                  </div>

                </div>

              </section>

            )}

          {/* ================================================
              STEP 5: CLUB
          ================================================ */}

          {form.templateId &&
            form.category &&
            form.itemType && (

              <section className="section">

                <div className="step-heading">
                  <span className="step-number">
                    5
                  </span>

                  <h2>
                    Club and availability
                  </h2>
                </div>

                <div className="grid">

                  {/* CLUB */}

                  <div className="field">

                    <label htmlFor="mf-club">
                      Associated club (optional)
                    </label>

                    <select
                      id="mf-club"
                      value={
                        form.clubId || ""
                      }
                      onChange={(event) =>
                        chooseClub(
                          event.target.value
                        )
                      }
                    >
                      <option value="">
                        No club
                      </option>

                      {availableClubs.map(
                        (club) => (

                          <option
                            key={club.id}
                            value={club.id}
                          >
                            {club.name}
                          </option>

                        )
                      )}
                    </select>

                    <p className="hint">
                      Only clubs associated with
                      this sport are shown.
                    </p>

                  </div>

                  {/* VISIBILITY */}

                  <div className="field">

                    <label htmlFor="mf-visibility">
                      Who can see this?
                    </label>

                    <select
                      id="mf-visibility"
                      value={
                        form.visibility
                      }
                      onChange={(event) =>
                        update(
                          "visibility",
                          event.target.value
                        )
                      }
                    >
                      <option value="public">
                        Everyone
                      </option>

                      {form.clubId && (
                        <option value="club">
                          My club only
                        </option>
                      )}
                    </select>

                  </div>

                  {/* COLLECTION */}

                  <div className="field wide">

                    <label htmlFor="mf-location">
                      Collection area
                    </label>

                    <input
                      id="mf-location"
                      value={
                        form.location || ""
                      }
                      maxLength={80}
                      onChange={(event) =>
                        update(
                          "location",
                          event.target.value
                        )
                      }
                      placeholder="Town or general area only"
                    />

                  </div>

                </div>

              </section>

            )}

          {/* ================================================
              STEP 6: PRICING
          ================================================ */}

          {form.templateId &&
            form.category &&
            form.itemType && (

              <section className="section">

                <div className="step-heading">
                  <span className="step-number">
                    6
                  </span>

                  <h2>Price and listing type</h2>
                </div>

                <div className="grid">

                  {/* LISTING TYPE */}

                  <div className="field">

                    <label htmlFor="mf-type">
                      Listing type *
                    </label>

                    <select
                      id="mf-type"
                      value={
                        form.listingType
                      }
                      onChange={(event) =>
                        update(
                          "listingType",
                          event.target.value
                        )
                      }
                    >
                      <option value="sale">
                        For sale
                      </option>

                      <option value="donation">
                        Free / donation
                      </option>
                    </select>

                  </div>

                  {/* PUBLIC PRICE */}

                  {form.listingType === "sale" && (
                    <div className="field">

                      <label htmlFor="mf-price">
                        Public price (£) *
                      </label>

                      <input
                        id="mf-price"
                        type="number"
                        min="0.01"
                        max="100000"
                        step="0.01"
                        required
                        value={
                          form.price || ""
                        }
                        onChange={(event) =>
                          update(
                            "price",
                            event.target.value
                          )
                        }
                      />

                    </div>
                  )}

                  {/* CLUB PRICE */}

                  {form.listingType === "sale" &&
                    form.clubId && (

                      <div className="field">

                        <label htmlFor="mf-clubprice">
                          Club member price (£, optional)
                        </label>

                        <input
                          id="mf-clubprice"
                          type="number"
                          min="0"
                          max="100000"
                          step="0.01"
                          value={
                            form.clubPrice ?? ""
                          }
                          onChange={(event) =>
                            update(
                              "clubPrice",
                              event.target.value
                            )
                          }
                        />

                      </div>

                    )}

                </div>

              </section>

            )}

          {/* ================================================
              STEP 7: PHOTO
          ================================================ */}

          {form.templateId &&
            form.category &&
            form.itemType && (

              <section className="section">

                <div className="step-heading">
                  <span className="step-number">
                    7
                  </span>

                  <h2>Photograph</h2>
                </div>

                <label htmlFor="mf-image">
                  Item photograph (optional)
                </label>

                <input
                  id="mf-image"
                  type="file"
                  accept="image/*"
                  onChange={photo}
                  disabled={photoLoading}
                />

                <p className="hint">
                  One small image for local testing.
                  Cloudflare image upload can be
                  connected later.
                </p>

                {form.image && (
                  <div className="preview">

                    <img
                      src={form.image}
                      alt="Listing preview"
                    />

                    <button
                      type="button"
                      className="secondary"
                      onClick={() =>
                        update("image", "")
                      }
                    >
                      Remove photo
                    </button>

                  </div>
                )}

              </section>

            )}

          {/* ================================================
              SELECTION SUMMARY
          ================================================ */}

          {form.templateId && (
            <div className="selection-summary">

              {form.sportName && (
                <span className="selection-pill">
                  🏅 {form.sportName}
                </span>
              )}

              {form.category && (
                <span className="selection-pill">
                  📦 {form.category}
                </span>
              )}

              {form.itemType && (
                <span className="selection-pill">
                  {form.itemType}
                </span>
              )}

              {form.clubName && (
                <span className="selection-pill">
                  🏢 {form.clubName}
                </span>
              )}

            </div>
          )}

          {/* ================================================
              VALIDATION
          ================================================ */}

          {error && (
            <p
              className="error"
              role="alert"
            >
              {error}
            </p>
          )}

          {/* ================================================
              ACTIONS
          ================================================ */}

          <div className="row">

            <button
              type="submit"
              className="primary"
              disabled={photoLoading}
            >
              {photoLoading
                ? "Loading photograph..."
                : listing
                  ? "Save changes"
                  : "Publish listing"}
            </button>

            {(!listing ||
              listing.status === "draft") && (

              <button
                type="button"
                className="secondary"
                onClick={handleSaveDraft}
                disabled={photoLoading}
              >
                💾 Save Draft
              </button>

            )}

            <button
              type="button"
              className="secondary"
              onClick={handleCancel}
            >
              Cancel
            </button>

          </div>

        </form>

      </div>

    </div>
  );
}

export default MarketplaceForm;