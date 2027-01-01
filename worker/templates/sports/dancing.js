export const dancingTemplates = [
  {
    id: "dancing",
    name: "Dancing",
    classSessions: [],

    // ⭐ Levels
    levels: [
      { id: "dancing_level_1", value: 1, label: "Beginner" },
      { id: "dancing_level_2", value: 2, label: "Intermediate" },
      { id: "dancing_level_3", value: 3, label: "Advanced" }
    ],

    // ⭐ Routine validation rules (NEW)
    routineRules: {
      1: { min: 4, max: 6 },   // Beginner
      2: { min: 6, max: 8 },   // Intermediate
      3: { min: 8, max: 10 },   // Advanced
      4: { min: 10, max: 14 }   // Elite
    },

    colours: {
      primary: "#FF4500",
      secondary: "#fff"
    },

    icon: "🧑‍🩰",
    
    uiLabels: {
      routineName: "Routine",
      routinePlural: "Routines",
      categoryName: "Style",
      categoryPlural: "Styles"
    },

    categories: [
      // ⭐ BALLET
      {
        id: "ballet",
        name: "Ballet",
        description: "",
        routines: [],
        skills: [
          // Beginner
          { id: "ballet_posture", name: "Posture", level: 1, description: "Basic alignment and balance.", link: "" },
          { id: "ballet_plie", name: "Plié", level: 1, description: "Bending of the knees while maintaining turnout.", link: "" },
          { id: "ballet_releve", name: "Relevé", level: 1, description: "Rise onto the balls of the feet with balance.", link: "" },
          { id: "ballet_tendu", name: "Tendu", level: 1, description: "Brush the foot along the floor to a pointed position.", link: "" },
          { id: "ballet_chasse", name: "Chassé", level: 1, description: "Sliding step where one foot chases the other.", link: "" },

          // Intermediate
          { id: "ballet_turns", name: "Turns", level: 2, description: "Spotting and rotational control.", link: "" },
          { id: "ballet_arabesque", name: "Arabesque", level: 2, description: "Balance with one leg extended behind the body.", link: "" },
          { id: "ballet_pirouette_prep", name: "Pirouette Prep", level: 2, description: "Preparation position for turning on one leg.", link: "" },
          { id: "ballet_jete", name: "Jeté", level: 2, description: "Leap from one foot to the other.", link: "" },

          // Advanced
          { id: "ballet_leaps", name: "Leaps", level: 3, description: "Power and extension in jumps.", link: "" },
          { id: "ballet_pirouette", name: "Pirouette", level: 3, description: "Full turn on one leg using spotting technique.", link: "" },
          { id: "ballet_grand_battement", name: "Grand Battement", level: 3, description: "High straight‑leg kick with control.", link: "" },
          { id: "ballet_adagio_sequence", name: "Adagio Sequence", level: 3, description: "Slow, controlled movements demonstrating balance.", link: "" }
        ]
      },

      // ⭐ TAP
      {
        id: "tap",
        name: "Tap",
        description: "",
        routines: [],
        skills: [
          // Beginner
          { id: "tap_posture", name: "Posture", level: 1, description: "Basic alignment and balance.", link: "" },
          { id: "tap_toe_tap", name: "Toe Tap", level: 1, description: "Tap the toe of the shoe on the floor.", link: "" },
          { id: "tap_heel_dig", name: "Heel Dig", level: 1, description: "Strike the heel into the floor.", link: "" },
          { id: "tap_shuffle", name: "Shuffle", level: 1, description: "Brush forward and backward with the ball of the foot.", link: "" },
          { id: "tap_ball_change", name: "Ball Change", level: 1, description: "Quick weight transfer between feet.", link: "" },

          // Intermediate
          { id: "tap_turns", name: "Turns", level: 2, description: "Spotting and rotational control.", link: "" },
          { id: "tap_flap", name: "Flap", level: 2, description: "Brush forward and step onto the ball of the foot.", link: "" },
          { id: "tap_cramp_roll", name: "Cramp Roll", level: 2, description: "Heel‑toe sequence creating a rolling sound.", link: "" },
          { id: "tap_time_step", name: "Time Step", level: 2, description: "Foundational tap rhythm repeated in counts.", link: "" },

          // Advanced
          { id: "tap_leaps", name: "Leaps", level: 3, description: "Power and extension in jumps.", link: "" },
          { id: "tap_pullback", name: "Pullback", level: 3, description: "Jump backward while brushing both feet.", link: "" },
          { id: "tap_wings", name: "Wings", level: 3, description: "Outward brush and return while jumping.", link: "" },
          { id: "tap_advanced_time_step", name: "Advanced Time Step", level: 3, description: "Complex rhythmic variation of the basic time step.", link: "" }
        ]
      },

      // ⭐ MODERN / CONTEMPORARY
      {
        id: "modern",
        name: "Modern",
        description: "",
        routines: [],
        skills: [
          // Beginner
          { id: "modern_posture", name: "Posture", level: 1, description: "Basic alignment and balance.", link: "" },
          { id: "modern_contract_release", name: "Contract and Release", level: 1, description: "Controlled tightening and expansion of the torso.", link: "" },
          { id: "modern_spiral_roll", name: "Spiral Roll", level: 1, description: "Rolling movement initiated from the spine.", link: "" },
          { id: "modern_floor_slide", name: "Floor Slide", level: 1, description: "Smooth travelling movement across the floor.", link: "" },

          // Intermediate
          { id: "modern_turns", name: "Turns", level: 2, description: "Spotting and rotational control.", link: "" },
          { id: "modern_suspension", name: "Suspension", level: 2, description: "Movement held at the peak before release.", link: "" },
          { id: "modern_fall_recovery", name: "Fall and Recovery", level: 2, description: "Controlled descent and return to standing.", link: "" },
          { id: "modern_improvisation_task", name: "Improvisation Task", level: 2, description: "Creative movement exploration using prompts.", link: "" },

          // Advanced
          { id: "modern_leaps", name: "Leaps", level: 3, description: "Power and extension in jumps.", link: "" },
          { id: "modern_leap_curve", name: "Leap with Curve", level: 3, description: "Modern leap with curved torso line.", link: "" },
          { id: "modern_floorwork_sequence", name: "Floorwork Sequence", level: 3, description: "Linked movements performed on the floor.", link: "" },
          { id: "modern_release_phrase", name: "Release Technique Phrase", level: 3, description: "Phrase using momentum and breath to initiate movement.", link: "" }
        ]
      }
    ]
  }
];
