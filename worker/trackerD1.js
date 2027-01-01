const maxBytes = 1800000;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function headers(cors, revision) {
  return {
    ...cors,
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Tracker-Storage": "d1",
    ...(revision ? { ETag: `"${revision}"`, "X-Tracker-Revision": `"${revision}"` } : {})
  };
}

function error(cors, message, status) {
  return new Response(JSON.stringify({ error: message }), { status, headers: headers(cors) });
}

async function readJson(request) {
  if (!request.body) return { error: "Request body is required", status: 400 };
  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > maxBytes) {
      await reader.cancel();
      return { error: "Tracker exceeds the storage size limit", status: 413 };
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return { data: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) };
  } catch {
    return { error: "Invalid JSON", status: 400 };
  }
}

function encryptedRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) &&
    value.payload && Array.isArray(value.payload.iv) && value.payload.iv.length === 12 &&
    Array.isArray(value.payload.cipher) && value.payload.cipher.length >= 16 &&
    value.payload.iv.every(byte => Number.isInteger(byte) && byte >= 0 && byte <= 255) &&
    value.payload.cipher.every(byte => Number.isInteger(byte) && byte >= 0 && byte <= 255);
}

function expectedRevision(request) {
  const value = request.headers.get("If-Match");
  if (!value || !/^"[0-9a-f-]{36}"$/.test(value)) return null;
  const revision = value.slice(1, -1);
  return uuid.test(revision) ? revision : null;
}

function changes(result) {
  if (!result.success || !Number.isInteger(result.meta?.changes)) throw new Error("Invalid D1 write response");
  return result.meta.changes;
}

export async function trackerD1(request, env, cors, childId, migration = false) {
  const db = env.TRACKER_DB;
  if (!db) return error(cors, "Tracker storage is not configured", 503);
  try {
    if (request.method === "GET") {
      const row = await db.prepare("SELECT state, revision FROM tracker_state WHERE child_id = ?1").bind(childId).first();
      if (!row) return new Response("{}", { status: 200, headers: headers(cors) });
      if (typeof row.state !== "string" || !uuid.test(row.revision)) throw new Error("Invalid tracker row");
      return new Response(row.state, { status: 200, headers: headers(cors, row.revision) });
    }
    if (request.method === "DELETE") {
      const expected = expectedRevision(request);
      if (!expected) return error(cors, "A tracker revision is required", 428);
      const result = await db.prepare("DELETE FROM tracker_state WHERE child_id = ?1 AND revision = ?2").bind(childId, expected).run();
      if (changes(result) !== 1) return error(cors, "Tracker changed; reload before deleting", 409);
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: headers(cors) });
    }
    const creating = !migration && request.headers.get("If-None-Match") === "*";
    const expected = expectedRevision(request);
    if ((!creating && !expected) || (creating && request.headers.has("If-Match"))) {
      return error(cors, "A tracker revision or create-only condition is required", 428);
    }
    const parsed = await readJson(request);
    if (parsed.error) return error(cors, parsed.error, parsed.status);
    const record = migration ? parsed.data?.record : parsed.data;
    if (!encryptedRecord(record)) return error(cors, "Invalid encrypted tracker record", 400);
    const serialized = JSON.stringify(record);
    if (new TextEncoder().encode(serialized).length > maxBytes) return error(cors, "Tracker exceeds the storage size limit", 413);
    const revision = crypto.randomUUID();

    if (migration) {
      if (typeof parsed.data.originalHash !== "string" || !/^[0-9a-f]{64}$/.test(parsed.data.originalHash)) {
        return error(cors, "Invalid migration request", 400);
      }
      const row = await db.prepare("SELECT state, revision FROM tracker_state WHERE child_id = ?1").bind(childId).first();
      if (!row || row.revision !== expected) return error(cors, "Tracker changed; reload before migrating", 409);
      let legacy;
      try {
        legacy = JSON.parse(row.state);
      } catch {
        return error(cors, "Original state is invalid", 409);
      }
      const fields = ["sportsClasses", "behaviourLogs", "achievements", "rewards", "routines", "rewardLogs", "sportsFeedback"];
      if (!legacy || typeof legacy !== "object" || Array.isArray(legacy) || Object.hasOwn(legacy, "payload") ||
          !fields.every(field => Array.isArray(legacy[field])) || typeof legacy.starBalance !== "number" ||
          !Number.isFinite(legacy.starBalance)) return error(cors, "Original state is not a recognized legacy record", 409);
      const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(row.state));
      const actual = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
      if (actual !== parsed.data.originalHash) return error(cors, "Tracker changed; reload before migrating", 409);
      const result = await db.batch([
        db.prepare("INSERT INTO tracker_migration_backup (id, child_id, revision, state, created_at) SELECT ?1, child_id, revision, state, ?2 FROM tracker_state WHERE child_id = ?3 AND revision = ?4")
          .bind(crypto.randomUUID(), Date.now(), childId, expected),
        db.prepare("UPDATE tracker_state SET state = ?1, revision = ?2 WHERE child_id = ?3 AND revision = ?4")
          .bind(serialized, revision, childId, expected)
      ]);
      if (changes(result[0]) !== 1 || changes(result[1]) !== 1) return error(cors, "Tracker changed; reload before migrating", 409);
    } else {
      const result = creating
        ? await db.prepare("INSERT INTO tracker_state (child_id, revision, state) VALUES (?1, ?2, ?3) ON CONFLICT(child_id) DO NOTHING")
          .bind(childId, revision, serialized).run()
        : await db.prepare("UPDATE tracker_state SET state = ?1, revision = ?2 WHERE child_id = ?3 AND revision = ?4")
          .bind(serialized, revision, childId, expected).run();
      if (changes(result) !== 1) return error(cors, "Tracker changed; reload before saving", 409);
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: headers(cors, revision) });
  } catch (err) {
    console.error(JSON.stringify({ event: "tracker_d1_error", name: err.name }));
    return error(cors, "Tracker storage is unavailable; the result may be uncertain", 503);
  }
}
