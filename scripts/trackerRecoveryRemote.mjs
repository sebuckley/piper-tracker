import { randomUUID } from "node:crypto";
import { readFile, realpath, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { createD1Query } from "./trackerD1Import.mjs";
import { checkIdentity, verifyPreparedRecovery } from "./trackerRecovery.mjs";

const idPattern = /^[A-Za-z0-9_-]+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function readTracker(query, childId, familyGroupId) {
  if (typeof childId !== "string" || !idPattern.test(childId) ||
      typeof familyGroupId !== "string" || !idPattern.test(familyGroupId)) {
    throw new Error("Invalid child or family ID.");
  }
  const rows = (await query("SELECT state, revision FROM tracker_state WHERE child_id = ?1", [childId])).results;
  if (rows.length !== 1 || typeof rows[0].state !== "string" || !uuidPattern.test(rows[0].revision)) {
    throw new Error("Tracker row or revision is missing or invalid.");
  }
  let record;
  try {
    record = JSON.parse(rows[0].state);
  } catch {
    throw new Error("Saved tracker is not valid JSON.");
  }
  checkIdentity(record, childId, familyGroupId);
  return rows[0];
}

export async function captureTracker(query, directory, childId, familyGroupId, target) {
  const row = await readTracker(query, childId, familyGroupId);
  await writeFile(join(directory, "saved.json"), row.state, { encoding: "utf8", flag: "wx", mode: 0o600 });
  await writeFile(join(directory, "revision.txt"), `"${row.revision}"`, { encoding: "utf8", flag: "wx", mode: 0o600 });
  await writeFile(join(directory, "capture-target.json"), JSON.stringify({ ...target, childId, familyGroupId }), {
    encoding: "utf8", flag: "wx", mode: 0o600
  });
}

export async function restoreTracker(query, directory, backupDirectory, childId, familyGroupId, target) {
  const workingPath = await realpath(directory);
  const backupPath = await realpath(backupDirectory);
  const between = relative(workingPath, backupPath);
  const inside = path => path && path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path);
  if (!between || inside(between) || inside(relative(backupPath, workingPath))) {
    throw new Error("The independent backup must be in a separate directory.");
  }
  const { savedText, revision, preparedText } = await verifyPreparedRecovery(directory, childId, familyGroupId);
  for (const name of ["saved.json", "recovery.json", "revision.txt", "capture-target.json"]) {
    const workingFile = join(directory, name);
    const backupFile = join(backupDirectory, name);
    const [working, backup, workingReal, backupReal, workingStat, backupStat] = await Promise.all([
      readFile(workingFile), readFile(backupFile), realpath(workingFile), realpath(backupFile), stat(workingFile), stat(backupFile)
    ]);
    if (workingReal === backupReal ||
        (workingStat.ino && workingStat.dev === backupStat.dev && workingStat.ino === backupStat.ino)) {
      throw new Error(`Independent backup is not a separate file: ${name}.`);
    }
    if (!working.equals(backup)) throw new Error(`Independent backup does not match ${name}.`);
  }
  let capture;
  try {
    capture = JSON.parse(await readFile(join(directory, "capture-target.json"), "utf8"));
  } catch {
    throw new Error("Capture target is invalid; no restore attempted.");
  }
  if (!capture || typeof capture !== "object" || capture.accountId !== target.accountId || capture.databaseId !== target.databaseId ||
      capture.childId !== childId || capture.familyGroupId !== familyGroupId) {
    throw new Error("The target does not match the reviewed capture; no restore attempted.");
  }
  const current = await readTracker(query, childId, familyGroupId);
  const expected = revision.slice(1, -1);
  if (current.revision !== expected || current.state !== savedText) {
    throw new Error("Saved tracker changed since review; no restore attempted.");
  }
  const newRevision = randomUUID();
  let result;
  try {
    result = await query(
      "UPDATE tracker_state SET state = ?1, revision = ?2 WHERE child_id = ?3 AND revision = ?4 AND state = ?5",
      [preparedText, newRevision, childId, expected, savedText]
    );
  } catch {
    throw new Error("Restore result is uncertain. Keep writes stopped and inspect D1 before any retry.");
  }
  if (!Number.isInteger(result.meta?.changes)) {
    throw new Error("Restore result is uncertain. Keep writes stopped and inspect D1 before any retry.");
  }
  if (result.meta.changes === 0) throw new Error("Saved tracker changed; no restore was applied.");
  if (result.meta.changes !== 1) {
    throw new Error("Restore result is uncertain. Keep writes stopped and inspect D1 before any retry.");
  }
  let confirmed;
  try {
    confirmed = await readTracker(query, childId, familyGroupId);
  } catch {
    throw new Error("Restore could not be verified. Keep writes stopped and inspect D1.");
  }
  if (confirmed.state !== preparedText || confirmed.revision !== newRevision) {
    throw new Error("Restore could not be verified. Keep writes stopped and inspect D1.");
  }
}

async function privateDirectory(path) {
  const directory = await realpath(path);
  const repo = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
  const fromRepo = relative(repo, directory);
  if (!fromRepo || (fromRepo !== ".." && !fromRepo.startsWith(`..${sep}`) && !isAbsolute(fromRepo))) {
    throw new Error("Recovery and backup directories must be outside the repository.");
  }
  return directory;
}

async function run() {
  if (!stdin.isTTY) throw new Error("Run this command in an interactive terminal.");
  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    const action = (await prompt.question("Action (capture or restore): ")).trim();
    if (!["capture", "restore"].includes(action)) throw new Error("Unknown action.");
    const directory = await privateDirectory((await prompt.question("Private recovery directory: ")).trim());
    const backupDirectory = action === "restore"
      ? await privateDirectory((await prompt.question("Independent private backup directory: ")).trim())
      : null;
    const childId = (await prompt.question("Reviewed child ID: ")).trim();
    const familyId = (await prompt.question("Reviewed family ID: ")).trim();
    const accountId = (await prompt.question("Cloudflare account ID: ")).trim();
    const databaseId = (await prompt.question("D1 database ID: ")).trim();
    const query = createD1Query({ accountId, databaseId, token: process.env.CLOUDFLARE_API_TOKEN });
    const target = { accountId, databaseId };
    console.log(`Target account: ${accountId}; D1 database: ${databaseId}; child: ${childId}.`);
    const expected = `${action.toUpperCase()} ${databaseId}`;
    const backupWarning = action === "restore" ? ", and private backups are independently verified" : "";
    const confirmation = await prompt.question(
      `Confirm the target and trusted ownership, all writes are stopped${backupWarning}. Type ${expected}: `
    );
    if (confirmation !== expected) throw new Error("Confirmation did not match; no action attempted.");
    if (action === "capture") {
      await captureTracker(query, directory, childId, familyId, target);
      console.log("Current encrypted tracker and revision captured. No remote data was changed.");
    } else {
      await restoreTracker(query, directory, backupDirectory, childId, familyId, target);
      console.log("Conditional restore verified. Keep backups private and verify in the app before resuming writes.");
    }
  } finally {
    prompt.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch(error => {
    console.error("Recovery stopped:", error.message);
    process.exitCode = 1;
  });
}
