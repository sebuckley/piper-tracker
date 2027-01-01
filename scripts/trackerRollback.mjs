import { createHash } from "node:crypto";
import { readFile, realpath, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { fileURLToPath } from "node:url";
import { createD1Query } from "./trackerD1Import.mjs";
import { checkIdentity } from "./trackerRecovery.mjs";

const id = /^[A-Za-z0-9_-]+$/;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const hexId = /^[0-9a-f]{32}$/;
const hash = value => createHash("sha256").update(value).digest("hex");
const keyName = childId => `state:${childId}`;

function validateTarget(target) {
  if (!target || typeof target.accountId !== "string" || !hexId.test(target.accountId) ||
      typeof target.databaseId !== "string" || !uuid.test(target.databaseId) ||
      typeof target.namespaceId !== "string" || !hexId.test(target.namespaceId)) {
    throw new Error("Invalid account, D1 database or KV namespace ID.");
  }
}

export function createRollbackKV({ accountId, namespaceId, token, fetchImpl = fetch }) {
  if (!hexId.test(accountId) || !hexId.test(namespaceId) || !token) throw new Error("Invalid KV target or token.");
  const base = `https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces/${namespaceId}`;
  const headers = { Authorization: `Bearer ${token}` };
  async function send(url, options = {}) {
    return fetchImpl(url, { ...options, headers: { ...headers, ...options.headers }, redirect: "error" });
  }
  return {
    async list() {
      const entries = [];
      const cursors = new Set();
      let cursor = "";
      do {
        const url = new URL(`${base}/keys`);
        url.searchParams.set("prefix", "state:");
        if (cursor) url.searchParams.set("cursor", cursor);
        const response = await send(url);
        if (!response.ok) throw new Error(`KV inventory failed (HTTP ${response.status}).`);
        const body = await response.json();
        if (body.success !== true || !Array.isArray(body.result) ||
            !body.result_info || typeof body.result_info.cursor !== "string") {
          throw new Error("Invalid KV inventory response.");
        }
        entries.push(...body.result);
        cursor = body.result_info.cursor;
        if (cursor && cursors.has(cursor)) throw new Error("Repeated KV inventory cursor.");
        cursors.add(cursor);
      } while (cursor);
      return entries;
    },
    async read(key) {
      const response = await send(`${base}/values/${encodeURIComponent(key)}`);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`KV read failed (HTTP ${response.status}).`);
      if (response.headers.get("expiration") !== null) throw new Error("Expiring KV keys are not supported.");
      return Buffer.from(await response.arrayBuffer());
    },
    async write(key, value) {
      const response = await send(`${base}/values/${encodeURIComponent(key)}`, {
        method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: value
      });
      if (!response.ok) throw new Error(`KV write failed (HTTP ${response.status}).`);
      const body = await response.json();
      if (body.success !== true) throw new Error("KV write returned an unsuccessful response.");
    }
  };
}

function validateMappings(mappings) {
  if (!Array.isArray(mappings) || mappings.length === 0) throw new Error("Reviewed ownership mappings are required.");
  const map = new Map();
  for (const entry of mappings) {
    if (!entry || typeof entry.childId !== "string" || !id.test(entry.childId) ||
        typeof entry.familyGroupId !== "string" || !id.test(entry.familyGroupId) || map.has(entry.childId)) {
      throw new Error("Invalid or duplicate ownership mapping.");
    }
    map.set(entry.childId, entry.familyGroupId);
  }
  return map;
}

async function snapshot(query, kv, mappings) {
  const owners = validateMappings(mappings);
  const rows = (await query("SELECT child_id, revision, state FROM tracker_state ORDER BY child_id")).results;
  if (!Array.isArray(rows) || rows.length !== owners.size) throw new Error("D1 inventory does not match reviewed ownership.");
  const rowMap = new Map();
  for (const row of rows) {
    if (!row || !owners.has(row.child_id) || rowMap.has(row.child_id) || !uuid.test(row.revision) ||
        typeof row.state !== "string" || Buffer.byteLength(row.state) > 1800000) {
      throw new Error("Invalid, duplicate or unreviewed D1 tracker.");
    }
    let record;
    try { record = JSON.parse(row.state); } catch { throw new Error("Invalid D1 tracker JSON."); }
    checkIdentity(record, row.child_id, owners.get(row.child_id));
    rowMap.set(row.child_id, row);
  }
  const entries = await kv.list();
  if (!Array.isArray(entries)) throw new Error("Invalid KV inventory.");
  const existing = new Set();
  for (const entry of entries) {
    if (!entry || typeof entry.name !== "string" || !entry.name.startsWith("state:") ||
        !rowMap.has(entry.name.slice(6)) || existing.has(entry.name) ||
        (entry.metadata !== undefined && entry.metadata !== null) ||
        (entry.expiration !== undefined && entry.expiration !== null)) {
      throw new Error("Unexpected, duplicate, expiring or metadata-bearing KV tracker.");
    }
    existing.add(entry.name);
  }
  const records = [];
  for (const [childId, row] of rowMap) {
    const key = keyName(childId);
    const value = await kv.read(key);
    if (existing.has(key) !== (value !== null)) throw new Error("KV inventory and value disagree.");
    records.push({
      childId, familyGroupId: owners.get(childId), revision: row.revision, state: row.state,
      kvValue: value === null ? null : value.toString("base64")
    });
  }
  return records;
}

