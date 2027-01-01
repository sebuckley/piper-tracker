export class AuthorizationError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function documentUrl(projectId, collection, id, localPort) {
  const base = localPort ? `http://127.0.0.1:${localPort}` : "https://firestore.googleapis.com";
  return `${base}/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${collection}/${encodeURIComponent(id)}`;
}

async function firestoreDocument(projectId, collection, id, token, fetcher, localPort) {
  let response;
  try {
    response = await fetcher(documentUrl(projectId, collection, id, localPort), {
      headers: { Authorization: `Bearer ${token}` }
    });
  } catch {
    throw new AuthorizationError(503, "Authorization service unavailable.");
  }
  if (response.status === 401) throw new AuthorizationError(401, "Authentication required.");
  if (response.status === 403 || response.status === 404) throw new AuthorizationError(403, "Access denied.");
  if (!response.ok) throw new AuthorizationError(503, "Authorization service unavailable.");
  let document;
  try {
    document = await response.json();
  } catch {
    throw new AuthorizationError(503, "Invalid authorization response.");
  }
  if (!document || typeof document.fields !== "object" || document.fields === null) {
    throw new AuthorizationError(503, "Invalid authorization response.");
  }
  return document.fields;
}

export async function authenticateFirebase(request, env, fetcher = fetch, identityOnly = false) {
  const projectId = env.FIREBASE_PROJECT_ID;
  const apiKey = env.FIREBASE_WEB_API_KEY;
  if (typeof projectId !== "string" || !projectId || typeof apiKey !== "string" || !apiKey) {
    throw new AuthorizationError(503, "Firebase authorization is not configured.");
  }
  const local = env.FIREBASE_EMULATOR_MODE === "true";
  if (local && (!/^demo-[a-z0-9-]+$/.test(projectId) || !["127.0.0.1", "localhost"].includes(new URL(request.url).hostname))) {
    throw new AuthorizationError(503, "Firebase emulator mode is restricted to local development.");
  }
  const firestorePort = local ? Number(env.FIRESTORE_EMULATOR_PORT || 8080) : null;
  const authPort = local ? Number(env.FIREBASE_AUTH_EMULATOR_PORT || 9099) : null;
  if (local && (![firestorePort, authPort].every(port => Number.isInteger(port) && port > 0 && port <= 65535))) {
    throw new AuthorizationError(503, "Invalid local emulator configuration.");
  }
  const match = /^Bearer ([^\s]+)$/.exec(request.headers.get("Authorization") || "");
  if (!match || match[1].length > 8192) throw new AuthorizationError(401, "Authentication required.");
  const token = match[1];
  let response;
  try {
    const identityBase = local ? `http://127.0.0.1:${authPort}/identitytoolkit.googleapis.com` : "https://identitytoolkit.googleapis.com";
    response = await fetcher(`${identityBase}/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: token })
    });
  } catch {
    throw new AuthorizationError(503, "Authentication service unavailable.");
  }
  if (response.status === 400 || response.status === 401 || response.status === 403) {
    throw new AuthorizationError(401, "Authentication required.");
  }
  if (!response.ok) throw new AuthorizationError(503, "Authentication service unavailable.");
  let body;
  try {
    body = await response.json();
  } catch {
    throw new AuthorizationError(503, "Invalid authentication response.");
  }
  const user = body?.users?.length === 1 ? body.users[0] : null;
  if (!user || typeof user.localId !== "string" || !user.localId || user.disabled === true) {
    throw new AuthorizationError(401, "Authentication required.");
  }
  if (identityOnly) {
    return {
      uid: user.localId,
      email: user.email,
      emailVerified: user.emailVerified === true,
      token
    };
  }
  const fields = await firestoreDocument(projectId, "users", user.localId, token, fetcher, firestorePort);
  return {
    uid: user.localId,
    ...(typeof user.email === "string" && user.email ? { email: user.email } : {}),
    familyId: fields.familyGroupId?.stringValue,
    role: fields.role?.stringValue,
    admin: fields.Admin?.stringValue,
    ...(fields.betaTester?.booleanValue === true ? { betaTester: true } : {}),
    token,
    firestorePort
  };
}

export async function readTrackerOwner(principal, childId, env, fetcher = fetch) {
  const fields = await firestoreDocument(env.FIREBASE_PROJECT_ID, "trackerOwners", childId, principal.token, fetcher, principal.firestorePort);
  const familyId = fields.familyGroupId?.stringValue;
  if (typeof familyId !== "string" || !familyId) throw new AuthorizationError(403, "Access denied.");
  return familyId;
}
