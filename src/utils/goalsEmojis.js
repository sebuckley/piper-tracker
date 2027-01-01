export const DEFAULT_SAVINGS_GOAL_EMOJI = "🎯";

export const resolveSavingsGoalEmoji = (emoji) =>
  emoji && emoji.trim()
    ? emoji
    : DEFAULT_SAVINGS_GOAL_EMOJI;

const RAW = [
  // GENERAL SAVINGS
  ["🎯", "goal target savings achievement"],
  ["💰", "money savings cash fund"],
  ["💷", "pounds money cash savings"],
  ["🪙", "coins pocket money saving"],
  ["🏦", "bank account savings deposit"],
  ["🐷", "piggy bank saving pocket money"],
  ["💎", "valuable luxury special purchase"],
  ["⭐", "wish dream goal reward"],
  ["🏆", "achievement milestone success"],

  // HOLIDAYS & TRAVEL
  ["✈️", "holiday vacation flight travel abroad"],
  ["🏖️", "beach holiday seaside summer"],
  ["🌴", "tropical holiday sunshine palm"],
  ["🏝️", "island holiday tropical"],
  ["🛳️", "cruise ship holiday travel"],
  ["🚢", "boat ship sailing holiday"],
  ["🏨", "hotel holiday accommodation"],
  ["🏕️", "camping tent outdoor adventure"],
  ["🎢", "theme park rollercoaster disneyworld"],
  ["🎡", "fairground theme park rides"],
  ["🏰", "disney castle theme park princess"],
  ["🗺️", "adventure trip travel exploration"],
  ["🧳", "suitcase luggage holiday travel"],
  ["🚆", "train journey travel"],
  ["🚗", "car road trip travel"],

  // TOYS & GAMES
  ["🧸", "teddy bear toy cuddly"],
  ["🪆", "doll toy collection"],
  ["🧩", "puzzle game toy"],
  ["🎲", "board game family game"],
  ["🎮", "gaming console video games"],
  ["🕹️", "arcade gaming controller"],
  ["🚂", "toy train railway"],
  ["🚀", "rocket space toy"],
  ["🤖", "robot toy technology"],
  ["🪁", "kite outdoor toy"],
  ["🛴", "scooter outdoor toy"],
  ["🚲", "bike bicycle cycling"],
  ["🛹", "skateboard skating"],

  // TECHNOLOGY
  ["📱", "phone mobile smartphone"],
  ["💻", "laptop computer technology"],
  ["🖥️", "desktop computer pc"],
  ["⌚", "watch smartwatch"],
  ["🎧", "headphones music technology"],
  ["📷", "camera photography"],
  ["📸", "camera photos memories"],
  ["📺", "television tv screen"],
  ["🔊", "speaker music audio"],

  // SPORTS & ACTIVITIES
  ["⚽", "football ball sport"],
  ["🏀", "basketball sport"],
  ["🎾", "tennis racket sport"],
  ["🏊", "swimming lessons pool"],
  ["🤸", "gymnastics activity training"],
  ["💃", "dance dancing lessons"],
  ["🩰", "ballet dance shoes"],
  ["🥋", "martial arts karate"],
  ["⛸️", "ice skating skates"],
  ["🏅", "medal competition sport"],
  ["🏆", "trophy competition achievement"],

  // EXPERIENCES & EVENTS
  ["🎟️", "tickets event experience show"],
  ["🎭", "theatre show performance"],
  ["🎬", "cinema movie film"],
  ["🎤", "concert singing music"],
  ["🎵", "music concert lessons"],
  ["🎪", "circus entertainment"],
  ["🎉", "party celebration birthday"],
  ["🎂", "birthday party cake"],
  ["🎁", "gift present surprise"],
  ["🎄", "christmas gifts festive"],
  ["🎃", "halloween event"],
  ["🐣", "easter gifts spring"],

  // CLOTHING & ACCESSORIES
  ["👗", "dress clothes outfit"],
  ["👟", "trainers shoes footwear"],
  ["👕", "clothes shirt fashion"],
  ["🧥", "coat jacket clothing"],
  ["👜", "handbag bag accessory"],
  ["🎒", "backpack school bag"],
  ["👑", "crown princess costume"],
  ["💍", "ring jewellery accessory"],
  ["⌚", "watch accessory"],

  // EDUCATION & HOBBIES
  ["📚", "books reading collection"],
  ["📖", "book reading story"],
  ["🎓", "education university college"],
  ["🏫", "school education"],
  ["🎨", "art painting supplies"],
  ["🖌️", "painting brushes art"],
  ["🎹", "piano keyboard music"],
  ["🎸", "guitar music instrument"],
  ["🎻", "violin instrument music"],
  ["🧪", "science experiment kit"],
  ["🔭", "telescope astronomy space"],

  // HOME & BIG PURCHASES
  ["🏠", "house home property"],
  ["🛏️", "bed bedroom furniture"],
  ["🛋️", "sofa furniture room"],
  ["🪑", "chair desk furniture"],
  ["🚘", "car vehicle purchase"],
  ["🏍️", "motorbike motorcycle"],
  ["🐶", "dog puppy pet"],
  ["🐱", "cat kitten pet"],
  ["🐹", "hamster small pet"],
  ["🐠", "fish aquarium pet"],

  // TREATS & SMALL REWARDS
  ["🍦", "ice cream treat"],
  ["🍕", "pizza takeaway meal"],
  ["🍔", "burger takeaway food"],
  ["🍫", "chocolate sweets treat"],
  ["🍬", "sweets candy treat"],
  ["🛍️", "shopping spending trip"],
  ["🧁", "cupcake bakery treat"],
  ["🎈", "balloon celebration treat"],

  // SPECIAL & PERSONAL
  ["❤️", "love special family"],
  ["💜", "special piper tracker"],
  ["🌈", "dream wish special"],
  ["✨", "magic dream wish"],
  ["🌟", "star special achievement"],
];

export const SAVINGS_GOAL_EMOJIS = RAW.map(
  ([emoji, keywords]) => ({
    emoji,
    keywords,
  })
);

export const searchSavingsGoalEmojis = (term) => {
  const t = (term || "")
    .trim()
    .toLowerCase();

  if (!t) {
    return SAVINGS_GOAL_EMOJIS;
  }

  return SAVINGS_GOAL_EMOJIS.filter(
    (e) =>
      e.keywords.includes(t) ||
      e.keywords
        .split(" ")
        .some((w) => w.startsWith(t))
  );
};