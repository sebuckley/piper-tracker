import { base64url, serviceAccessToken } from "./googleService";
import { ServiceFirestore } from "./serviceFirestore";

class ServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const lifetime = 30 * 24 * 60 * 60 * 1000;

async function hashKey(key) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

function randomKey() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

function validateInput(data) {
  if (!data || typeof data !== "object" || data.testingAcknowledged !== true) {
    throw new ServiceError(400, "Please confirm the testing acknowledgment.");
  }
  const { invitationKey, firstName, lastName, familyName, email, password } = data;
  if (typeof invitationKey !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(invitationKey)) {
    throw new ServiceError(400, "Enter a valid invitation key.");
  }
  if (![firstName, lastName, familyName].every(v => typeof v === "string" && v.trim().length > 0 && v.trim().length <= 100) ||
      typeof email !== "string" || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new ServiceError(400, "Enter valid names, email and a password of at least 8 characters.");
  }
  return { invitationKey, firstName: firstName.trim(), lastName: lastName.trim(),
    familyName: familyName.trim(), email: email.trim().toLowerCase(), password };
}

async function createInvitation(db, uid) {
  const key = randomKey();
  const hash = await hashKey(key);
  const createdAt = Date.now();
  const expiresAt = createdAt + lifetime;
  await db.transaction(async tx => {
    const profile = await tx.get(`users/${uid}`, ["Admin"]);
    if (profile?.Admin !== "Super_admin") throw new ServiceError(403, "Only a super admin can generate invitations.");
    return { writes: [tx.create(`registrationInvitations/${hash}`, {
      status: "available", createdAt, expiresAt, createdBy: uid
    })] };
  });
  return { key, expiresAt };
}

async function reserveTracker(db, uid) {
  const childId = crypto.randomUUID();
  return db.transaction(async tx => {
    const profile = await tx.get(`users/${uid}`, ["familyGroupId", "role"]);
    if (typeof profile?.familyGroupId !== "string" || !profile.familyGroupId ||
        !["owner", "editor"].includes(profile.role)) {
      throw new ServiceError(403, "Only a family owner or editor can add a child.");
    }
    return {
      writes: [tx.create(`trackerOwners/${childId}`, {
        familyGroupId: profile.familyGroupId, createdBy: uid, createdAt: Date.now()
      })],
      result: { childId, familyGroupId: profile.familyGroupId }
    };
  });
}

async function register(db, env, token, input, fetcher) {
  const invitationPath = `registrationInvitations/${await hashKey(input.invitationKey)}`;
  const uid = crypto.randomUUID();
  const familyId = crypto.randomUUID();
  const now = Date.now();
  try {
    await db.transaction(async tx => {
      const invitation = await tx.get(invitationPath, ["status", "expiresAt"]);
      if (!invitation || invitation.status !== "available" ||
          !Number.isSafeInteger(invitation.expiresAt) || invitation.expiresAt <= Date.now()) {
        throw new ServiceError(400, "This invitation is invalid, expired or already used.");
      }
      return { writes: [tx.update(invitationPath, { status: "reserved", reservedAt: now, reservedUid: uid })] };
    });
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    console.error(JSON.stringify({ event: "registration_reservation_failed", uid, code: error.status || "unknown" }));
    throw new ServiceError(500, "Registration could not be completed. Contact the person who invited you.");
  }

  try {
    const local = env.FIREBASE_EMULATOR_MODE === "true";
    const port = Number(env.FIREBASE_AUTH_EMULATOR_PORT || 9099);
    if (local && (!Number.isInteger(port) || port < 1 || port > 65535)) throw new Error("Invalid emulator port.");
    const base = local ? `http://127.0.0.1:${port}/identitytoolkit.googleapis.com` : "https://identitytoolkit.googleapis.com";
    const response = await fetcher(`${base}/v1/accounts:signUp?key=${encodeURIComponent(env.FIREBASE_WEB_API_KEY)}`, {
      method: "POST",
      signal: AbortSignal.timeout(20000),
      redirect: "manual",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ localId: uid, email: input.email, password: input.password, targetProjectId: env.FIREBASE_PROJECT_ID })
    });
    if (!response.ok) throw new Error(`Account creation failed (HTTP ${response.status}).`);
    const user = await response.json();
    if (user.localId !== uid || typeof user.email !== "string" || user.email.toLowerCase() !== input.email) {
      throw new Error("Invalid account creation response.");
    }
    const fullName = `${input.firstName} ${input.lastName}`;
    const encryptionKey = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
    await db.transaction(async tx => {
      const invitation = await tx.get(invitationPath, ["status", "reservedUid"]);
      if (invitation?.status !== "reserved" || invitation.reservedUid !== uid) {
        throw new Error("Invitation reservation changed during registration.");
      }
      return { writes: [
        tx.create(`familyGroups/${familyId}`, {
          name: input.familyName,
          members: [{ uid, email: user.email, role: "owner", name: fullName, avatarUrl: null }],
          encryptionKey
        }),
        tx.create(`users/${uid}`, {
          uid, email: user.email, firstName: input.firstName, lastName: input.lastName,
          name: fullName, avatarUrl: "", createdAt: now, currency: "GBP",
          role: "owner", Admin: "user", familyGroupId: familyId, betaTester: true
        }),
        tx.update(invitationPath, { status: "used", usedAt: Date.now(), userId: uid, familyGroupId: familyId })
      ] };
    });
  } catch (error) {
    console.error(JSON.stringify({ event: "registration_provisioning_failed", uid, code: error.status || "unknown" }));
    throw new ServiceError(500, "Registration could not be completed. Contact the person who invited you.");
  }
  return { registered: true };
}

