// Relationship options shared by the UI. The worker keeps its own copy of this list for validation.
export const RELATIONSHIP_OPTIONS = [
  "Mum", "Dad", "Guardian", "Grandparent", "Aunt", "Uncle", "Sibling", "Coach", "Family Friend", "Other"
];

export const KNOWN_AS_PLACEHOLDERS = {
  Mum: "Mummy",
  Dad: "Daddy",
  Grandparent: "Nana, Grandad, Poppa…",
  Aunt: "Auntie Sarah",
  Uncle: "Uncle Tom"
};

export const KNOWN_AS_MAX_LENGTH = 40;

export function knownAsPlaceholder(role) {
  return KNOWN_AS_PLACEHOLDERS[role] || "What does your child call you?";
}

export function cleanRelationship(value) {
  const role = typeof value?.role === "string" && RELATIONSHIP_OPTIONS.includes(value.role) ? value.role : "";
  const knownAs = typeof value?.knownAs === "string" ? value.knownAs.trim().slice(0, KNOWN_AS_MAX_LENGTH) : "";
  return { role, knownAs };
}

export function hasRelationship(value) {
  const { role, knownAs } = cleanRelationship(value);
  return Boolean(role || knownAs);
}

// A child's own relationship entry wins; the family-level default saved on the member is the fallback.
export function resolveRelationship(member, child) {
  const own = cleanRelationship(child?.relationships?.[member?.uid]);
  const fallback = cleanRelationship({ role: member?.relationshipRole, knownAs: member?.knownAs });
  return { role: own.role || fallback.role, knownAs: own.knownAs || fallback.knownAs };
}

// Relationship entries for a new child: reuse what the family already told us so nobody types it twice.
export function buildNewChildRelationships({ members = [], children = [], mine, myUid }) {
  const result = {};
  const knownMembers = new Set(members.map(member => member.uid));
  const source = children.find(child => child?.relationships && Object.keys(child.relationships).length) || null;
  members.forEach(member => {
    const resolved = resolveRelationship(member, source);
    if (resolved.role || resolved.knownAs) result[member.uid] = resolved;
  });
  if (myUid && knownMembers.has(myUid) && hasRelationship(mine)) result[myUid] = cleanRelationship(mine);
  return result;
}
