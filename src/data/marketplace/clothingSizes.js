// ============================================================
// PIPER TRACKER - MARKETPLACE SIZING DATA
// ============================================================

// These are selectable label values, not international
// size conversions. The seller records the garment label.

const range = (start, end, step = 1) => {
  const values = [];

  for (let value = start; value <= end; value += step) {
    values.push(String(Number(value.toFixed(2))));
  }

  return values;
};

// ============================================================
// CLOTHING SIZES
// ============================================================

export const AGE_SIZES = [
  "0-3 months",
  "3-6 months",
  "6-9 months",
  "9-12 months",
  "12-18 months",
  "18-24 months",
  ...Array.from(
    { length: 15 },
    (_, index) => `${index + 2}-${index + 3}`
  ),
];

export const LETTER_SIZES = [
  "3XS",
  "2XS",
  "XXS",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "XXXL",
  "4XL",
  "5XL",
];

export const UK_CLOTHING_SIZES = range(4, 30, 2);

export const US_CLOTHING_SIZES = range(0, 26, 2);

export const EU_CLOTHING_SIZES = range(30, 60, 2);

export const AU_CLOTHING_SIZES = range(4, 30, 2);

export const IT_CLOTHING_SIZES = range(36, 62, 2);

export const JP_CLOTHING_SIZES = [
  "3",
  "5",
  "7",
  "9",
  "11",
  "13",
  "15",
  "17",
  "19",
  "21",
  "23",
  "25",
];

// ============================================================
// FOOTWEAR SIZES
// ============================================================

export const UK_CHILD_SHOE_SIZES = range(3, 13.5, 0.5);

export const UK_ADULT_SHOE_SIZES = range(1, 14, 0.5);

export const US_CHILD_SHOE_SIZES = [
  ...range(3, 13.5, 0.5).map((size) => `${size}C`),
  ...range(1, 7, 0.5).map((size) => `${size}Y`),
];

export const US_ADULT_SHOE_SIZES = range(4, 16, 0.5);

export const EU_SHOE_SIZES = range(18, 53);

export const AU_SHOE_SIZES = range(1, 14, 0.5);

export const JP_SHOE_SIZES = range(12, 32, 0.5);

// ============================================================
// SIZE SYSTEM DEFINITIONS
// ============================================================

export const MARKETPLACE_SIZE_SYSTEMS = {
  clothing: [
    {
      id: "age",
      label: "Kids sizes",
      prefix: "Age",
      options: AGE_SIZES,
    },
    {
      id: "uk-clothing",
      label: "UK Adult",
      prefix: "UK",
      options: UK_CLOTHING_SIZES,
    },
    {
      id: "us-clothing",
      label: "US Adult",
      prefix: "US",
      options: US_CLOTHING_SIZES,
    },
    {
      id: "eu-clothing",
      label: "EU Adult",
      prefix: "EU",
      options: EU_CLOTHING_SIZES,
    },
    {
      id: "au-clothing",
      label: "Australia Adult",
      prefix: "AU",
      options: AU_CLOTHING_SIZES,
    },
    {
      id: "it-clothing",
      label: "Italy Adult",
      prefix: "IT",
      options: IT_CLOTHING_SIZES,
    },
    {
      id: "jp-clothing",
      label: "Japan Adult",
      prefix: "JP",
      options: JP_CLOTHING_SIZES,
    },
    {
      id: "letter",
      label: "XS / S / M / L / XL",
      prefix: "",
      options: LETTER_SIZES,
    },
    {
      id: "custom",
      label: "Other",
      prefix: "",
      options: [],
    },
  ],

  footwear: [
    {
      id: "uk-child",
      label: "UK Child",
      prefix: "UK Child",
      options: UK_CHILD_SHOE_SIZES,
    },
    {
      id: "uk-adult",
      label: "UK Adult",
      prefix: "UK",
      options: UK_ADULT_SHOE_SIZES,
    },
    {
      id: "us-child",
      label: "US Child",
      prefix: "US Child",
      options: US_CHILD_SHOE_SIZES,
    },
    {
      id: "us-adult",
      label: "US Adult",
      prefix: "US",
      options: US_ADULT_SHOE_SIZES,
    },
    {
      id: "eu",
      label: "EU",
      prefix: "EU",
      options: EU_SHOE_SIZES,
    },
    {
      id: "au-footwear",
      label: "Australia",
      prefix: "AU",
      options: AU_SHOE_SIZES,
    },
    {
      id: "jp-footwear",
      label: "Japan (cm)",
      prefix: "JP",
      options: JP_SHOE_SIZES,
    },
    {
      id: "custom",
      label: "Other",
      prefix: "",
      options: [],
    },
  ],
};

// ============================================================
// HELPERS
// ============================================================

export const getMarketplaceSizeSystems = (category) => {
  if (category === "Clothing") {
    return MARKETPLACE_SIZE_SYSTEMS.clothing;
  }

  if (category === "Footwear") {
    return MARKETPLACE_SIZE_SYSTEMS.footwear;
  }

  return [];
};

export const getMarketplaceSizeOptions = (sizeType) => {
  const systems = [
    ...MARKETPLACE_SIZE_SYSTEMS.clothing,
    ...MARKETPLACE_SIZE_SYSTEMS.footwear,
  ];

  const system = systems.find(
    (item) => item.id === sizeType
  );

  return system?.options || [];
};

export const formatMarketplaceSize = (
  sizeType,
  value
) => {
  const size = String(value ?? "").trim();

  if (!size) return "";

  if (sizeType === "age") {
    return size.includes("months")
      ? size
      : `Age ${size.replace("-", "–")}`;
  }

  const systems = [
    ...MARKETPLACE_SIZE_SYSTEMS.clothing,
    ...MARKETPLACE_SIZE_SYSTEMS.footwear,
  ];

  const system = systems.find(
    (item) => item.id === sizeType
  );

  if (!system?.prefix) {
    return size;
  }

  return `${system.prefix} ${size}`;
};