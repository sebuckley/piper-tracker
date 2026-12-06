export const swimmingTemplates = [
  {
    id: "swimming",
    name: "Swimming",
    classSessions: [],

    // ⭐ Levels
    levels: [
      { id: "swim_stage_1", value: 1, label: "Stage 1" },
      { id: "swim_stage_2", value: 2, label: "Stage 2" },
      { id: "swim_stage_3", value: 3, label: "Stage 3" },
      { id: "swim_stage_4", value: 4, label: "Stage 4" },
      { id: "swim_stage_5", value: 5, label: "Stage 5" },
      { id: "swim_stage_6", value: 6, label: "Stage 6" },
      { id: "swim_stage_7", value: 7, label: "Stage 7" },
      { id: "swim_bronze", value: 8, label: "Bronze" },
      { id: "swim_silver", value: 9, label: "Silver" },
      { id: "swim_gold", value: 10, label: "Gold" }
    ],

    colours: {
      primary: "#50a1f2",
      secondary: "#fff"
    },
    icon: "🏊",

    uiLabels: {
      learnToSwim: {
        routineName: "Sequence",
        routinePlural: "Sequences",
        categoryName: "Stage",
        categoryPlural: "Stages"
      },
      club: {
        routineName: "Stroke Set",
        routinePlural: "Stroke Sets",
        categoryName: "Stroke",
        categoryPlural: "Strokes"
      }
    },

    routineRules: {
      1: { min: 3, max: 5 },   // Stage 1
      2: { min: 3, max: 5 },   // Stage 2
      3: { min: 4, max: 6 },   // Stage 3
      4: { min: 4, max: 6 },   // Stage 4
      5: { min: 5, max: 8 },   // Stage 5
      6: { min: 6, max: 10 },  // Stage 6
      7: { min: 6, max: 10 },  // Stage 7
      8: { min: 6, max: 12 },  // Bronze
      9: { min: 6, max: 12 },  // Silver
      10: { min: 6, max: 12 }  // Gold
    },

    categories: [
      // ⭐ STAGE 1
      {
        id: "swim_stage1",
        name: "Stage 1",
        description: "Introduction to water confidence and basic movement.",
        routines: [],
        skills: [
          { id: "swim_confidence", name: "Water Confidence", level: 1, description: "Comfortable entering and exiting the water.", link: "" },
          { id: "swim_face_water", name: "Face in Water", level: 1, description: "Blowing bubbles and submerging face.", link: "" },
          { id: "swim_front_float", name: "Front Float", level: 1, description: "Supported front float position.", link: "" },
          { id: "swim_back_float", name: "Back Float", level: 1, description: "Supported back float position.", link: "" },
          { id: "swim_push_glide", name: "Push and Glide", level: 1, description: "Basic glide from poolside.", link: "" }
        ]
      },

      // ⭐ STAGE 2
      {
        id: "swim_stage2",
        name: "Stage 2",
        description: "Developing independent movement and floating.",
        routines: [],
        skills: [
          { id: "swim_independent_float", name: "Independent Float", level: 2, description: "Front and back float without support.", link: "" },
          { id: "swim_kick_practice", name: "Kick Practice", level: 2, description: "Basic flutter kick with support.", link: "" },
          { id: "swim_streamlined_glide", name: "Streamlined Glide", level: 2, description: "Push and glide with streamlined body.", link: "" },
          { id: "swim_rotation", name: "Rotation", level: 2, description: "Front-to-back and back-to-front rotation.", link: "" },
          { id: "swim_travel_5m", name: "Travel 5m", level: 2, description: "Move through water for 5 metres.", link: "" }
        ]
      },

      // ⭐ STAGE 3
      {
        id: "swim_stage3",
        name: "Stage 3",
        description: "Introducing basic stroke techniques.",
        routines: [],
        skills: [
          { id: "swim_fc_kick", name: "Front Crawl Kick", level: 3, description: "Flutter kick with board.", link: "" },
          { id: "swim_back_kick", name: "Backstroke Kick", level: 3, description: "Back kick with board.", link: "" },
          { id: "swim_arm_recovery", name: "Arm Recovery", level: 3, description: "Front crawl arm recovery over water.", link: "" },
          { id: "swim_body_position", name: "Body Position", level: 3, description: "Horizontal body alignment.", link: "" },
          { id: "swim_travel_10m", name: "Travel 10m", level: 3, description: "Swim 10 metres unaided.", link: "" }
        ]
      },

      // ⭐ STAGE 4
      {
        id: "swim_stage4",
        name: "Stage 4",
        description: "Developing all four strokes.",
        routines: [],
        skills: [
          { id: "swim_fc_arms", name: "Front Crawl Arms", level: 4, description: "Full front crawl arm cycle.", link: "" },
          { id: "swim_back_arms", name: "Backstroke Arms", level: 4, description: "Full backstroke arm cycle.", link: "" },
          { id: "swim_br_kick", name: "Breaststroke Kick", level: 4, description: "Basic whip kick.", link: "" },
          { id: "swim_bf_kick", name: "Butterfly Kick", level: 4, description: "Dolphin kick introduction.", link: "" },
          { id: "swim_travel_15m", name: "Travel 15m", level: 4, description: "Swim 15 metres in one stroke.", link: "" }
        ]
      },

      // ⭐ STAGE 5
      {
        id: "swim_stage5",
        name: "Stage 5",
        description: "Improving technique and breathing.",
        routines: [],
        skills: [
          { id: "swim_fc_breathing", name: "Front Crawl Breathing", level: 5, description: "Side breathing technique.", link: "" },
          { id: "swim_back_timing", name: "Backstroke Timing", level: 5, description: "Arm and kick coordination.", link: "" },
          { id: "swim_br_timing", name: "Breaststroke Timing", level: 5, description: "Pull-kick-glide sequence.", link: "" },
          { id: "swim_bf_rhythm", name: "Butterfly Rhythm", level: 5, description: "Kick-arm timing.", link: "" },
          { id: "swim_travel_25m", name: "Travel 25m", level: 5, description: "Swim 25 metres with good form.", link: "" },

          // ⭐ Additional Stage 5 skills
          { id: "swim_flat_scull_back", name: "Flat Scull on Back", level: 5, description: "Stationary sculling action on back.", link: "" },
          { id: "swim_feet_first_scull", name: "Feet First Scull 5m", level: 5, description: "Travel 5m using feet-first sculling.", link: "" },
          { id: "swim_partner_scull", name: "Partner Sculling Sequence", level: 5, description: "Scull and rotate with partner.", link: "" },
          { id: "swim_tread_30s", name: "Tread Water 30s", level: 5, description: "Tread water for 30 seconds.", link: "" },
          { id: "swim_three_jump_shapes", name: "Three Jump Shapes", level: 5, description: "Perform three safe jump shapes.", link: "" },
          { id: "swim_backstroke_10m", name: "Backstroke 10m", level: 5, description: "Swim 10m backstroke.", link: "" },
          { id: "swim_fc_10m", name: "Front Crawl 10m", level: 5, description: "Swim 10m front crawl.", link: "" },
          { id: "swim_br_10m", name: "Breaststroke 10m", level: 5, description: "Swim 10m breaststroke.", link: "" },
          { id: "swim_bf_10m", name: "Butterfly 10m", level: 5, description: "Swim 10m butterfly.", link: "" },
          { id: "swim_handstand", name: "Handstand Hold", level: 5, description: "Hold handstand for 3 seconds.", link: "" },
          { id: "swim_forward_somersault", name: "Forward Somersault", level: 5, description: "Controlled forward somersault.", link: "" },
          { id: "swim_get_help", name: "Get Help Action", level: 5, description: "Demonstrate safe signalling for help.", link: "" }
        ]
      },

      // ⭐ STAGE 6
      {
        id: "swim_stage6",
        name: "Stage 6",
        description: "Building stamina and efficiency.",
        routines: [],
        skills: [
          { id: "swim_fc_efficient", name: "Efficient Front Crawl", level: 6, description: "High elbow catch and streamlined breathing.", link: "" },
          { id: "swim_back_efficient", name: "Efficient Backstroke", level: 6, description: "Consistent rotation and arm recovery.", link: "" },
          { id: "swim_br_glide", name: "Breaststroke Glide", level: 6, description: "Extended glide phase.", link: "" },
          { id: "swim_bf_arms", name: "Butterfly Arms", level: 6, description: "Full arm cycle with rhythm.", link: "" },
          { id: "swim_travel_50m", name: "Travel 50m", level: 6, description: "Swim 50 metres continuously.", link: "" },

          // ⭐ Additional Stage 6 skills
          { id: "swim_exercise_prep", name: "Exercise Preparation", level: 6, description: "Explain two examples of preparing for exercise.", link: "" },
          { id: "swim_back_rotation_seq", name: "Backstroke Rotation Sequence", level: 6, description: "Sink, push off, glide, kick, rotate.", link: "" },
          { id: "swim_fc_rotation_seq", name: "Front Crawl Rotation Sequence", level: 6, description: "Sink, push off, glide, kick, rotate.", link: "" },
          { id: "swim_clothing_10m", name: "Swim 10m in Clothing", level: 6, description: "Swim 10m wearing light clothing.", link: "" },
          { id: "swim_fc_breath_pattern", name: "Front Crawl Breathing Pattern", level: 6, description: "Swim with at least six rhythmical breaths.", link: "" },
          { id: "swim_br_breath_pattern", name: "Breaststroke Breathing Pattern", level: 6, description: "Swim with at least six rhythmical breaths.", link: "" },
          { id: "swim_bf_breath_pattern", name: "Butterfly Breathing Pattern", level: 6, description: "Swim with at least three rhythmical breaths.", link: "" },
          { id: "swim_back_breath_pattern", name: "Backstroke Breathing Pattern", level: 6, description: "Swim with at least six regular breaths.", link: "" },
          { id: "swim_travel_25m", name: "Swim 25m", level: 6, description: "Swim 25m with consistent technique.", link: "" },
          { id: "swim_shout_signal", name: "Shout and Signal Rescue", level: 6, description: "Perform safe shout-and-signal rescue.", link: "" },
          { id: "swim_surface_dive", name: "Surface Dive", level: 6, description: "Controlled surface dive.", link: "" }
        ]
      },

      // ⭐ STAGE 7
      {
        id: "swim_stage7",
        name: "Stage 7",
        description: "Pre‑club swimming skills.",
        routines: [],
        skills: [
          { id: "swim_fc_100m", name: "Front Crawl 100m", level: 7, description: "Efficient long‑distance front crawl.", link: "" },
          { id: "swim_back_100m", name: "Backstroke 100m", level: 7, description: "Consistent long‑distance backstroke.", link: "" },
          { id: "swim_br_50m", name: "Breaststroke 50m", level: 7, description: "Strong breaststroke technique.", link: "" },
          { id: "swim_bf_25m", name: "Butterfly 25m", level: 7, description: "Controlled butterfly stroke.", link: "" },
          { id: "swim_water_safety", name: "Water Safety Skills", level: 7, description: "Treading water, safe entries, survival float.", link: "" },

          // ⭐ Additional Stage 7 skills
          { id: "swim_back_25m", name: "Backstroke 25m", level: 7, description: "Swim 25m backstroke.", link: "" },
          { id: "swim_fc_25m", name: "Front Crawl 25m", level: 7, description: "Swim 25m front crawl.", link: "" },
          { id: "swim_br_25m", name: "Breaststroke 25m", level: 7, description: "Swim 25m breaststroke.", link: "" },
          { id: "swim_bf_25m_extra", name: "Butterfly 25m", level: 7, description: "Swim 25m butterfly.", link: "" },
          { id: "swim_movement_1min", name: "Movement Sequence (1 minute)", level: 7, description: "One‑minute group sequence.", link: "" },
          { id: "swim_dive", name: "Sitting Dive or Dive", level: 7, description: "Perform safe dive entry.", link: "" },
          { id: "swim_50m_continuous", name: "Swim 50m Continuous", level: 7, description: "Swim 50m continuously.", link: "" },
          { id: "swim_100m_3strokes", name: "Swim 100m (3 Strokes)", level: 7, description: "Swim 100m using three strokes.", link: "" },
          { id: "swim_eggbeater_30s", name: "Eggbeater 30s", level: 7, description: "Eggbeater kick for 30 seconds.", link: "" },
          { id: "swim_obstacle_course", name: "Obstacle Course", level: 7, description: "Complete obstacle course.", link: "" }
        ]
      },

      // ⭐ AWARDS
      {
        id: "swim_awards",
        name: "Awards",
        description: "Bronze, Silver and Gold distance awards.",
        routines: [],
        skills: [
          { id: "swim_award_bronze", name: "Bronze Award", level: 8, description: "Demonstrate stamina and safe technique.", link: "" },
          { id: "swim_award_silver", name: "Silver Award", level: 9, description: "Improved distance and stroke control.", link: "" },
          { id: "swim_award_gold", name: "Gold Award", level: 10, description: "Advanced stamina and multi‑stroke proficiency.", link: "" }
        ]
      }
    ]
  }
];
