import { test } from "node:test";
import assert from "node:assert/strict";
import { link, mkdtemp, readFile, rmdir, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";
import { createLocalD1 } from "./d1TestSupport.mjs";
import { mockWorkerClient } from "./workerTestSupport.mjs";
import { importTrackers } from "../scripts/trackerD1Import.mjs";
import { inspectRecovery, prepareRecovery } from "../scripts/trackerRecovery.mjs";
import { captureTracker, restoreTracker } from "../scripts/trackerRecoveryRemote.mjs";

test("queued tracker writes preserve order and conflicting edits remain recoverable", async () => {
  const db = createLocalD1();
  db.sqlite.exec(await readFile(new URL("../migrations/0001_tracker_state.sql", import.meta.url), "utf8"));
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  const oldFetch = globalThis.fetch;
  try {
    const { default: worker } = await server.ssrLoadModule("/worker/piper-worker.js");
    const { initializeNewChildTracker } = await server.ssrLoadModule("/src/utils/newChildTracker.js");
    const { createSyncSlice } = await server.ssrLoadModule("/src/store/slices/syncSlice.js");
    const { decryptPayload } = await server.ssrLoadModule("/src/utils/crypto.js");
    const { auth } = await server.ssrLoadModule("/src/hooks/firebaseConfig.js");
    globalThis.fetch = await mockWorkerClient(server, worker, { TRACKER_STORAGE: "d1", TRACKER_DB: db });
    const key = crypto.getRandomValues(new Uint8Array(32));
    await initializeNewChildTracker({
      apiBase: "http://127.0.0.1:8787", childId: "child", familyGroupId: "family",
      encryptionKey: key, userId: "user", deviceId: "device"
    });

    const makeClient = () => {
      const state = {
        activeChild: "child", familyGroupId: "family", userProfile: { uid: "user" },
        encryptionKey: key, deviceId: "device"
      };
      const set = values => Object.assign(state, typeof values === "function" ? values(state) : values);
      Object.assign(state, createSyncSlice(set, () => state));
      return state;
    };
    const rawFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      const response = await rawFetch(url, options);
      if (new URL(url).pathname !== "/api/state/child") return response;
      const headers = new Headers(response.headers);
      const etag = headers.get("ETag");
      if (etag) headers.set("ETag", `W/${etag}`);
      return new Response(response.body, { status: response.status, headers });
    };
    const first = makeClient();
    const second = makeClient();
    assert.equal(await first.loadFromKV("child"), true);
    assert.equal(await second.loadFromKV("child"), true);
    const compressedFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      const response = await compressedFetch(url, options);
      if (new URL(url).pathname !== "/api/state/child") return response;
      const headers = new Headers(response.headers);
      headers.delete("X-Tracker-Revision");
      return new Response(response.body, { status: response.status, headers });
    };
    assert.equal(await makeClient().loadFromKV("child"), false);
    globalThis.fetch = compressedFetch;
    first.starBalance = 1;
    const one = first.saveToKV("child");
    first.starBalance = 2;
    const two = first.saveToKV("child");
    assert.deepEqual(await Promise.all([one, two]), [true, true]);
    assert.equal((await decryptPayload(JSON.parse(db.sqlite.prepare("SELECT state FROM tracker_state WHERE child_id = ?").get("child").state).payload, key)).starBalance, 2);

    second.starBalance = 7;
    assert.equal(await second.saveToKV("child"), false);
    assert.match(second.trackerSaveError.message, /changed elsewhere/);
    assert.equal((await decryptPayload(JSON.parse(db.sqlite.prepare("SELECT state FROM tracker_state WHERE child_id = ?").get("child").state).payload, key)).starBalance, 2);
    const recovery = JSON.parse(await second.exportUnsavedTracker());
    assert.equal(recovery.records.length, 1);
    assert.equal((await decryptPayload(recovery.records[0].payload, key)).starBalance, 7);
    second.starBalance = 99;
    assert.equal(await second.saveToKV("child"), false);
    const originalUser = auth.currentUser;
    auth.currentUser = { uid: "other", getIdToken: async () => "test-token" };
    await assert.rejects(second.exportUnsavedTracker(), /Sign in as the account/);
    assert.throws(() => second.discardUnsavedTracker(), /Sign in as the account/);
    auth.currentUser = { ...originalUser };
    assert.equal((await decryptPayload(JSON.parse(await second.exportUnsavedTracker()).records[0].payload, key)).starBalance, 7);
    assert.equal(await second.loadFromKV("child"), false);
    second.discardUnsavedTracker();
    assert.equal(await second.loadFromKV("child"), true);
    assert.equal(second.starBalance, 2);

    const workerFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      const response = await workerFetch(url, options);
      if (new URL(url).pathname === "/api/state/child" && options?.method === "PUT") {
        throw new Error("Connection lost after request");
      }
      return response;
    };
    second.starBalance = 8;
    assert.equal(await second.saveToKV("child"), false);
    assert.match(second.trackerSaveError.message, /Connection lost/);
    assert.equal((await decryptPayload(JSON.parse(await second.exportUnsavedTracker()).records[0].payload, key)).starBalance, 8);
    assert.equal((await decryptPayload(JSON.parse(db.sqlite.prepare("SELECT state FROM tracker_state WHERE child_id = ?").get("child").state).payload, key)).starBalance, 8);

    globalThis.fetch = workerFetch;
    second.discardUnsavedTracker();
    let releaseRead;
    let readStarted;
    const started = new Promise(resolve => { readStarted = resolve; });
    const release = new Promise(resolve => { releaseRead = resolve; });
    globalThis.fetch = async (url, options) => {
      const response = await workerFetch(url, options);
      if (new URL(url).pathname === "/api/state/child" && !options?.method) {
        readStarted();
        await release;
      }
      return response;
    };
    second.starBalance = 42;
    const loading = second.loadFromKV("child");
    await started;
    auth.currentUser = { uid: "other", getIdToken: async () => "test-token" };
    releaseRead();
    assert.equal(await loading, false);
    assert.equal(second.starBalance, 42);
    first.starBalance = 12;
    assert.equal(await first.saveToKV("child"), false);
    await assert.rejects(first.exportUnsavedTracker(), /Sign in as the account/);
    assert.throws(() => first.discardUnsavedTracker(), /Sign in as the account/);
    auth.currentUser = originalUser;
    assert.equal((await decryptPayload(JSON.parse(await first.exportUnsavedTracker()).records[0].payload, key)).starBalance, 12);
  } finally {
    globalThis.fetch = oldFetch;
    db.sqlite.close();
    await server.close();
  }
});

