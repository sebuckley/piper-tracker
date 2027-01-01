import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, writeFile, rm, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createD1Query, importTrackers, prepareImport } from "../scripts/trackerD1Import.mjs";

test("reviewed D1 import preserves bytes, rejects unsafe input and verifies retries", async () => {
  const directory = await mkdtemp(join(tmpdir(), "piper-d1-import-"));
  const backupPath = join(directory, "backup.json");
  const manifestPath = join(directory, "manifest.json");
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE tracker_state (child_id TEXT PRIMARY KEY, revision TEXT NOT NULL, state TEXT NOT NULL)");
  try {
    const state = '{ "payload": { "iv": [1,1,1,1,1,1,1,1,1,1,1,1], "cipher": [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2] } }\n';
    const sha256 = createHash("sha256").update(state).digest("hex");
    const manifest = {
      stateKeys: ["state:child"],
      records: [{ childId: "child", familyGroupId: "family", file: "backup.json", sha256 }]
    };
    await writeFile(backupPath, state);
    await writeFile(manifestPath, JSON.stringify(manifest));
    const records = await prepareImport(manifestPath);
    assert.equal(records[0].state, state);
    const query = async (sql, params = []) => {
      if (sql.startsWith("SELECT")) return { results: db.prepare(sql).all() };
      return { results: [], meta: { changes: Number(db.prepare(sql).run(...params).changes) } };
    };
    await importTrackers(query, records);
    await importTrackers(query, records);
    assert.equal(db.prepare("SELECT state FROM tracker_state").get().state, state);
    const second = { ...records[0], childId: "second" };
    let interrupted = false;
    await assert.rejects(importTrackers(async (sql, params) => {
      if (sql.startsWith("INSERT") && !interrupted) {
        interrupted = true;
        await query(sql, params);
        throw new Error("Connection lost after write");
      }
      return query(sql, params);
    }, [records[0], second]), /Connection lost/);
    await importTrackers(query, [records[0], second]);
    assert.equal(db.prepare("SELECT state FROM tracker_state WHERE child_id = ?").get("second").state, state);
    db.prepare("DELETE FROM tracker_state WHERE child_id = ?").run("second");
    db.prepare("UPDATE tracker_state SET state = ? WHERE child_id = ?").run("different", "child");
    await assert.rejects(importTrackers(query, records), /unexpected or mismatched/);
    assert.equal(db.prepare("SELECT state FROM tracker_state").get().state, "different");
    db.prepare("UPDATE tracker_state SET state = ? WHERE child_id = ?").run(state, "child");
    db.prepare("INSERT INTO tracker_state VALUES (?, ?, ?)").run("extra", crypto.randomUUID(), state);
    await assert.rejects(importTrackers(query, records), /unexpected or mismatched/);
    manifest.records[0].sha256 = "0".repeat(64);
    await writeFile(manifestPath, JSON.stringify(manifest));
    await assert.rejects(prepareImport(manifestPath), /hash/);
    manifest.records[0].sha256 = sha256;
    manifest.stateKeys.push("state:extra");
    await writeFile(manifestPath, JSON.stringify(manifest));
    await assert.rejects(prepareImport(manifestPath), /same size/);
    manifest.stateKeys = ["state:child"];
    await writeFile(backupPath, "x".repeat(1800001));
    await writeFile(manifestPath, JSON.stringify(manifest));
    await assert.rejects(prepareImport(manifestPath), /size/);
  } finally {
    db.close();
    await rm(backupPath, { force: true });
    await rm(manifestPath, { force: true });
    await rmdir(directory);
  }
});

test("D1 API queries use bound parameters and fail closed", async () => {
  const accountId = "a".repeat(32);
  const databaseId = "12345678-1234-1234-1234-123456789abc";
  let request;
  const query = createD1Query({
    accountId, databaseId, token: "test-token",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return Response.json({ success: true, result: [{ success: true, results: [], meta: { changes: 1 } }] });
    }
  });
  const result = await query("INSERT INTO x VALUES (?1)", ["private"]);
  assert.equal(result.meta.changes, 1);
  assert.equal(JSON.parse(request.options.body).params[0], "private");
  assert.ok(request.url.endsWith(`/accounts/${accountId}/d1/database/${databaseId}/query`));
  const failing = createD1Query({ accountId, databaseId, token: "test-token",
    fetchImpl: async () => Response.json({ success: false, result: [] }) });
  await assert.rejects(failing("SELECT 1"), /unsuccessful/);
});
