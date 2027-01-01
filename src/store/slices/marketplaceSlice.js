// ============================================================
// MARKETPLACE SLICE
// Piper Tracker
// ============================================================

const MARKETPLACE_KEY = "piper-marketplace-prototype-v1";
const DRAFT_KEY = "piper-marketplace-draft-v1";

// ============================================================
// DEFAULT LISTING
// ============================================================

export const defaultMarketplaceListing = {
  title: "",
  description: "",

  templateId: "",
  sportName: "",

  clubId: "",
  clubName: "",

  category: "",
  itemType: "",

  condition: "Good",

  // Item details
  size: "",
  brand: "",
  model: "",

  // Structured sizing
  audience: "",
  sizeType: "",
  sizeLabel: "",

  price: "",
  clubPrice: "",

  listingType: "sale",
  visibility: "public",

  location: "",
  image: "",

  status: "active",
};

// ============================================================
// STORAGE HELPERS
// ============================================================

const readStorage = (key, fallback) => {
  try {
    if (typeof window === "undefined") {
      return fallback;
    }

    const stored = localStorage.getItem(key);

    return stored
      ? JSON.parse(stored)
      : fallback;
  } catch {
    return fallback;
  }
};

const writeStorage = (key, value) => {
  try {
    if (typeof window === "undefined") {
      return false;
    }

    localStorage.setItem(
      key,
      JSON.stringify(value)
    );

    return true;
  } catch (error) {
    console.error(
      "Marketplace storage write failed:",
      error
    );

    return false;
  }
};

const removeStorage = (key) => {
  try {
    if (typeof window !== "undefined") {
      localStorage.removeItem(key);
    }
  } catch (error) {
    console.error(
      "Marketplace storage removal failed:",
      error
    );
  }
};

const loadListings = () => {
  const stored = readStorage(
    MARKETPLACE_KEY,
    []
  );

  return Array.isArray(stored)
    ? stored
    : [];
};

const normaliseDraft = (draft = {}) => ({
  ...defaultMarketplaceListing,
  ...draft,
});

const loadDraft = () => {
  const stored = readStorage(
    DRAFT_KEY,
    null
  );

  if (
    !stored ||
    typeof stored !== "object" ||
    Array.isArray(stored)
  ) {
    return normaliseDraft();
  }

  return normaliseDraft(stored);
};

// ============================================================
// HELPERS
// ============================================================

