import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rmdir, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRollbackKV, captureRollback, applyRollback } from "../scripts/trackerRollback.mjs";

const target = { accountId: "a".repeat(32), databaseId: "12345678-1234-1234-1234-123456789abc", namespaceId: "b".repeat(32) };
const mappings = [{ childId: "child", familyGroupId: "family" }, { childId: "new", familyGroupId: "family" }];
const record = childId => JSON.stringify({
  meta: { childId, familyGroupId: "family" },
  payload: { iv: Array(12).fill(1), cipher: Array(16).fill(2) }
});

test("rollback captures reviewed D1 and KV, rejects changed inputs and copies latest state", async () => {
  const directory = await mkdtemp(join(tmpdir(), "piper-rollback-"));
  const backup = await mkdtemp(join(tmpdir(), "piper-rollback-backup-"));
  const rows = mappings.map(({ childId }) => ({
    child_id: childId, revision: crypto.randomUUID(), state: record(childId)
  }));
  const values = new Map([["state:child", Buffer.from("old value")]]);
  const query = async () => ({ results: rows.map(row => ({ ...row })) });
  let metadata = false;
  const kv = {
    list: async () => [...values.keys()].map(name => ({ name, ...(metadata ? { metadata: { retained: true } } : {}) })),
    read: async key => values.get(key) ?? null,
    write: async (key, value) => values.set(key, Buffer.from(value))
  };
  try {
    metadata = true;
    await assert.rejects(captureRollback(query, kv, directory, mappings, target), /metadata-bearing/);
    metadata = false;
    await assert.rejects(captureRollback(query, kv, directory, [mappings[0]], target), /inventory/);
    const inconsistent = { ...kv, list: async () => [] };
    await assert.rejects(captureRollback(query, inconsistent, directory, mappings, target), /inventory and value disagree/);
    assert.equal(await captureRollback(query, kv, directory, mappings, target), 2);
    await assert.rejects(captureRollback(query, kv, directory, mappings, target), /EEXIST/);
    const captured = await readFile(join(directory, "rollback.json"));
    await writeFile(join(backup, "rollback.json"), captured);
    await assert.rejects(applyRollback(query, kv, directory, directory, target), /separate directory/);
    await assert.rejects(applyRollback(query, kv, directory, backup, { ...target, namespaceId: "c".repeat(32) }), /target/);
    await writeFile(join(backup, "rollback.json"), "changed");
    await assert.rejects(applyRollback(query, kv, directory, backup, target), /backup does not match/);
    await writeFile(join(backup, "rollback.json"), captured);
    rows[0].revision = crypto.randomUUID();
    await assert.rejects(applyRollback(query, kv, directory, backup, target), /changed since capture/);
    rows[0].revision = JSON.parse(captured).records[0].revision;
    values.set("state:extra", Buffer.from("extra"));
    await assert.rejects(applyRollback(query, kv, directory, backup, target), /Unexpected/);
    values.delete("state:extra");
    values.set("state:child", Buffer.from("changed"));
    await assert.rejects(applyRollback(query, kv, directory, backup, target), /changed since capture/);
    values.set("state:child", Buffer.from("old value"));
    assert.equal(await applyRollback(query, kv, directory, backup, target), 2);
    for (const row of rows) assert.equal(values.get(`state:${row.child_id}`).toString(), row.state);
    await assert.rejects(applyRollback(query, kv, directory, backup, target), /changed since capture/);
  } finally {
    for (const dir of [directory, backup]) {
      try { await unlink(join(dir, "rollback.json")); } catch (error) { if (error.code !== "ENOENT") throw error; }
      await rmdir(dir);
    }
  }
});

test("an uncertain KV write aborts without attempting subsequent trackers", async () => {
  const directory = await mkdtemp(join(tmpdir(), "piper-rollback-"));
  const backup = await mkdtemp(join(tmpdir(), "piper-rollback-backup-"));
  const rows = mappings.map(({ childId }) => ({ child_id: childId, revision: crypto.randomUUID(), state: record(childId) }));
  const query = async () => ({ results: rows });
  const values = new Map();
  let writes = 0;
  const kv = {
    list: async () => [...values.keys()].map(name => ({ name })),
    read: async key => values.get(key) ?? null,
    write: async (key, value) => { writes++; values.set(key, value); throw new Error("Connection lost after write"); }
  };
  try {
    await captureRollback(query, kv, directory, mappings, target);
    await writeFile(join(backup, "rollback.json"), await readFile(join(directory, "rollback.json")));
    await assert.rejects(applyRollback(query, kv, directory, backup, target), /partial or uncertain/);
    assert.equal(writes, 1);
    assert.equal(values.size, 1);
    await assert.rejects(applyRollback(query, kv, directory, backup, target), /changed since capture/);
  } finally {
    for (const dir of [directory, backup]) {
      await unlink(join(dir, "rollback.json"));
      await rmdir(dir);
    }
  }
});

test("KV API follows inventory cursors and fails closed on write errors", async () => {
  const urls = [];
  const kv = createRollbackKV({ ...target, token: "test", fetchImpl: async (url, options) => {
    urls.push(String(url));
    if (options.method === "PUT") return Response.json({ success: false });
    const cursor = new URL(url).searchParams.get("cursor");
    return Response.json({ success: true, result: [{ name: cursor ? "state:new" : "state:child" }],
      result_info: { cursor: cursor ? "" : "next" } });
  } });
  assert.deepEqual((await kv.list()).map(entry => entry.name), ["state:child", "state:new"]);
  assert.match(urls[1], /cursor=next/);
  await assert.rejects(kv.write("state:child", Buffer.from("x")), /unsuccessful/);
});
