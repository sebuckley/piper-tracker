import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";
import { createLocalD1 } from "./d1TestSupport.mjs";

test("D1 tracker operations prevent lost updates and back up legacy migration", async () => {
  const db = createLocalD1();
  db.sqlite.exec(await readFile(new URL("../migrations/0001_tracker_state.sql", import.meta.url), "utf8"));
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const { trackerD1 } = await server.ssrLoadModule("/worker/trackerD1.js");
    const env = { TRACKER_DB: db };
    const record = { meta: {}, payload: { iv: Array(12).fill(1), cipher: Array(16).fill(2) } };
    const send = (method, body, extraHeaders = {}, child = "child", migration = false) => trackerD1(
      new Request(`https://worker.test/api/state/${child}${migration ? "/migrate" : ""}`, {
        method, headers: extraHeaders, body: body === undefined ? undefined : JSON.stringify(body)
      }), env, {}, child, migration
    );
    assert.equal((await send("PUT", record)).status, 428);
    const created = await send("PUT", record, { "If-None-Match": "*" });
    assert.equal(created.status, 200);
    const initialRevision = created.headers.get("ETag");
    assert.ok(initialRevision);
    assert.equal(created.headers.get("X-Tracker-Revision"), initialRevision);
    assert.equal((await send("PUT", record, { "If-None-Match": "*" })).status, 409);
    const result = await Promise.all([
      send("PUT", { ...record, meta: { winner: 1 } }, { "If-Match": initialRevision }),
      send("PUT", { ...record, meta: { winner: 2 } }, { "If-Match": initialRevision })
    ]);
    assert.deepEqual(result.map(response => response.status).sort(), [200, 409]);
    const read = await send("GET");
    assert.equal(read.status, 200);
    assert.equal(read.headers.get("X-Tracker-Storage"), "d1");
    assert.notEqual(read.headers.get("ETag"), initialRevision);
    assert.equal(read.headers.get("X-Tracker-Revision"), read.headers.get("ETag"));
    assert.ok([1, 2].includes((await read.json()).meta.winner));
    assert.equal((await send("DELETE", undefined, { "If-Match": initialRevision })).status, 409);
    assert.equal((await send("DELETE", undefined, { "If-Match": read.headers.get("ETag") })).status, 200);
    assert.deepEqual(await (await send("GET")).json(), {});

    const legacy = JSON.stringify({
      sportsClasses: [], behaviourLogs: [], achievements: [], rewards: [], routines: [],
      rewardLogs: [], sportsFeedback: [], starBalance: 0, extra: "kept"
    });
    const revision = crypto.randomUUID();
    db.sqlite.prepare("INSERT INTO tracker_state VALUES (?, ?, ?)").run("legacy", revision, legacy);
    const hash = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(legacy))).toString("hex");
    const migrated = await send("POST", { originalHash: hash, record }, { "If-Match": `"${revision}"` }, "legacy", true);
    assert.equal(migrated.status, 200);
    assert.equal(migrated.headers.get("X-Tracker-Revision"), migrated.headers.get("ETag"));
    assert.equal(db.sqlite.prepare("SELECT state FROM tracker_migration_backup WHERE child_id = ?").get("legacy").state, legacy);
    assert.equal((await send("POST", { originalHash: hash, record }, { "If-Match": `"${revision}"` }, "legacy", true)).status, 409);
    assert.equal(db.sqlite.prepare("SELECT count(*) AS count FROM tracker_migration_backup").get().count, 1);
    assert.equal((await send("PUT", { payload: { iv: [], cipher: [] } }, { "If-None-Match": "*" }, "bad")).status, 400);
    assert.equal((await send("PUT", { ...record, extra: "x".repeat(1800000) }, { "If-None-Match": "*" }, "big")).status, 413);
    assert.equal((await trackerD1(new Request("https://worker.test/api/state/child"), {}, {}, "child")).status, 503);
  } finally {
    db.sqlite.close();
    await server.close();
  }
});