async function readJson(request) {
  if (!request.body) throw new ServiceError(400, "Registration details are required.");
  const reader = request.body.getReader();
  let size = 0;
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 8192) {
      await reader.cancel();
      throw new ServiceError(413, "Request is too large.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new ServiceError(400, "Invalid request.");
  }
}

export async function registrationService(request, env, kind, principal, fetcher = fetch) {
  try {
    if (kind === "invite" && env.INVITATION_CREATION_ENABLED !== "true") {
      throw new ServiceError(503, "Invitation creation is not available yet.");
    }
    if (kind === "register" && env.INVITED_REGISTRATION_ENABLED !== "true") {
      throw new ServiceError(503, "Registration is not available yet.");
    }
    if (typeof env.FIREBASE_PROJECT_ID !== "string" || !/^[a-z0-9-]+$/.test(env.FIREBASE_PROJECT_ID) ||
        typeof env.FIREBASE_WEB_API_KEY !== "string" || !env.FIREBASE_WEB_API_KEY) {
      throw new ServiceError(503, "Firebase service is not configured.");
    }
    if (env.FIREBASE_EMULATOR_MODE === "true" &&
        (!/^demo-[a-z0-9-]+$/.test(env.FIREBASE_PROJECT_ID) ||
         !["127.0.0.1", "localhost"].includes(new URL(request.url).hostname))) {
      throw new ServiceError(503, "Firebase emulator mode is restricted to local development.");
    }
    if (kind === "register" && env.FIREBASE_EMULATOR_MODE !== "true") {
      const ip = request.headers.get("CF-Connecting-IP");
      if (!ip || !/^[0-9a-fA-F:.]{3,45}$/.test(ip) || !env.REGISTRATION_RATE_LIMITER) {
        throw new ServiceError(503, "Registration is temporarily unavailable.");
      }
      const result = await env.REGISTRATION_RATE_LIMITER.limit({ key: ip });
      if (result?.success === false) throw new ServiceError(429, "Too many registration attempts. Please try again later.");
      if (result?.success !== true) throw new Error("Invalid registration rate limit response.");
    }
    if (kind !== "register" && (typeof principal?.uid !== "string" ||
        !/^[A-Za-z0-9_-]{1,128}$/.test(principal.uid))) {
      throw new ServiceError(403, "Access denied.");
    }
    const input = kind === "register" ? validateInput(await readJson(request)) : null;
    const token = await serviceAccessToken(env, fetcher);
    const db = new ServiceFirestore(env, token, fetcher);
    const result = kind === "invite" ? await createInvitation(db, principal.uid)
      : kind === "reserve" ? await reserveTracker(db, principal.uid)
        : await register(db, env, token, input, fetcher);
    return { status: 200, body: result };
  } catch (error) {
    if (error instanceof ServiceError) return { status: error.status, body: { error: error.message } };
    console.error(JSON.stringify({ event: "registration_service_failed", operation: kind, code: error.status || "unknown", errorName: error.name }));
    return { status: 503, body: { error: "The service is temporarily unavailable. Please try again later." } };
  }
}
