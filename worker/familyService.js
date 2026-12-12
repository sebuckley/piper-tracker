import { base64url, serviceAccessToken } from "./googleService";
import { ServiceFirestore } from "./serviceFirestore";

class FamilyError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const lifetime = 7 * 24 * 60 * 60 * 1000;

// Keep in step with RELATIONSHIP_OPTIONS in src/utils/relationships.js.
const RELATIONSHIPS = ["Mum", "Dad", "Guardian", "Grandparent", "Aunt", "Uncle", "Sibling", "Coach", "Family Friend", "Other"];

function relationshipDetails(body) {
  const relationship = body.relationship ?? "";
  const knownAs = body.knownAs ?? "";
  if (typeof relationship !== "string" || typeof knownAs !== "string" ||
      (relationship && !RELATIONSHIPS.includes(relationship)) || knownAs.trim().length > 40) {
    throw new FamilyError(400, "Choose a relationship from the list and keep 'known as' under 40 characters.");
  }
  return { relationship, knownAs: knownAs.trim() };
}

function validId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

function validEmail(value) {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function invitationId(key) {
  if (typeof key !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(key)) {
    throw new FamilyError(400, "Invalid invitation.");
  }
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function readBody(request) {
  if (!request.body) throw new FamilyError(400, "Request details are required.");
  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > 8192) {
      await reader.cancel();
      throw new FamilyError(413, "Request is too large.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    const value = JSON.parse(new TextDecoder().decode(bytes));
    if (!value || Array.isArray(value) || typeof value !== "object") throw new Error("Invalid body");
    return value;
  } catch {
    throw new FamilyError(400, "Invalid request.");
  }
}

async function owner(tx, uid) {
  const profile = await tx.get(`users/${uid}`, ["familyGroupId", "role"]);
  if (!validId(profile?.familyGroupId) || profile.role !== "owner") {
    throw new FamilyError(403, "Only a family owner can manage invitations and members.");
  }
  const family = await tx.get(`familyGroups/${profile.familyGroupId}`, ["members"]);
  if (!Array.isArray(family?.members) ||
      !family.members.some(member => member.uid === uid && member.role === "owner")) {
    throw new FamilyError(403, "Family ownership could not be verified.");
  }
  return { familyId: profile.familyGroupId, members: family.members };
}

function usable(invitation) {
  if (!invitation || !["available", "reserved"].includes(invitation.status) ||
      !Number.isSafeInteger(invitation.expiresAt) || invitation.expiresAt <= Date.now()) {
    throw new FamilyError(400, "This invitation is invalid, expired, revoked or already used.");
  }
}

async function createInvitation(db, identity, body) {
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!validEmail(email) || !["editor", "viewer"].includes(body.role)) {
    throw new FamilyError(400, "Enter a valid email and select editor or viewer.");
  }
  const key = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const { relationship, knownAs } = relationshipDetails(body);
  const id = await invitationId(key);
  const createdAt = Date.now();
  const expiresAt = createdAt + lifetime;
  await db.transaction(async tx => {
    const { familyId } = await owner(tx, identity.uid);
    return { writes: [tx.create(`familyInvitations/${id}`, {
      familyId, email, role: body.role, createdBy: identity.uid,
      createdAt, expiresAt, status: "available",
      ...(relationship ? { relationship } : {}), ...(knownAs ? { knownAs } : {})
    })] };
  });
  return { key, expiresAt };
}

async function listInvitations(db, identity) {
  return db.transaction(async tx => {
    const { familyId } = await owner(tx, identity.uid);
    const results = [];
    let cursor;
    do {
      const query = {
        from: [{ collectionId: "familyInvitations" }],
        where: { fieldFilter: { field: { fieldPath: "familyId" }, op: "EQUAL", value: { stringValue: familyId } } },
        orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
        limit: 100
      };
      if (cursor) query.startAt = { values: [{ referenceValue: cursor }], before: false };
      const page = await tx.query(query);
      const documents = page.filter(row => row.document).map(row => row.document);
      for (const document of documents) {
        const fields = document.fields || {};
        if (["available", "reserved"].includes(fields.status?.stringValue)) {
          results.push({
            id: document.name.split("/").pop(),
            email: fields.email?.stringValue,
            role: fields.role?.stringValue,
            relationship: fields.relationship?.stringValue || "",
            knownAs: fields.knownAs?.stringValue || "",
            status: fields.status?.stringValue,
            expiresAt: Number(fields.expiresAt?.integerValue)
          });
        }
      }
      cursor = documents.length === 100 ? documents[documents.length - 1].name : null;
    } while (cursor);
    return { writes: [], result: { invitations: results } };
  });
}

async function revokeInvitation(db, identity, body) {
  if (typeof body.id !== "string" || !/^[0-9a-f]{64}$/.test(body.id)) throw new FamilyError(400, "Invalid invitation.");
  await db.transaction(async tx => {
    const { familyId } = await owner(tx, identity.uid);
    const path = `familyInvitations/${body.id}`;
    const invitation = await tx.get(path, ["familyId", "status"]);
    if (!invitation || invitation.familyId !== familyId) throw new FamilyError(404, "Invitation not found.");
    if (!["available", "reserved"].includes(invitation.status)) throw new FamilyError(409, "This invitation is no longer active.");
    return { writes: [tx.update(path, { status: "revoked", revokedAt: Date.now(), revokedBy: identity.uid })] };
  });
  return { revoked: true };
}

async function acceptInvitation(db, identity, body) {
  if (!identity.emailVerified || !validEmail(identity.email)) {
    throw new FamilyError(403, "Verify your email address before accepting the invitation.");
  }
  const path = `familyInvitations/${await invitationId(body.key)}`;
  const email = identity.email.toLowerCase();
  await db.transaction(async tx => {
    const invitation = await tx.get(path, ["familyId", "email", "role", "status", "expiresAt", "reservedUid", "firstName", "lastName", "completedBy", "relationship", "knownAs"]);
    if (invitation?.status === "completed" && invitation.completedBy === identity.uid && invitation.email === email) {
      if (!validId(invitation.familyId)) throw new FamilyError(409, "Invitation data is invalid.");
      const profile = await tx.get(`users/${identity.uid}`, ["familyGroupId", "role"]);
      const family = await tx.get(`familyGroups/${invitation.familyId}`, ["members"]);
      if (profile?.familyGroupId === invitation.familyId && Array.isArray(family?.members) &&
          family.members.some(member => member.uid === identity.uid && member.role === profile.role)) {
        return { writes: [] };
      }
      throw new FamilyError(409, "This invitation has already been used.");
    }
    usable(invitation);
    if (invitation.email !== email || (invitation.status === "reserved" && invitation.reservedUid !== identity.uid)) {
      throw new FamilyError(403, "This invitation is for a different account.");
    }
    if (!validId(invitation.familyId) || !["editor", "viewer"].includes(invitation.role)) {
      throw new FamilyError(409, "Invitation data is invalid. Ask the owner for a new invitation.");
    }
    const profilePath = `users/${identity.uid}`;
    const profile = await tx.get(profilePath, ["familyGroupId", "role"]);
    if (profile?.familyGroupId && profile.familyGroupId !== invitation.familyId) {
      throw new FamilyError(409, "Your account already belongs to another family. Your existing family has not been changed.");
    }
    const familyPath = `familyGroups/${invitation.familyId}`;
    const family = await tx.get(familyPath, ["members"]);
    if (!Array.isArray(family?.members)) throw new FamilyError(409, "The invited family is unavailable.");
    if (family.members.some(member => member.uid === identity.uid)) {
      throw new FamilyError(409, "Your account is already a member of this family.");
    }
    if (profile?.familyGroupId === invitation.familyId) {
      throw new FamilyError(409, "Your existing family assignment needs administrator review.");
    }
    const name = [invitation.firstName, invitation.lastName].filter(Boolean).join(" ") || email.split("@")[0];
    const members = [...family.members, {
      uid: identity.uid, email, role: invitation.role, name, avatarUrl: null,
      ...(RELATIONSHIPS.includes(invitation.relationship) ? { relationshipRole: invitation.relationship } : {}),
      ...(typeof invitation.knownAs === "string" && invitation.knownAs ? { knownAs: invitation.knownAs.slice(0, 40) } : {})
    }];
    const profileWrite = profile
      ? tx.update(profilePath, { familyGroupId: invitation.familyId, role: invitation.role })
      : tx.create(profilePath, {
        uid: identity.uid, email, firstName: invitation.firstName || name, lastName: invitation.lastName || "",
        name, avatarUrl: "", createdAt: Date.now(), currency: "GBP", Admin: "user",
        familyGroupId: invitation.familyId, role: invitation.role
      });
    return { writes: [
      tx.update(familyPath, { members }),
      profileWrite,
      tx.update(path, { status: "completed", completedAt: Date.now(), completedBy: identity.uid })
    ] };
  });
  return { accepted: true };
}

async function register(db, env, token, body, fetcher) {
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
  const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
  if (!validEmail(email) || !firstName || firstName.length > 100 || !lastName || lastName.length > 100 ||
      typeof body.password !== "string" || body.password.length < 8 || body.password.length > 128) {
    throw new FamilyError(400, "Enter valid names, email and a password of at least 8 characters.");
  }
  const path = `familyInvitations/${await invitationId(body.key)}`;
  const uid = crypto.randomUUID();
  await db.transaction(async tx => {
    const invitation = await tx.get(path, ["status", "expiresAt", "email"]);
    usable(invitation);
    if (invitation.status !== "available" || invitation.email !== email) {
      throw new FamilyError(400, "This invitation cannot be used for this account.");
    }
    return { writes: [tx.update(path, {
      status: "reserved", reservedUid: uid, reservedAt: Date.now(), firstName, lastName
    })] };
  });
  const local = env.FIREBASE_EMULATOR_MODE === "true";
  const port = Number(env.FIREBASE_AUTH_EMULATOR_PORT || 9099);
  const base = local ? `http://127.0.0.1:${port}/identitytoolkit.googleapis.com` : "https://identitytoolkit.googleapis.com";
  try {
    const response = await fetcher(`${base}/v1/accounts:signUp?key=${encodeURIComponent(env.FIREBASE_WEB_API_KEY)}`, {
      method: "POST", signal: AbortSignal.timeout(20000), redirect: "manual",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ localId: uid, email, password: body.password, targetProjectId: env.FIREBASE_PROJECT_ID })
    });
    if (!response.ok) {
      const result = await response.json();
      if (result?.error?.message === "EMAIL_EXISTS") {
        await db.transaction(async tx => {
          const invite = await tx.get(path, ["status", "reservedUid"]);
          if (invite?.status !== "reserved" || invite.reservedUid !== uid) throw new Error("Invitation reservation changed.");
          return { writes: [tx.update(path, {
            status: "available", reservedUid: null, reservedAt: null, firstName: null, lastName: null
          })] };
        });
        throw new FamilyError(409, "An account already uses this email. Sign in to accept the invitation.");
      }
      throw new Error(`Account creation failed (HTTP ${response.status}).`);
    }
    const user = await response.json();
    if (user.localId !== uid || user.email?.toLowerCase() !== email) throw new Error("Invalid account creation response.");
  } catch (error) {
    if (error instanceof FamilyError) throw error;
    console.error(JSON.stringify({ event: "family_account_creation_uncertain", uid, code: error.status || "unknown" }));
    throw new FamilyError(503, "Account creation could not be confirmed. Try signing in, or ask the owner for help before retrying.");
  }
  return { registered: true };
}

