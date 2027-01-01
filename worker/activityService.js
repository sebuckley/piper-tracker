import { serviceAccessToken } from "./googleService.js";
import { ServiceFirestore } from "./serviceFirestore.js";

class ActivityError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function validId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

function field(fields, name) {
  if (fields?.[name]?.stringValue !== undefined) return fields[name].stringValue;
  if (fields?.[name]?.integerValue !== undefined) return Number(fields[name].integerValue);
  if (fields?.[name]?.booleanValue !== undefined) return fields[name].booleanValue;
  return "";
}

async function readJson(request) {
  if (!request.body) throw new ActivityError(400, "Activity details are required.");
  const text = await request.text();
  if (new TextEncoder().encode(text).length > 2048) {
    throw new ActivityError(413, "Activity request is too large.");
  }
  try {
    const value = JSON.parse(text);
    if (!value || Array.isArray(value) || typeof value !== "object") throw new Error("Invalid");
    return value;
  } catch {
    throw new ActivityError(400, "Invalid activity request.");
  }
}

async function heartbeat(request, env, principal, db) {
  const body = await readJson(request);
  const deviceId = body.deviceId || "";
  const appVersion = body.appVersion || "";
  if (!validId(deviceId) || !/^[A-Za-z0-9._+-]{1,64}$/.test(appVersion)) {
    throw new ActivityError(400, "Invalid device or application version.");
  }
  const lastActiveAt = Date.now();
  await db.transaction(async transaction => {
    const path = `users/${principal.uid}`;
    const user = await transaction.get(path, ["uid"]);
    if (!user) throw new ActivityError(404, "User profile was not found.");
    return {
      writes: [
        transaction.update(path, {
          lastActiveAt,
          lastActiveDeviceId: deviceId,
          lastActiveAppVersion: appVersion
        })
      ],
      result: null
    };
  });
  return { ok: true, lastActiveAt };
}

async function listUsers(db) {
  const users = [];
  let cursor;
  do {
    const query = {
      from: [{ collectionId: "users" }],
      orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
      limit: 100
    };
    if (cursor) query.startAt = { values: [{ referenceValue: cursor }], before: false };
    const page = await db.query(query);
    const documents = page.filter(row => row.document).map(row => row.document);
    users.push(...documents.map(document => {
      const fields = document.fields || {};
      return {
        uid: document.name.split("/").pop(),
        email: field(fields, "email"),
        name: field(fields, "name") ||
          `${field(fields, "firstName")} ${field(fields, "lastName")}`.trim() ||
          field(fields, "email"),
        familyGroupId: field(fields, "familyGroupId"),
        role: field(fields, "role"),
        betaTester: field(fields, "betaTester") === true,
        createdAt: field(fields, "createdAt"),
        lastActiveAt: field(fields, "lastActiveAt"),
        lastActiveDeviceId: field(fields, "lastActiveDeviceId"),
        lastActiveAppVersion: field(fields, "lastActiveAppVersion")
      };
    }));
    cursor = documents.length === 100 ? documents[documents.length - 1].name : null;
  } while (cursor);
  users.sort((a, b) => Number(b.lastActiveAt || 0) - Number(a.lastActiveAt || 0));
  return users;
}

export async function activityService(request, env, principal, path) {
  try {
    if (!validId(principal?.uid) || !validId(principal?.familyId)) {
      throw new ActivityError(401, "Authentication required.");
    }
    const token = await serviceAccessToken(env);
    const db = new ServiceFirestore(env, token);
    if (request.method === "POST" && path === "/api/activity/heartbeat") {
      return new Response(JSON.stringify(await heartbeat(request, env, principal, db)), {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
      });
    }
    if (request.method === "GET" && path === "/api/admin/users") {
      return new Response(JSON.stringify(await listUsers(db)), {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" }
      });
    }
    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    if (error instanceof ActivityError) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: error.status,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
      });
    }
    console.error(JSON.stringify({
      event: "activity_service_failed",
      name: error?.name || "Error",
      status: Number.isInteger(error?.status) ? error.status : undefined
    }));
    return new Response(JSON.stringify({ error: "Activity service is temporarily unavailable." }), {
      status: 503,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    });
  }
}
