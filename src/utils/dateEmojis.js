export const DEFAULT_DATE_EMOJI = "📅";

export const resolveDateEmoji = (emoji) =>
  emoji && emoji.trim()
    ? emoji
    : DEFAULT_DATE_EMOJI;

const RAW = [
  ["📅", "calendar date event reminder day"],
  ["🎂", "birthday cake birthday party"],
  ["🎁", "birthday gift present"],
  ["👨‍👩‍👧", "family family-time relatives"],
  ["❤️", "anniversary love relationship wedding"],
  ["💍", "engagement wedding marriage"],
  ["👶", "baby child milestone"],
  ["🏫", "school education term"],
  ["🎓", "graduation education achievement"],
  ["📚", "exam revision study school"],

  ["✈️", "holiday travel vacation trip flight"],
  ["🏖️", "beach holiday seaside"],
  ["🛳️", "cruise ship holiday vacation"],
  ["🏕️", "camping outdoors holiday"],
  ["🚗", "road trip drive journey"],
  ["🚆", "train travel journey"],
  ["🗺️", "adventure exploration trip"],

  ["🎭", "theatre show panto drama"],
  ["🎬", "movie cinema film"],
  ["🎵", "concert music performance"],
  ["🎤", "gig concert singing"],
  ["🎪", "circus show"],
  ["⚽", "football match sport"],
  ["🏆", "competition final tournament"],

  ["🎄", "christmas xmas holiday"],
  ["🎃", "halloween spooky"],
  ["🐣", "easter spring"],
  ["🎆", "new year fireworks bonfire"],
  ["🇬🇧", "bank holiday national holiday"],
  ["🎉", "celebration party event"],

  ["🍕", "meal dinner takeaway"],
  ["🍽️", "meal restaurant food"],
  ["🍔", "burger takeaway"],
  ["🍦", "ice cream treat"],
  ["🎂", "birthday meal celebration"],

  ["🤸", "gymnastics activity club"],
  ["💃", "dance activity class"],
  ["🎾", "tennis activity sport"],
  ["🏊", "swimming activity lesson"],
  ["🎹", "piano lesson music"],
  ["🎨", "art craft activity"],

  ["🏥", "appointment doctor hospital"],
  ["🦷", "dentist appointment"],
  ["💉", "vaccination medical"],
  ["👓", "optician eye test"],

  ["🏠", "home moving house"],
  ["🔑", "moving house key"],
  ["🛍️", "shopping trip"],
  ["📸", "photo day memory"],
  ["🌈", "special memorable day"],
  ["⭐", "important favourite special"],
  ["💜", "special piper tracker"],
];

export const DATE_EMOJIS = RAW.map(
  ([emoji, keywords]) => ({
    emoji,
    keywords,
  })
);

export const searchDateEmojis = (
  term
) => {
  const t = (term || "")
    .trim()
    .toLowerCase();

  if (!t) {
    return DATE_EMOJIS;
  }

  return DATE_EMOJIS.filter(
    (e) =>
      e.keywords.includes(t) ||
      e.keywords
        .split(" ")
        .some((w) =>
          w.startsWith(t)
        )
  );
};