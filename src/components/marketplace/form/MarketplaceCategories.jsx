// ============================================================
// MARKETPLACE CATEGORY CONFIGURATION
// Piper Tracker
// ============================================================

export const MARKETPLACE_CATEGORIES = [
  {
    id: "Clothing",
    label: "Clothing",
    icon: "👕",
    description: "Leotards, uniforms and sportswear",
  },
  {
    id: "Footwear",
    label: "Footwear",
    icon: "👟",
    description: "Shoes, boots and trainers",
  },
  {
    id: "Equipment",
    label: "Equipment",
    icon: "🏅",
    description: "Sports equipment and training kit",
  },
  {
    id: "Accessories",
    label: "Accessories",
    icon: "🎒",
    description: "Bags, goggles and accessories",
  },
  {
    id: "Other",
    label: "Other",
    icon: "📦",
    description: "Something else",
  },
];

// ============================================================
// SPORT-SPECIFIC ITEM TYPES
// ============================================================

export const SPORT_ITEM_TYPES = {
  gymnastics: {
    Clothing: [
      "Leotard",
      "Unitard",
      "Training Shorts",
      "Training Top",
      "Competition Leotard",
    ],
    Footwear: [
      "Gymnastics Shoes",
      "Training Socks",
    ],
    Equipment: [
      "Training Mat",
      "Hand Grips",
      "Balance Equipment",
      "Training Blocks",
    ],
    Accessories: [
      "Gym Bag",
      "Wristbands",
      "Hair Accessories",
      "Grip Bag",
    ],
  },

  dancing: {
    Clothing: [
      "Dance Leotard",
      "Tutu",
      "Dance Skirt",
      "Dance Tights",
      "Dance Uniform",
    ],
    Footwear: [
      "Ballet Shoes",
      "Tap Shoes",
      "Jazz Shoes",
      "Dance Trainers",
    ],
    Equipment: [
      "Dance Mat",
      "Practice Equipment",
    ],
    Accessories: [
      "Dance Bag",
      "Hair Accessories",
      "Costume Accessories",
    ],
  },

  football: {
    Clothing: [
      "Football Shirt",
      "Football Shorts",
      "Training Kit",
      "Goalkeeper Kit",
      "Tracksuit",
    ],
    Footwear: [
      "Football Boots",
      "Astro Trainers",
      "Indoor Football Shoes",
    ],
    Equipment: [
      "Football",
      "Training Cones",
      "Goal",
      "Training Equipment",
    ],
    Accessories: [
      "Shin Pads",
      "Football Bag",
      "Goalkeeper Gloves",
      "Water Bottle",
    ],
  },

  swimming: {
    Clothing: [
      "Swimming Costume",
      "Swimming Trunks",
      "Rash Vest",
      "Wetsuit",
    ],
    Footwear: [
      "Pool Shoes",
      "Flip Flops",
    ],
    Equipment: [
      "Kickboard",
      "Pull Buoy",
      "Training Fins",
      "Swimming Float",
    ],
    Accessories: [
      "Swimming Goggles",
      "Swimming Cap",
      "Swim Bag",
      "Towel",
    ],
  },

  tennis: {
    Clothing: [
      "Tennis Shirt",
      "Tennis Shorts",
      "Tennis Skirt",
      "Tennis Dress",
    ],
    Footwear: [
      "Tennis Shoes",
    ],
    Equipment: [
      "Tennis Racket",
      "Tennis Balls",
      "Training Net",
    ],
    Accessories: [
      "Racket Bag",
      "Wristbands",
      "Grip Tape",
    ],
  },

  martial_arts: {
    Clothing: [
      "Martial Arts Uniform",
      "Training Top",
      "Training Trousers",
    ],
    Footwear: [
      "Martial Arts Shoes",
    ],
    Equipment: [
      "Training Pads",
      "Punch Bag",
      "Training Equipment",
    ],
    Accessories: [
      "Belt",
      "Protective Equipment",
      "Kit Bag",
    ],
  },
};

// ============================================================
// GENERAL FALLBACK TYPES
// ============================================================

export const GENERAL_ITEM_TYPES = {
  Clothing: [
    "Sports Top",
    "Sports Shorts",
    "Tracksuit",
    "Uniform",
    "Other Clothing",
  ],

  Footwear: [
    "Sports Shoes",
    "Trainers",
    "Boots",
    "Other Footwear",
  ],

  Equipment: [
    "Training Equipment",
    "Sports Equipment",
    "Practice Equipment",
    "Other Equipment",
  ],

  Accessories: [
    "Sports Bag",
    "Protective Equipment",
    "Water Bottle",
    "Other Accessory",
  ],

  Other: [
    "Other Item",
  ],
};

// ============================================================
// GET ITEM TYPES
// ============================================================

export const getMarketplaceItemTypes = (
  templateId,
  category
) => {
  if (!category) {
    return [];
  }

  const sportTypes =
    SPORT_ITEM_TYPES[templateId];

  if (
    sportTypes &&
    Array.isArray(sportTypes[category])
  ) {
    return sportTypes[category];
  }

  return GENERAL_ITEM_TYPES[category] || [];
};

// ============================================================
// SUGGEST LISTING TITLE
// ============================================================

export const suggestMarketplaceTitle = ({
  sportName = "",
  itemType = "",
}) => {
  if (!itemType) {
    return "";
  }

  const sport = String(sportName).trim();
  const type = String(itemType).trim();

  if (!sport) {
    return type;
  }

  if (
    type.toLowerCase().includes(
      sport.toLowerCase()
    )
  ) {
    return type;
  }

  return `${sport} ${type}`;
};