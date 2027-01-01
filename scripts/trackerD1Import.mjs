import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const idPattern = /^[A-Za-z0-9_-]+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const fields = ["sportsClasses", "behaviourLogs", "achievements", "rewards", "routines", "rewardLogs", "sportsFeedback"];

function validRecord(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) return false;
  if (Object.hasOwn(record, "payload")) {
    const { iv, cipher } = record.payload || {};
    const byte = value => Number.isInteger(value) && value >= 0 && value <= 255;
    return Array.isArray(iv) && iv.length === 12 && iv.every(byte) &&
      Array.isArray(cipher) && cipher.length >= 16 && cipher.every(byte);
  }
  return fields.every(field => Array.isArray(record[field])) &&
    typeof record.starBalance === "number" && Number.isFinite(record.starBalance);
}

export async function prepareImport(manifestPath) {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  if (!manifest || !Array.isArray(manifest.stateKeys) || !Array.isArray(manifest.records) ||
      manifest.records.length === 0 || manifest.records.length !== manifest.stateKeys.length) {
    throw new Error("Inventory and records must be nonempty and have the same size.");
  }
  const keys = new Set();
  for (const key of manifest.stateKeys) {
    if (typeof key !== "string" || !/^state:[A-Za-z0-9_-]+$/.test(key) || keys.has(key)) {
      throw new Error("Invalid or duplicate inventory key.");
    }
    keys.add(key);
  }
  const seen = new Set();
  const prepared = [];
  for (const record of manifest.records) {
    if (!record || typeof record.childId !== "string" || !idPattern.test(record.childId) ||
        typeof record.familyGroupId !== "string" || !idPattern.test(record.familyGroupId) ||
        typeof record.file !== "string" || !record.file ||
        typeof record.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(record.sha256) ||
        seen.has(record.childId) || !keys.has(`state:${record.childId}`)) {
      throw new Error("Invalid, duplicate or unlisted tracker record.");
    }
    seen.add(record.childId);
    const bytes = await readFile(resolve(dirname(manifestPath), record.file));
    if (bytes.length > 1800000) throw new Error("Tracker exceeds the supported size; import stopped.");
    if (createHash("sha256").update(bytes).digest("hex") !== record.sha256) {
      throw new Error("Backup hash does not match the reviewed manifest; import stopped.");
    }
    let text, value;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      if (!Buffer.from(text, "utf8").equals(bytes)) throw new Error("Non-round-trippable UTF-8");
      value = JSON.parse(text);
    } catch {
      throw new Error("Tracker backup is not valid UTF-8 JSON.");
    }
    if (!validRecord(value)) throw new Error("Tracker backup has an unrecognized format.");
    prepared.push({ childId: record.childId, familyGroupId: record.familyGroupId, state: text });
  }
  return prepared;
}

export function createD1Query({ accountId, databaseId, token, fetchImpl = fetch }) {
  if (!/^[0-9a-f]{32}$/.test(accountId) || !uuidPattern.test(databaseId) || !token) {
    throw new Error("Invalid Cloudflare account, database ID or API token.");
  }
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`;
  return async (sql, params = []) => {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ sql, params }),
      redirect: "error"
    });
    if (!response.ok) throw new Error(`D1 request failed (HTTP ${response.status}); check the database before retrying.`);
    const body = await response.json();
    if (body.success !== true || !Array.isArray(body.result) || body.result.length !== 1 ||
        body.result[0].success !== true || !Array.isArray(body.result[0].results)) {
      throw new Error("D1 returned an unsuccessful or unrecognized response; check the database before retrying.");
    }
    return body.result[0];
  };
}

async function checkRows(query, records, requireComplete) {
  const rows = (await query("SELECT child_id, revision, state FROM tracker_state ORDER BY child_id")).results;
  const expected = new Map(records.map(record => [record.childId, record]));
  const found = new Set();
  for (const row of rows) {
    const record = expected.get(row.child_id);
    if (!record || found.has(row.child_id) || row.state !== record.state ||
        typeof row.revision !== "string" || !uuidPattern.test(row.revision)) {
      throw new Error("D1 contains an unexpected or mismatched tracker; no overwrite was attempted.");
    }
    found.add(row.child_id);
  }
  if (requireComplete && found.size !== expected.size) throw new Error("D1 import verification found missing trackers.");
  return found;
}

export async function importTrackers(query, records) {
  const existing = await checkRows(query, records, false);
  for (const record of records) {
    if (existing.has(record.childId)) continue;
    const result = await query(
      "INSERT INTO tracker_state (child_id, revision, state) VALUES (?1, ?2, ?3) ON CONFLICT(child_id) DO NOTHING",
      [record.childId, randomUUID(), record.state]
    );
    if (result.meta?.changes !== 1) throw new Error("D1 import did not insert the tracker; verify before retrying.");
  }
  await checkRows(query, records, true);
}