async function changeMember(db, identity, body) {
  if (!validId(body.uid) || !["owner", "editor", "viewer", "remove"].includes(body.role)) {
    throw new FamilyError(400, "Invalid member or role.");
  }
  await db.transaction(async tx => {
    const { familyId, members } = await owner(tx, identity.uid);
    const member = members.find(item => item.uid === body.uid);
    if (!member) throw new FamilyError(404, "Family member not found.");
    if (member.role === "owner" && body.role !== "owner" && members.filter(item => item.role === "owner").length <= 1) {
      throw new FamilyError(409, "The family must retain at least one owner.");
    }
    const profilePath = `users/${body.uid}`;
    const profile = await tx.get(profilePath, ["familyGroupId", "role"]);
    if (!profile || profile.familyGroupId !== familyId || profile.role !== member.role) {
      throw new FamilyError(409, "The member's family assignment needs administrator review.");
    }
    const updated = body.role === "remove"
      ? members.filter(item => item.uid !== body.uid)
      : members.map(item => item.uid === body.uid ? { ...item, role: body.role } : item);
    return { writes: [
      tx.update(`familyGroups/${familyId}`, { members: updated }),
      tx.update(profilePath, { familyGroupId: body.role === "remove" ? null : familyId, role: body.role === "remove" ? null : body.role })
    ] };
  });
  return { updated: true };
}

