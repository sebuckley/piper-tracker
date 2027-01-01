import {
  getMarketplaceSizeSystems,
} from "../../../data/marketplace/clothingSizes";

// ============================================================
// MARKETPLACE ITEM SIZING CONFIGURATION
// ============================================================

// Optional item-specific preferences.
// These control ordering, not hard restrictions.

const ITEM_SIZE_PREFERENCES = {
  leotard: [
    "age",
    "uk-clothing",
    "letter",
  ],

  "competition leotard": [
    "age",
    "uk-clothing",
    "letter",
  ],

  unitard: [
    "age",
    "uk-clothing",
    "letter",
  ],

  "dance leotard": [
    "age",
    "uk-clothing",
    "letter",
  ],

  "football shirt": [
    "age",
    "letter",
    "uk-clothing",
  ],

  "football shorts": [
    "age",
    "letter",
    "uk-clothing",
  ],

  "swimming costume": [
    "age",
    "uk-clothing",
    "letter",
  ],

  "swimming trunks": [
    "age",
    "letter",
    "uk-clothing",
  ],

  "ballet shoes": [
    "uk-child",
    "uk-adult",
    "eu",
  ],

  "tap shoes": [
    "uk-child",
    "uk-adult",
    "eu",
  ],

  "football boots": [
    "uk-child",
    "uk-adult",
    "eu",
  ],

  "astro trainers": [
    "uk-child",
    "uk-adult",
    "eu",
  ],
};

// ============================================================
// GET ITEM SIZE SYSTEMS
// ============================================================

export const getItemSizeSystems = (
  category,
  itemType
) => {
  const available = getMarketplaceSizeSystems(category);

  if (!available.length) {
    return [];
  }

  const key = String(itemType || "")
    .trim()
    .toLowerCase();

  const preferred = ITEM_SIZE_PREFERENCES[key] || [];

  const availableIds = available.map(
    (system) => system.id
  );

  const preferredIds = preferred.filter(
    (id) => availableIds.includes(id)
  );

  const remainingIds = availableIds.filter(
    (id) =>
      !preferredIds.includes(id) &&
      id !== "custom"
  );

  return [
    ...preferredIds,
    ...remainingIds,
    "custom",
  ];
};