const generateListingId = () =>
  globalThis.crypto?.randomUUID?.() ||
  `listing-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;

const notifyMarketplace = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new Event("piper-marketplace-updated")
    );
  }
};

const applyDraftRules = (
  previous,
  fields
) => {
  const next = {
    ...previous,
    ...fields,
  };

  // --------------------------------------------------------
  // CATEGORY CHANGE
  // --------------------------------------------------------

  if (
    Object.prototype.hasOwnProperty.call(
      fields,
      "category"
    ) &&
    fields.category !== previous.category
  ) {
    next.itemType = fields.itemType ?? "";

    next.size = fields.size ?? "";
    next.brand = fields.brand ?? "";
    next.model = fields.model ?? "";

    next.audience = fields.audience ?? "";
    next.sizeType = fields.sizeType ?? "";
    next.sizeLabel = fields.sizeLabel ?? "";
  }

  // --------------------------------------------------------
  // SIZE SYSTEM CHANGE
  // --------------------------------------------------------

  if (
    Object.prototype.hasOwnProperty.call(
      fields,
      "sizeType"
    ) &&
    fields.sizeType !== previous.sizeType
  ) {
    next.size = fields.size ?? "";
    next.sizeLabel = fields.sizeLabel ?? "";
  }

  // --------------------------------------------------------
  // DONATION
  // --------------------------------------------------------

  if (next.listingType === "donation") {
    next.price = "";
    next.clubPrice = "";
  }

  // --------------------------------------------------------
  // CLUB REMOVAL
  // --------------------------------------------------------

  if (!next.clubId) {
    next.clubName = "";
    next.clubPrice = "";
    next.visibility = "public";
  }

  return next;
};

// ============================================================
// MARKETPLACE SLICE
// ============================================================

export const createMarketplaceSlice = (set, get) => ({

  // ==========================================================
  // STATE
  // ==========================================================

  marketplaceListings: loadListings(),

  marketplaceDraft: loadDraft(),

  marketplaceEditingId: null,

  marketplaceError: "",

  // ==========================================================
  // UPDATE DRAFT FIELD
  // ==========================================================

  updateMarketplaceDraft: (key, value) => {
    const next = applyDraftRules(
      get().marketplaceDraft,
      {
        [key]: value,
      }
    );

    set({
      marketplaceDraft: next,
      marketplaceError: "",
    });

    writeStorage(DRAFT_KEY, next);
  },

  // ==========================================================
  // UPDATE MULTIPLE FIELDS
  // ==========================================================

  updateMarketplaceDraftFields: (fields = {}) => {
    if (
      !fields ||
      typeof fields !== "object" ||
      Array.isArray(fields)
    ) {
      return;
    }

    const next = applyDraftRules(
      get().marketplaceDraft,
      fields
    );

    set({
      marketplaceDraft: next,
      marketplaceError: "",
    });

    writeStorage(DRAFT_KEY, next);
  },

  // ==========================================================
  // SELECT SPORT
  // ==========================================================

  selectMarketplaceSport: (sport) => {
    if (!sport) return;

    const previous =
      get().marketplaceDraft;

    const templateId =
      sport.templateId ||
      sport.id ||
      "";

    const next = {
      ...previous,

      templateId,
      sportName: sport.name || "",

      clubId: "",
      clubName: "",
      clubPrice: "",

      visibility: "public",
    };

    set({
      marketplaceDraft: next,
      marketplaceError: "",
    });

    writeStorage(DRAFT_KEY, next);
  },

  // ==========================================================
  // SELECT CLUB
  // ==========================================================

  selectMarketplaceClub: (club) => {
    const next = {
      ...get().marketplaceDraft,

      clubId: club?.id || "",
      clubName: club?.name || "",

      clubPrice: "",
      visibility: "public",
    };

    set({
      marketplaceDraft: next,
      marketplaceError: "",
    });

    writeStorage(DRAFT_KEY, next);
  },

  // ==========================================================
  // START NEW LISTING
  // ==========================================================

  startMarketplaceListing: () => {
    const draft = normaliseDraft();

    set({
      marketplaceDraft: draft,
      marketplaceEditingId: null,
      marketplaceError: "",
    });

    writeStorage(DRAFT_KEY, draft);
  },

  // ==========================================================
  // EDIT LISTING
  // ==========================================================

  editMarketplaceListing: (listingId) => {
    const listing = get().marketplaceListings.find(
      (item) =>
        String(item.id) === String(listingId)
    );

    if (!listing) {
      return false;
    }

    const draft = normaliseDraft(listing);

    set({
      marketplaceDraft: draft,
      marketplaceEditingId: listing.id,
      marketplaceError: "",
    });

    writeStorage(DRAFT_KEY, draft);

    return true;
  },

  // ==========================================================
  // SAVE DRAFT
  // ==========================================================

  saveMarketplaceDraft: (currentUserId) => {
    const draft = get().marketplaceDraft;

    const editingId =
      get().marketplaceEditingId;

    const listings =
      get().marketplaceListings;

    const existing = editingId
      ? listings.find(
          (item) =>
            String(item.id) === String(editingId)
        )
      : null;

    if (editingId && !existing) {
      set({
        marketplaceError:
          "The listing could not be found.",
      });

      return null;
    }

    if (
      existing &&
      existing.sellerId !== currentUserId
    ) {
      set({
        marketplaceError:
          "You can only edit your own listings.",
      });

      return null;
    }

    if (
      existing &&
      existing.status !== "draft"
    ) {
      set({
        marketplaceError:
          "Published listings cannot be saved as drafts.",
      });

      return null;
    }

    const now = new Date().toISOString();

    const {
      sportId: _legacySportId,
      ...draftValues
    } = draft;

    const item = {
      ...draftValues,

      id:
        existing?.id ||
        generateListingId(),

      sellerId: currentUserId,
      sellerType: "parent",

      status: "draft",

      title: String(
        draft.title || ""
      ).trim(),

      description: String(
        draft.description || ""
      ).trim(),

      createdAt:
        existing?.createdAt || now,

      updatedAt: now,
    };

    const next = existing
      ? listings.map((listing) =>
          listing.id === existing.id
            ? item
            : listing
        )
      : [item, ...listings];

    if (
      !writeStorage(MARKETPLACE_KEY, next)
    ) {
      set({
        marketplaceError:
          "Could not save the draft in this browser.",
      });

      return null;
    }

    set({
      marketplaceListings: next,
      marketplaceDraft: item,
      marketplaceEditingId: item.id,
      marketplaceError: "",
    });

    writeStorage(DRAFT_KEY, item);

    notifyMarketplace();

    return item;
  },

  // ==========================================================
  // CLEAR DRAFT
  // ==========================================================

  clearMarketplaceDraft: () => {
    set({
      marketplaceDraft: normaliseDraft(),
      marketplaceEditingId: null,
      marketplaceError: "",
    });

    removeStorage(DRAFT_KEY);
  },

  // ==========================================================
  // SET ERROR
  // ==========================================================

  setMarketplaceError: (message = "") => {
    set({
      marketplaceError: message,
    });
  },

  // ==========================================================
  // PUBLISH LISTING
  // ==========================================================

  saveMarketplaceListing: (currentUserId) => {
    const draft = get().marketplaceDraft;

    const editingId =
      get().marketplaceEditingId;

    const listings =
      get().marketplaceListings;

    const title = String(
      draft.title || ""
    ).trim();

    if (title.length < 3) {
      set({
        marketplaceError:
          "Enter an item title of at least three characters.",
      });

      return null;
    }

    if (
      !draft.templateId ||
      !draft.sportName
    ) {
      set({
        marketplaceError:
          "Please select a sport.",
      });

      return null;
    }

    if (!draft.category) {
      set({
        marketplaceError:
          "Please choose an item category.",
      });

      return null;
    }

    if (
      !String(draft.itemType || "").trim()
    ) {
      set({
        marketplaceError:
          "Please choose an item type.",
      });

      return null;
    }

    const isDonation =
      draft.listingType === "donation";

    const price = Number(draft.price);

    const clubPrice =
      draft.clubPrice === "" ||
      draft.clubPrice == null
        ? null
        : Number(draft.clubPrice);

    if (
      !isDonation &&
      (
        !String(draft.price).trim() ||
        !Number.isFinite(price) ||
        price <= 0 ||
        price > 100000
      )
    ) {
      set({
        marketplaceError:
          "Enter a valid sale price between £0.01 and £100,000.",
      });

      return null;
    }

    if (
      !isDonation &&
      clubPrice !== null &&
      (
        !Number.isFinite(clubPrice) ||
        clubPrice < 0 ||
        clubPrice > price
      )
    ) {
      set({
        marketplaceError:
          "Club price must be between £0 and the public price.",
      });

      return null;
    }

    if (
      draft.visibility === "club" &&
      !draft.clubId
    ) {
      set({
        marketplaceError:
          "Choose a club for club-only listings.",
      });

      return null;
    }

    if (
      !isDonation &&
      clubPrice !== null &&
      !draft.clubId
    ) {
      set({
        marketplaceError:
          "Choose a club to offer member pricing.",
      });

      return null;
    }

    // --------------------------------------------------------
    // EXISTING LISTING
    // --------------------------------------------------------

    const existing = editingId
      ? listings.find(
          (item) =>
            String(item.id) === String(editingId)
        )
      : null;

    if (editingId && !existing) {
      set({
        marketplaceError:
          "The listing could not be found.",
      });

      return null;
    }

    if (
      existing &&
      existing.sellerId !== currentUserId
    ) {
      set({
        marketplaceError:
          "You can only edit your own listings.",
      });

      return null;
    }

    // --------------------------------------------------------
    // BUILD LISTING
    // --------------------------------------------------------

    const now = new Date().toISOString();

    const {
      sportId: _legacySportId,
      ...draftValues
    } = draft;

    const item = {
      ...draftValues,

      id:
        existing?.id ||
        generateListingId(),

      sellerId: currentUserId,
      sellerType: "parent",

      title,

      description: String(
        draft.description || ""
      ).trim(),

      status: "active",

      price: isDonation
        ? 0
        : price,

      clubPrice: isDonation
        ? null
        : clubPrice,

      createdAt:
        existing?.createdAt || now,

      updatedAt: now,
    };

    // --------------------------------------------------------
    // SAVE
    // --------------------------------------------------------

    const next = existing
      ? listings.map((listing) =>
          listing.id === existing.id
            ? item
            : listing
        )
      : [item, ...listings];

    if (
      !writeStorage(MARKETPLACE_KEY, next)
    ) {
      set({
        marketplaceError:
          "Could not save the listing in this browser.",
      });

      return null;
    }

    set({
      marketplaceListings: next,
      marketplaceDraft: normaliseDraft(),
      marketplaceEditingId: null,
      marketplaceError: "",
    });

    removeStorage(DRAFT_KEY);

    notifyMarketplace();

    return item;
  },

  // ==========================================================
  // UPDATE LISTING STATUS
  // ==========================================================

  updateMarketplaceListingStatus: (
    listingId,
    status,
    currentUserId
  ) => {
    const allowedStatuses = [
      "active",
      "reserved",
      "sold",
    ];

    if (!allowedStatuses.includes(status)) {
      return false;
    }

    const listings =
      get().marketplaceListings;

    const existing = listings.find(
      (item) =>
        String(item.id) === String(listingId)
    );

    if (
      !existing ||
      existing.sellerId !== currentUserId ||
      existing.status === "draft"
    ) {
      return false;
    }

    const next = listings.map((item) =>
      String(item.id) === String(listingId)
        ? {
            ...item,
            status,
            updatedAt: new Date().toISOString(),
          }
        : item
    );

    if (
      !writeStorage(MARKETPLACE_KEY, next)
    ) {
      return false;
    }

    set({
      marketplaceListings: next,
    });

    notifyMarketplace();

    return true;
  },

  // ==========================================================
  // DELETE LISTING
  // ==========================================================

  deleteMarketplaceListing: (
    listingId,
    currentUserId
  ) => {
    const listings =
      get().marketplaceListings;

    const listing = listings.find(
      (item) =>
        String(item.id) === String(listingId)
    );

    if (
      !listing ||
      listing.sellerId !== currentUserId
    ) {
      return false;
    }

    const next = listings.filter(
      (item) =>
        String(item.id) !== String(listingId)
    );

    if (
      !writeStorage(MARKETPLACE_KEY, next)
    ) {
      return false;
    }

    set({
      marketplaceListings: next,
    });

    if (
      String(get().marketplaceEditingId) ===
      String(listingId)
    ) {
      get().clearMarketplaceDraft();
    }

    notifyMarketplace();

    return true;
  },

  // ==========================================================
  // REFRESH LISTINGS
  // ==========================================================

  refreshMarketplaceListings: () => {
    set({
      marketplaceListings: loadListings(),
    });
  },

  // ==========================================================
  // GET MY LISTINGS
  // ==========================================================

  getMyMarketplaceListings: (userId) =>
    get().marketplaceListings.filter(
      (listing) =>
        listing.sellerId === userId
    ),

  // ==========================================================
  // GET SAVED DRAFTS
  // ==========================================================

  getMarketplaceDrafts: (userId) =>
    get().marketplaceListings.filter(
      (listing) =>
        listing.sellerId === userId &&
        listing.status === "draft"
    ),

  // ==========================================================
  // GET ACTIVE LISTINGS
  // ==========================================================

  getActiveMarketplaceListings: () =>
    get().marketplaceListings.filter(
      (listing) =>
        listing.status === "active"
    ),

});