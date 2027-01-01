import { readFile, realpath, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { decryptPayload, encryptPayload } from "../src/utils/crypto.js";

const idPattern = /^[A-Za-z0-9_-]+$/;
const revisionPattern = /^"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"$/;
const maxBytes = 1800000;

function object(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function checkIdentity(record, childId, familyGroupId) {
  if (!object(record) || !object(record.meta) ||
      record.meta.childId !== childId || record.meta.familyGroupId !== familyGroupId) {
    throw new Error("Tracker child or family does not match the reviewed identity.");
  }
  const { iv, cipher } = record.payload || {};
  const byte = value => Number.isInteger(value) && value >= 0 && value <= 255;
  if (!Array.isArray(iv) || iv.length !== 12 || !iv.every(byte) ||
      !Array.isArray(cipher) || cipher.length < 16 || !cipher.every(byte)) {
    throw new Error("Tracker encrypted payload is invalid.");
  }
}

function parseKey(text) {
  const encoded = text.trim();
  if (!/^[A-Za-z0-9+/]{43}=$/.test(encoded)) throw new Error("Family key must be a base64-encoded 256-bit key.");
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32 || key.toString("base64") !== encoded) throw new Error("Family key is invalid.");
  return key;
}

function hash(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

async function readJson(path) {
  const text = await readFile(path, "utf8");
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("A recovery input is not valid JSON.");
  }
}

async function loadInputs(directory, childId, familyGroupId) {
  if (typeof childId !== "string" || !idPattern.test(childId) ||
      typeof familyGroupId !== "string" || !idPattern.test(familyGroupId)) {
    throw new Error("Invalid child or family ID.");
  }
  const [savedText, recovery, keyText, revisionText] = await Promise.all([
    readFile(join(directory, "saved.json"), "utf8"),
    readJson(join(directory, "recovery.json")),
    readFile(join(directory, "key.txt"), "utf8"),
    readFile(join(directory, "revision.txt"), "utf8")
  ]);
  let saved;
  try {
    saved = JSON.parse(savedText);
  } catch {
    throw new Error("A recovery input is not valid JSON.");
  }
  const revision = revisionText.trim();
  if (!revisionPattern.test(revision)) throw new Error("The saved D1 revision is missing or invalid.");
  if (!object(recovery) || recovery.version !== 1 || !Array.isArray(recovery.records)) {
    throw new Error("Recovery export format is invalid.");
  }
  const matches = recovery.records.filter(record => record?.meta?.childId === childId);
  if (matches.length !== 1) throw new Error("Recovery export must contain exactly one record for this child.");
  const unsaved = matches[0];
  checkIdentity(saved, childId, familyGroupId);
  checkIdentity(unsaved, childId, familyGroupId);
  const key = parseKey(keyText);
  const savedState = await decryptPayload(saved.payload, key);
  const unsavedState = await decryptPayload(unsaved.payload, key);
  if (!object(savedState) || !object(unsavedState)) throw new Error("Decrypted tracker state is invalid.");
  return { saved, savedText, savedState, unsavedState, key, revision, savedHash: hash(saved), recoveryHash: hash(recovery) };
}

async function writeNew(path, value, pretty = true) {
  await writeFile(path, JSON.stringify(value, null, pretty ? 2 : 0), { encoding: "utf8", flag: "wx", mode: 0o600 });
}

export async function inspectRecovery(directory, childId, familyGroupId) {
  const { savedState, unsavedState, revision, savedHash, recoveryHash } = await loadInputs(directory, childId, familyGroupId);
  await writeNew(join(directory, "saved-decrypted.json"), savedState);
  await writeNew(join(directory, "unsaved-decrypted.json"), unsavedState);
  await writeNew(join(directory, "review-context.json"), { childId, familyGroupId, revision, savedHash, recoveryHash });
}

async function reviewedRecovery(directory, childId, familyGroupId) {
  const input = await loadInputs(directory, childId, familyGroupId);
  const { savedState, unsavedState, revision, savedHash, recoveryHash } = input;
  const [context, reviewedSaved, reviewedUnsaved] = await Promise.all([
    readJson(join(directory, "review-context.json")),
    readJson(join(directory, "saved-decrypted.json")),
    readJson(join(directory, "unsaved-decrypted.json"))
  ]);
  if (!object(context) || context.childId !== childId || context.familyGroupId !== familyGroupId ||
      context.revision !== revision || context.savedHash !== savedHash || context.recoveryHash !== recoveryHash ||
      hash(reviewedSaved) !== hash(savedState) || hash(reviewedUnsaved) !== hash(unsavedState)) {
    throw new Error("The reviewed inputs or revision changed. Start a new recovery review.");
  }
  const merged = await readJson(join(directory, "merged.json"));
  if (!object(merged)) throw new Error("Merged tracker must be a JSON object.");
  for (const field of new Set([...Object.keys(savedState), ...Object.keys(unsavedState)])) {
    if (!Object.hasOwn(merged, field)) throw new Error(`Merged tracker is missing a top-level field: ${field}.`);
  }
  return { ...input, merged };
}

export async function prepareRecovery(directory, childId, familyGroupId) {
  const { saved, key, merged } = await reviewedRecovery(directory, childId, familyGroupId);
  const payload = await encryptPayload(merged, key);
  const record = { ...saved, payload };
  if (Buffer.byteLength(JSON.stringify(record)) > maxBytes) throw new Error("Merged tracker exceeds the storage size limit.");
  const verified = await decryptPayload(payload, key);
  if (JSON.stringify(verified) !== JSON.stringify(merged)) throw new Error("Encrypted merged tracker did not verify.");
  await writeNew(join(directory, "merged-encrypted.json"), record, false);
}

export async function verifyPreparedRecovery(directory, childId, familyGroupId) {
  const { saved, savedText, key, revision, merged } = await reviewedRecovery(directory, childId, familyGroupId);
  const preparedText = await readFile(join(directory, "merged-encrypted.json"), "utf8");
  if (Buffer.byteLength(preparedText) > maxBytes) throw new Error("Merged tracker exceeds the storage size limit.");
  let prepared;
  try {
    prepared = JSON.parse(preparedText);
  } catch {
    throw new Error("Prepared tracker is not valid JSON.");
  }
  checkIdentity(prepared, childId, familyGroupId);
  if (hash({ ...prepared, payload: saved.payload }) !== hash(saved) ||
      hash(await decryptPayload(prepared.payload, key)) !== hash(merged)) {
    throw new Error("Prepared tracker does not match the reviewed merge.");
  }
  return { savedText, revision, preparedText };
}

async function run() {
  if (!stdin.isTTY) throw new Error("Run this command in an interactive terminal.");
  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    const action = (await prompt.question("Action (inspect or prepare): ")).trim();
    if (!["inspect", "prepare"].includes(action)) throw new Error("Unknown action.");
    const directory = await realpath((await prompt.question("Private recovery directory: ")).trim());
    const repo = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
    const fromRepo = relative(repo, directory);
    if (!fromRepo || (fromRepo !== ".." && !fromRepo.startsWith(`..${sep}`) && !isAbsolute(fromRepo))) {
      throw new Error("Recovery directory must be outside the repository.");
    }
    const childId = (await prompt.question("Reviewed child ID: ")).trim();
    const familyId = (await prompt.question("Reviewed family ID: ")).trim();
    const warning = action === "inspect"
      ? "This writes sensitive decrypted data to the directory. Confirm it has private access permissions. Type INSPECT: "
      : "This prepares an encrypted file only; it does not restore anything. Type PREPARE: ";
    const confirmation = await prompt.question(warning);
    if (confirmation !== action.toUpperCase()) throw new Error("Confirmation did not match; no output written.");
    if (action === "inspect") await inspectRecovery(directory, childId, familyId);
    else await prepareRecovery(directory, childId, familyId);
    console.log("Completed. No remote data was changed. Keep all recovery files private.");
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