async function updateMyRelationship(db, identity, body) {
  const { relationship, knownAs } = relationshipDetails(body);
  await db.transaction(async tx => {
    const profile = await tx.get(`users/${identity.uid}`, ["familyGroupId", "role"]);
    if (!validId(profile?.familyGroupId)) throw new FamilyError(403, "You are not a member of a family.");
    const familyPath = `familyGroups/${profile.familyGroupId}`;
    const family = await tx.get(familyPath, ["members"]);
    const member = Array.isArray(family?.members) ? family.members.find(item => item.uid === identity.uid) : null;
    if (!member) throw new FamilyError(403, "You are not a member of this family.");
    const cleared = { ...member };
    delete cleared.relationshipRole;
    delete cleared.knownAs;
    const updated = {
      ...cleared,
      ...(relationship ? { relationshipRole: relationship } : {}),
      ...(knownAs ? { knownAs } : {})
    };
    return { writes: [tx.update(familyPath, {
      members: family.members.map(item => item.uid === identity.uid ? updated : item)
    })] };
  });
  return { updated: true };
}

export async function familyService(request, env, operation, identity, fetcher = fetch) {
  try {
    if (!/^[a-z0-9-]+$/.test(env.FIREBASE_PROJECT_ID || "") || !env.FIREBASE_WEB_API_KEY) {
      throw new FamilyError(503, "Firebase service is not configured.");
    }
    if (env.FIREBASE_EMULATOR_MODE === "true" &&
        (!/^demo-[a-z0-9-]+$/.test(env.FIREBASE_PROJECT_ID) ||
         !["127.0.0.1", "localhost"].includes(new URL(request.url).hostname))) {
      throw new FamilyError(503, "Firebase emulator mode is restricted to local development.");
    }
    if (operation === "register" && env.FIREBASE_EMULATOR_MODE !== "true") {
      const ip = request.headers.get("CF-Connecting-IP");
      if (!ip || !/^[0-9a-fA-F:.]{3,45}$/.test(ip) || !env.REGISTRATION_RATE_LIMITER) {
        throw new FamilyError(503, "Registration is temporarily unavailable.");
      }
      const rate = await env.REGISTRATION_RATE_LIMITER.limit({ key: `family:${ip}` });
      if (rate?.success === false) throw new FamilyError(429, "Too many attempts. Please try again later.");
      if (rate?.success !== true) throw new Error("Invalid rate limit response.");
    }
    if (operation !== "register" && !validId(identity?.uid)) throw new FamilyError(401, "Authentication required.");
    const body = await readBody(request);
    const token = await serviceAccessToken(env, fetcher);
    const db = new ServiceFirestore(env, token, fetcher);
    const result = operation === "create-invitation" ? await createInvitation(db, identity, body)
      : operation === "list-invitations" ? await listInvitations(db, identity)
      : operation === "revoke-invitation" ? await revokeInvitation(db, identity, body)
      : operation === "accept-invitation" ? await acceptInvitation(db, identity, body)
      : operation === "change-member" ? await changeMember(db, identity, body)
      : operation === "update-my-relationship" ? await updateMyRelationship(db, identity, body)
      : await register(db, env, token, body, fetcher);
    return { status: 200, body: result };
  } catch (error) {
    if (error instanceof FamilyError) return { status: error.status, body: { error: error.message } };
    console.error(JSON.stringify({ event: "family_service_failed", operation, code: error.status || "unknown" }));
    return { status: 503, body: { error: "The family service is temporarily unavailable. Please try again." } };
  }
}