test("offline recovery keeps both conflict copies and a stale revision cannot overwrite newer data", async () => {
  const directory = await mkdtemp(join(tmpdir(), "piper-recovery-test-"));
  const backupDirectory = await mkdtemp(join(tmpdir(), "piper-recovery-backup-test-"));
  const files = ["saved.json", "recovery.json", "key.txt", "revision.txt", "saved-decrypted.json",
    "unsaved-decrypted.json", "review-context.json", "merged.json", "merged-encrypted.json", "capture-target.json"];
  const backupFiles = ["saved.json", "recovery.json", "revision.txt", "capture-target.json"];
  const db = createLocalD1();
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  const oldFetch = globalThis.fetch;
  try {
    db.sqlite.exec(await readFile(new URL("../migrations/0001_tracker_state.sql", import.meta.url), "utf8"));
    const { default: worker } = await server.ssrLoadModule("/worker/piper-worker.js");
    const { initializeNewChildTracker } = await server.ssrLoadModule("/src/utils/newChildTracker.js");
    const { createSyncSlice } = await server.ssrLoadModule("/src/store/slices/syncSlice.js");
    const { decryptPayload } = await server.ssrLoadModule("/src/utils/crypto.js");
    globalThis.fetch = await mockWorkerClient(server, worker, { TRACKER_STORAGE: "d1", TRACKER_DB: db });
    const key = crypto.getRandomValues(new Uint8Array(32));
    await initializeNewChildTracker({
      apiBase: "http://127.0.0.1:8787", childId: "child", familyGroupId: "family",
      encryptionKey: key, userId: "user", deviceId: "device"
    });
    const client = () => {
      const state = { activeChild: "child", familyGroupId: "family", userProfile: { uid: "user" }, encryptionKey: key, deviceId: "device" };
      const set = values => Object.assign(state, typeof values === "function" ? values(state) : values);
      Object.assign(state, createSyncSlice(set, () => state));
      return state;
    };
    const first = client();
    const second = client();
    assert.equal(await first.loadFromKV("child"), true);
    assert.equal(await second.loadFromKV("child"), true);
    first.starBalance = 2;
    assert.equal(await first.saveToKV("child"), true);
    second.starBalance = 7;
    assert.equal(await second.saveToKV("child"), false);
    const recoveryText = await second.exportUnsavedTracker();
    const url = "http://127.0.0.1:8787/api/state/child";
    const headers = { Authorization: "Bearer test-token" };
    const response = await fetch(url, { headers });
    assert.match(response.headers.get("Access-Control-Expose-Headers"), /X-Tracker-Revision/i);
    const revision = response.headers.get("X-Tracker-Revision");
    const savedText = await response.text();
    const target = { accountId: "a".repeat(32), databaseId: "00000000-0000-0000-0000-000000000001" };
    const query = async (sql, params = []) => sql.startsWith("SELECT")
      ? { results: db.sqlite.prepare(sql).all(...params) }
      : { results: [], meta: { changes: Number(db.sqlite.prepare(sql).run(...params).changes) } };
    await captureTracker(query, directory, "child", "family", target);
    assert.equal(await readFile(join(directory, "saved.json"), "utf8"), savedText);
    assert.equal(await readFile(join(directory, "revision.txt"), "utf8"), revision);
    await assert.rejects(captureTracker(query, directory, "child", "family", target), /EEXIST/);
    await writeFile(join(directory, "recovery.json"), recoveryText);
    await writeFile(join(directory, "key.txt"), Buffer.from(key).toString("base64"));

    await assert.rejects(inspectRecovery(directory, "child", "other-family"), /does not match/);
    const duplicate = JSON.parse(recoveryText);
    duplicate.records.push(duplicate.records[0]);
    await writeFile(join(directory, "recovery.json"), JSON.stringify(duplicate));
    await assert.rejects(inspectRecovery(directory, "child", "family"), /exactly one record/);
    await writeFile(join(directory, "recovery.json"), recoveryText);
    await writeFile(join(directory, "key.txt"), Buffer.alloc(32).toString("base64"));
    await assert.rejects(inspectRecovery(directory, "child", "family"));
    await writeFile(join(directory, "key.txt"), Buffer.from(key).toString("base64"));
    await inspectRecovery(directory, "child", "family");
    const saved = JSON.parse(await readFile(join(directory, "saved-decrypted.json"), "utf8"));
    const unsaved = JSON.parse(await readFile(join(directory, "unsaved-decrypted.json"), "utf8"));
    assert.equal(saved.starBalance, 2);
    assert.equal(unsaved.starBalance, 7);
    await assert.rejects(inspectRecovery(directory, "child", "family"), /EEXIST/);

    await writeFile(join(directory, "merged.json"), JSON.stringify({ starBalance: 7 }));
    await assert.rejects(prepareRecovery(directory, "child", "family"), /missing a top-level field/);
    await writeFile(join(directory, "merged.json"), JSON.stringify({ ...saved, oversized: "x".repeat(1000000) }));
    await assert.rejects(prepareRecovery(directory, "child", "family"), /exceeds the storage size limit/);
    await writeFile(join(directory, "merged.json"), JSON.stringify({ ...saved, starBalance: unsaved.starBalance }));
    await writeFile(join(directory, "revision.txt"), '"00000000-0000-0000-0000-000000000000"');
    await assert.rejects(prepareRecovery(directory, "child", "family"), /reviewed inputs or revision changed/);
    await writeFile(join(directory, "revision.txt"), revision);
    await writeFile(join(directory, "unsaved-decrypted.json"), JSON.stringify({ ...unsaved, starBalance: 9 }));
    await assert.rejects(prepareRecovery(directory, "child", "family"), /reviewed inputs or revision changed/);
    await writeFile(join(directory, "unsaved-decrypted.json"), JSON.stringify(unsaved));
    await prepareRecovery(directory, "child", "family");
    const mergedText = await readFile(join(directory, "merged-encrypted.json"), "utf8");
    assert.equal((await decryptPayload(JSON.parse(mergedText).payload, key)).starBalance, 7);
    await assert.rejects(prepareRecovery(directory, "child", "family"), /EEXIST/);

    for (const file of backupFiles) await writeFile(join(backupDirectory, file), await readFile(join(directory, file)));
    await assert.rejects(restoreTracker(query, directory, directory, "child", "family", target), /separate directory/);
    await assert.rejects(restoreTracker(query, directory, backupDirectory, "child", "family",
      { ...target, databaseId: "00000000-0000-0000-0000-000000000002" }), /target does not match/);
    await writeFile(join(backupDirectory, "saved.json"), "changed");
    await assert.rejects(restoreTracker(query, directory, backupDirectory, "child", "family", target), /backup does not match/);
    await writeFile(join(backupDirectory, "saved.json"), savedText);
    await unlink(join(backupDirectory, "saved.json"));
    await link(join(directory, "saved.json"), join(backupDirectory, "saved.json"));
    await assert.rejects(restoreTracker(query, directory, backupDirectory, "child", "family", target), /not a separate file/);
    await unlink(join(backupDirectory, "saved.json"));
    await writeFile(join(backupDirectory, "saved.json"), savedText);
    const altered = JSON.parse(mergedText);
    altered.meta.updatedBy = "unreviewed";
    await writeFile(join(directory, "merged-encrypted.json"), JSON.stringify(altered));
    await assert.rejects(restoreTracker(query, directory, backupDirectory, "child", "family", target), /does not match the reviewed merge/);
    await writeFile(join(directory, "merged-encrypted.json"), mergedText);
    const race = async (sql, params) => sql.startsWith("UPDATE")
      ? { results: [], meta: { changes: 0 } }
      : query(sql, params);
    await assert.rejects(restoreTracker(race, directory, backupDirectory, "child", "family", target), /no restore was applied/);
    const uncertain = async (sql, params) => {
      if (sql.startsWith("UPDATE")) throw new Error("Synthetic network error");
      return query(sql, params);
    };
    await assert.rejects(restoreTracker(uncertain, directory, backupDirectory, "child", "family", target), /result is uncertain/);
    assert.equal(db.sqlite.prepare("SELECT state FROM tracker_state WHERE child_id = ?").get("child").state, savedText);
    await restoreTracker(query, directory, backupDirectory, "child", "family", target);
    assert.equal((await decryptPayload(JSON.parse(db.sqlite.prepare("SELECT state FROM tracker_state WHERE child_id = ?").get("child").state).payload, key)).starBalance, 7);
    await assert.rejects(restoreTracker(query, directory, backupDirectory, "child", "family", target), /changed since review/);
    assert.equal((await fetch(url, { method: "PUT", headers: { ...headers, "If-Match": revision }, body: savedText })).status, 409);
    assert.equal((await decryptPayload(JSON.parse(db.sqlite.prepare("SELECT state FROM tracker_state WHERE child_id = ?").get("child").state).payload, key)).starBalance, 7);
    db.sqlite.prepare("UPDATE tracker_state SET state = ?, revision = ? WHERE child_id = ?").run(savedText, revision.slice(1, -1), "child");
    let updateAttempts = 0;
    const lostResponse = async (sql, params) => {
      const result = await query(sql, params);
      if (sql.startsWith("UPDATE")) {
        updateAttempts++;
        throw new Error("Synthetic connection loss after write");
      }
      return result;
    };
    await assert.rejects(restoreTracker(lostResponse, directory, backupDirectory, "child", "family", target), /result is uncertain/);
    assert.equal(updateAttempts, 1);
    assert.equal(db.sqlite.prepare("SELECT state FROM tracker_state WHERE child_id = ?").get("child").state, mergedText);
    assert.equal(await readFile(join(directory, "saved.json"), "utf8"), savedText);
    assert.equal(await readFile(join(directory, "recovery.json"), "utf8"), recoveryText);
  } finally {
    globalThis.fetch = oldFetch;
    db.sqlite.close();
    await server.close();
    for (const file of files) {
      try { await unlink(join(directory, file)); } catch (error) { if (error.code !== "ENOENT") throw error; }
    }
    for (const file of backupFiles) {
      try { await unlink(join(backupDirectory, file)); } catch (error) { if (error.code !== "ENOENT") throw error; }
    }
    await rmdir(directory);
    await rmdir(backupDirectory);
  }
});

