/* =========================================================
   PIPER TRACKER
   PREDEFINED CHORE TEMPLATES

   These are suggestions only.
   Parents can customise every field when creating a chore.
========================================================= */

export const CHORE_CATEGORIES = [
  {
    id: "bedroom",
    name: "Bedroom & Personal Space",
    icon: "🛏️",
  },
  {
    id: "personal",
    name: "Personal Care",
    icon: "🪥",
  },
  {
    id: "home",
    name: "Helping Around the Home",
    icon: "🏠",
  },
  {
    id: "kitchen",
    name: "Kitchen & Mealtimes",
    icon: "🍽️",
  },
  {
    id: "school",
    name: "School & Learning",
    icon: "📚",
  },
  {
    id: "pets",
    name: "Pet Care",
    icon: "🐶",
  },
  {
    id: "outdoor",
    name: "Garden & Outdoors",
    icon: "🌱",
  },
  {
    id: "family",
    name: "Family Responsibilities",
    icon: "❤️",
  },
];

export const CHORE_TEMPLATES = [

  /* =========================================================
     BEDROOM & PERSONAL SPACE
  ========================================================= */

  {
    id: "make-bed",
    category: "bedroom",
    title: "Make Bed",
    description: "Make your bed neatly in the morning.",
    icon: "🛏️",
    frequency: "daily",
    days: [],
  },
  {
    id: "tidy-bedroom",
    category: "bedroom",
    title: "Tidy Bedroom",
    description: "Put toys, clothes and belongings away.",
    icon: "🧹",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "put-toys-away",
    category: "bedroom",
    title: "Put Toys Away",
    description: "Return toys to their proper places.",
    icon: "🧸",
    frequency: "daily",
    days: [],
  },
  {
    id: "put-dirty-clothes-away",
    category: "bedroom",
    title: "Put Dirty Clothes in Laundry",
    description: "Put worn clothes into the laundry basket.",
    icon: "👕",
    frequency: "daily",
    days: [],
  },
  {
    id: "organise-wardrobe",
    category: "bedroom",
    title: "Organise Wardrobe",
    description: "Fold and organise clothes neatly.",
    icon: "👚",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "change-bedding",
    category: "bedroom",
    title: "Change Bedding",
    description: "Help remove and replace bed sheets.",
    icon: "🛌",
    frequency: "weekly",
    days: [6],
  },

  /* =========================================================
     PERSONAL CARE
  ========================================================= */

  {
    id: "brush-teeth",
    category: "personal",
    title: "Brush Teeth",
    description: "Brush your teeth properly.",
    icon: "🪥",
    frequency: "daily",
    days: [],
  },
  {
    id: "get-dressed",
    category: "personal",
    title: "Get Dressed",
    description: "Get dressed ready for the day.",
    icon: "👕",
    frequency: "daily",
    days: [],
  },
  {
    id: "wash-face",
    category: "personal",
    title: "Wash Face",
    description: "Wash your face as part of your routine.",
    icon: "🧼",
    frequency: "daily",
    days: [],
  },
  {
    id: "brush-hair",
    category: "personal",
    title: "Brush Hair",
    description: "Brush or comb your hair.",
    icon: "💇",
    frequency: "daily",
    days: [],
  },
  {
    id: "put-pyjamas-away",
    category: "personal",
    title: "Put Pyjamas Away",
    description: "Fold and put away your pyjamas.",
    icon: "👚",
    frequency: "daily",
    days: [],
  },
  {
    id: "bedtime-routine",
    category: "personal",
    title: "Complete Bedtime Routine",
    description: "Get ready for bed and organise your things.",
    icon: "🌙",
    frequency: "daily",
    days: [],
  },

  /* =========================================================
     HELPING AROUND THE HOME
  ========================================================= */

  {
    id: "dust-furniture",
    category: "home",
    title: "Dust Furniture",
    description: "Dust shelves and furniture.",
    icon: "🧽",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "vacuum-room",
    category: "home",
    title: "Vacuum Room",
    description: "Vacuum the floor in an assigned room.",
    icon: "🧹",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "put-laundry-away",
    category: "home",
    title: "Put Laundry Away",
    description: "Put clean clothes into drawers or wardrobes.",
    icon: "🧺",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "sort-laundry",
    category: "home",
    title: "Sort Laundry",
    description: "Help separate clothes ready for washing.",
    icon: "🧺",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "tidy-living-room",
    category: "home",
    title: "Tidy Living Room",
    description: "Put away items and tidy the living room.",
    icon: "🛋️",
    frequency: "daily",
    days: [],
  },
  {
    id: "empty-small-bin",
    category: "home",
    title: "Empty Small Bin",
    description: "Empty a small household bin.",
    icon: "🗑️",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "help-clean-bathroom",
    category: "home",
    title: "Help Clean Bathroom",
    description: "Help tidy and clean bathroom surfaces.",
    icon: "🧽",
    frequency: "weekly",
    days: [6],
  },

  /* =========================================================
     KITCHEN & MEALTIMES
  ========================================================= */

  {
    id: "set-table",
    category: "kitchen",
    title: "Set the Table",
    description: "Put plates, cutlery and cups on the table.",
    icon: "🍽️",
    frequency: "daily",
    days: [],
  },
  {
    id: "clear-table",
    category: "kitchen",
    title: "Clear the Table",
    description: "Help clear dishes after eating.",
    icon: "🍽️",
    frequency: "daily",
    days: [],
  },
  {
    id: "load-dishwasher",
    category: "kitchen",
    title: "Load Dishwasher",
    description: "Help place suitable dishes into the dishwasher.",
    icon: "🍽️",
    frequency: "daily",
    days: [],
  },
  {
    id: "unload-dishwasher",
    category: "kitchen",
    title: "Unload Dishwasher",
    description: "Put clean dishes away safely.",
    icon: "🍽️",
    frequency: "daily",
    days: [],
  },
  {
    id: "help-prepare-dinner",
    category: "kitchen",
    title: "Help Prepare Dinner",
    description: "Help with suitable meal preparation tasks.",
    icon: "🥕",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "prepare-lunchbox",
    category: "kitchen",
    title: "Prepare Lunchbox",
    description: "Help prepare your lunchbox for school.",
    icon: "🥪",
    frequency: "weekly",
    days: [0, 1, 2, 3, 4],
  },
  {
    id: "wipe-table",
    category: "kitchen",
    title: "Wipe the Table",
    description: "Wipe the table after meals.",
    icon: "🧽",
    frequency: "daily",
    days: [],
  },

  /* =========================================================
     SCHOOL & LEARNING
  ========================================================= */

  {
    id: "pack-school-bag",
    category: "school",
    title: "Pack School Bag",
    description: "Make sure everything needed for school is packed.",
    icon: "🎒",
    frequency: "weekly",
    days: [0, 1, 2, 3, 4],
  },
  {
    id: "complete-homework",
    category: "school",
    title: "Complete Homework",
    description: "Finish assigned homework.",
    icon: "📚",
    frequency: "weekly",
    days: [1, 2, 3, 4],
  },
  {
    id: "read-book",
    category: "school",
    title: "Read a Book",
    description: "Spend time reading.",
    icon: "📖",
    frequency: "daily",
    days: [],
  },
  {
    id: "practise-spellings",
    category: "school",
    title: "Practise Spellings",
    description: "Practise weekly spelling words.",
    icon: "✏️",
    frequency: "weekly",
    days: [1, 2, 3, 4],
  },
  {
    id: "practise-maths",
    category: "school",
    title: "Practise Maths",
    description: "Complete a short maths activity.",
    icon: "🔢",
    frequency: "weekly",
    days: [1, 3, 5],
  },
  {
    id: "organise-school-uniform",
    category: "school",
    title: "Prepare School Uniform",
    description: "Get school clothes ready for the next day.",
    icon: "👕",
    frequency: "weekly",
    days: [0, 1, 2, 3, 4],
  },

  /* =========================================================
     PET CARE
  ========================================================= */

  {
    id: "feed-pet",
    category: "pets",
    title: "Feed Pet",
    description: "Help feed the family pet.",
    icon: "🐶",
    frequency: "daily",
    days: [],
  },
  {
    id: "refill-pet-water",
    category: "pets",
    title: "Refill Pet Water",
    description: "Check and refill the pet's water bowl.",
    icon: "💧",
    frequency: "daily",
    days: [],
  },
  {
    id: "brush-pet",
    category: "pets",
    title: "Brush Pet",
    description: "Help groom the family pet.",
    icon: "🐱",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "walk-dog",
    category: "pets",
    title: "Walk the Dog",
    description: "Help take the dog for a walk.",
    icon: "🐕",
    frequency: "daily",
    days: [],
  },
  {
    id: "clean-pet-area",
    category: "pets",
    title: "Clean Pet Area",
    description: "Help keep the pet's living area tidy.",
    icon: "🐾",
    frequency: "weekly",
    days: [6],
  },

  /* =========================================================
     GARDEN & OUTDOORS
  ========================================================= */

  {
    id: "water-plants",
    category: "outdoor",
    title: "Water Plants",
    description: "Water indoor or outdoor plants.",
    icon: "🌱",
    frequency: "weekly",
    days: [2, 6],
  },
  {
    id: "help-gardening",
    category: "outdoor",
    title: "Help With Gardening",
    description: "Help with suitable gardening tasks.",
    icon: "🌻",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "sweep-patio",
    category: "outdoor",
    title: "Sweep Patio",
    description: "Sweep leaves and dirt from the patio.",
    icon: "🧹",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "wash-car",
    category: "outdoor",
    title: "Help Wash Car",
    description: "Help wash and clean the family car.",
    icon: "🚗",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "tidy-outdoor-toys",
    category: "outdoor",
    title: "Tidy Outdoor Toys",
    description: "Put outdoor toys and equipment away.",
    icon: "⚽",
    frequency: "daily",
    days: [],
  },

  /* =========================================================
     FAMILY RESPONSIBILITIES
  ========================================================= */

  {
    id: "help-younger-sibling",
    category: "family",
    title: "Help a Younger Sibling",
    description: "Help with a suitable family activity.",
    icon: "❤️",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "help-shopping",
    category: "family",
    title: "Help Put Shopping Away",
    description: "Help put groceries in their correct places.",
    icon: "🛒",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "prepare-sports-kit",
    category: "family",
    title: "Prepare Sports Kit",
    description: "Pack the equipment needed for activities.",
    icon: "⚽",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "help-family-member",
    category: "family",
    title: "Help a Family Member",
    description: "Complete a helpful task for someone in the family.",
    icon: "🤝",
    frequency: "weekly",
    days: [6],
  },
  {
    id: "organise-shoes",
    category: "family",
    title: "Organise Shoes",
    description: "Put shoes neatly in their proper place.",
    icon: "👟",
    frequency: "daily",
    days: [],
  },

];

/* =========================================================
   HELPERS
========================================================= */

export const getChoreTemplate = (templateId) =>
  CHORE_TEMPLATES.find(
    (template) => template.id === templateId
  ) || null;

export const getChoreTemplatesByCategory = (categoryId) =>
  CHORE_TEMPLATES.filter(
    (template) => template.category === categoryId
  );

export const searchChoreTemplates = (query = "") => {
  const search = query.trim().toLowerCase();

  if (!search) return CHORE_TEMPLATES;

  return CHORE_TEMPLATES.filter(
    (template) =>
      template.title.toLowerCase().includes(search) ||
      template.description.toLowerCase().includes(search)
  );
};

/* =========================================================
   CONVERT TEMPLATE TO CHORE FORM DATA

   The parent can still change all values before saving.
========================================================= */

export const choreTemplateToForm = (template) => ({
  title: template.title,
  description: template.description,
  icon: template.icon,
  frequency: template.frequency,
  days: [...(template.days || [])],
  dueDate: "",
  approvalRequired: false,
  rewardType: "none",
  rewardAmount: "",
});