export async function captureRollback(query, kv, directory, mappings, target) {
  validateTarget(target);
  const records = await snapshot(query, kv, mappings);
  const again = await snapshot(query, kv, mappings);
  if (JSON.stringify(records) !== JSON.stringify(again)) throw new Error("Inventory changed during capture; keep writes stopped.");
  const capture = { version: 1, target, records };
  await writeFile(join(directory, "rollback.json"), JSON.stringify(capture), { flag: "wx", mode: 0o600 });
  return records.length;
}

function separateDirectories(a, b) {
  const between = relative(a, b);
  const inside = path => path && path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path);
  if (!between || inside(between) || inside(relative(b, a))) throw new Error("Backup must be in a separate directory.");
}

export async function applyRollback(query, kv, directory, backupDirectory, target) {
  validateTarget(target);
  const [a, b] = await Promise.all([realpath(directory), realpath(backupDirectory)]);
  separateDirectories(a, b);
  const file = join(a, "rollback.json");
  const backup = join(b, "rollback.json");
  const [data, copy, fileReal, backupReal, fileStat, backupStat] = await Promise.all([
    readFile(file), readFile(backup), realpath(file), realpath(backup), stat(file), stat(backup)
  ]);
  if (fileReal === backupReal || (fileStat.ino && fileStat.dev === backupStat.dev && fileStat.ino === backupStat.ino)) {
    throw new Error("Backup must be a separate file.");
  }
  if (!data.equals(copy)) throw new Error("Independent backup does not match capture.");
  const capture = JSON.parse(data.toString("utf8"));
  if (capture?.version !== 1 || capture.target?.accountId !== target.accountId ||
      capture.target?.databaseId !== target.databaseId || capture.target?.namespaceId !== target.namespaceId ||
      !Array.isArray(capture.records)) throw new Error("Capture does not match target.");
  const mappings = capture.records.map(({ childId, familyGroupId }) => ({ childId, familyGroupId }));
  const current = await snapshot(query, kv, mappings);
  if (JSON.stringify(current) !== JSON.stringify(capture.records)) {
    throw new Error("D1 or KV changed since capture; no write attempted.");
  }
  let attempted = 0;
  try {
    for (const record of capture.records) {
      attempted++;
      await kv.write(keyName(record.childId), Buffer.from(record.state, "utf8"));
      const expectedHash = hash(Buffer.from(record.state, "utf8"));
      let verified = false;
      for (let attempt = 0; attempt < 18; attempt++) {
        const readBack = await kv.read(keyName(record.childId));
        if (readBack && hash(readBack) === expectedHash) {
          verified = true;
          break;
        }
        if (attempt < 17) await new Promise(resolve => setTimeout(resolve, 5000));
      }
      if (!verified) throw new Error("KV read-back did not match after waiting.");
    }
    const rows = (await query("SELECT child_id, revision, state FROM tracker_state ORDER BY child_id")).results;
    if (JSON.stringify(rows) !== JSON.stringify(capture.records.map(({ childId, revision, state }) => ({
      child_id: childId, revision, state
    })))) throw new Error("D1 changed during rollback.");
  } catch (error) {
    throw new Error(`Rollback stopped after ${attempted} write attempt(s); result may be partial or uncertain. Keep writes stopped and inspect D1 and KV before any retry. ${error.message}`);
  }
  return attempted;
}

async function privateDirectory(path) {
  const directory = await realpath(path);
  const repo = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
  const fromRepo = relative(repo, directory);
  if (!fromRepo || (fromRepo !== ".." && !fromRepo.startsWith(`..${sep}`) && !isAbsolute(fromRepo))) {
    throw new Error("Capture and backup directories must be outside the repository.");
  }
  return directory;
}

async function run() {
  if (!stdin.isTTY) throw new Error("Run this command in an interactive terminal.");
  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    const action = (await prompt.question("Action (capture or copy-to-kv): ")).trim();
    if (!["capture", "copy-to-kv"].includes(action)) throw new Error("Unknown action.");
    const directory = await privateDirectory((await prompt.question("Private capture directory: ")).trim());
    const backupDirectory = action === "copy-to-kv"
      ? await privateDirectory((await prompt.question("Independent private backup directory: ")).trim()) : null;
    const mappings = action === "capture"
      ? JSON.parse(await readFile((await prompt.question("Reviewed ownership mappings JSON file: ")).trim(), "utf8")) : null;
    const target = {
      accountId: (await prompt.question("Cloudflare account ID: ")).trim(),
      databaseId: (await prompt.question("D1 database ID: ")).trim(),
      namespaceId: (await prompt.question("KV namespace ID: ")).trim()
    };
    validateTarget(target);
    const token = process.env.CLOUDFLARE_API_TOKEN;
    const query = createD1Query({ ...target, token });
    const kv = createRollbackKV({ ...target, token });
    console.log(`Target account: ${target.accountId}; D1: ${target.databaseId}; KV: ${target.namespaceId}.`);
    const expected = `${action === "capture" ? "CAPTURE" : "COPY"} ${target.namespaceId}`;
    const confirmation = await prompt.question(`Confirm the target, reviewed ownership, and that all writes remain stopped${action === "copy-to-kv" ? ", with independent backups verified" : ""}. Type ${expected}: `);
    if (confirmation !== expected) throw new Error("Confirmation did not match; no action attempted.");
    if (action === "capture") {
      const count = await captureRollback(query, kv, directory, mappings, target);
      console.log(`Captured ${count} tracker(s). Review and independently back up rollback.json; keep writes stopped.`);
    } else {
      const count = await applyRollback(query, kv, directory, backupDirectory, target);
      console.log(`Copied ${count} tracker(s). Keep writes stopped; a local read does not prove global KV propagation or safe concurrent writes.`);
    }
  } finally { prompt.close(); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch(error => { console.error("Rollback stopped:", error.message); process.exitCode = 1; });
}