test("a synthetic rollback retains D1 changes when the current state is copied back to KV", async () => {
  const db = createLocalD1();
  db.sqlite.exec(await readFile(new URL("../migrations/0001_tracker_state.sql", import.meta.url), "utf8"));
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  const oldFetch = globalThis.fetch;
  const values = new Map();
  const kv = {
    async get(key) { return values.get(key) ?? null; },
    async put(key, value) { values.set(key, value); }
  };
  try {
    const { default: worker } = await server.ssrLoadModule("/worker/piper-worker.js");
    const { initializeNewChildTracker } = await server.ssrLoadModule("/src/utils/newChildTracker.js");
    const { createSyncSlice } = await server.ssrLoadModule("/src/store/slices/syncSlice.js");
    const key = crypto.getRandomValues(new Uint8Array(32));
    globalThis.fetch = await mockWorkerClient(server, worker, { TRACKER_STORAGE: "kv", TRACKER_DATA: kv });
    await initializeNewChildTracker({
      apiBase: "http://127.0.0.1:8787", childId: "child", familyGroupId: "family",
      encryptionKey: key, userId: "user", deviceId: "device"
    });
    const original = await kv.get("state:child");
    const query = async (sql, params = []) => {
      if (sql.startsWith("SELECT")) return { results: db.sqlite.prepare(sql).all(...params) };
      return { results: [], meta: { changes: Number(db.sqlite.prepare(sql).run(...params).changes) } };
    };
    await importTrackers(query, [{ childId: "child", familyGroupId: "family", state: original }]);
    assert.equal(db.sqlite.prepare("SELECT state FROM tracker_state WHERE child_id = ?").get("child").state, original);
    const makeClient = () => {
      const state = {
        activeChild: "child", familyGroupId: "family", userProfile: { uid: "user" },
        encryptionKey: key, deviceId: "device"
      };
      const set = values => Object.assign(state, typeof values === "function" ? values(state) : values);
      Object.assign(state, createSyncSlice(set, () => state));
      return state;
    };
    globalThis.fetch = await mockWorkerClient(server, worker, { TRACKER_STORAGE: "d1", TRACKER_DB: db });
    const d1Client = makeClient();
    assert.equal(await d1Client.loadFromKV("child"), true);
    d1Client.starBalance = 17;
    assert.equal(await d1Client.saveToKV("child"), true);
    const current = db.sqlite.prepare("SELECT state FROM tracker_state WHERE child_id = ?").get("child").state;
    assert.notEqual(current, original);
    await kv.put("state:child", current);
    assert.equal(await kv.get("state:child"), current);

    globalThis.fetch = await mockWorkerClient(server, worker, { TRACKER_STORAGE: "kv", TRACKER_DATA: kv });
    const rolledBackClient = makeClient();
    assert.equal(await rolledBackClient.loadFromKV("child"), true);
    assert.equal(rolledBackClient.starBalance, 17);
  } finally {
    globalThis.fetch = oldFetch;
    db.sqlite.close();
    await server.close();
  }
});
