import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { applicationDefault, deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { prepareTrackerOwnership, applyTrackerOwnership } from "./trackerOwnership.mjs";

const prompt = createInterface({ input: stdin, output: stdout });
let app;
try {
  if (!stdin.isTTY) throw new Error("Run this command in an interactive terminal.");
  if (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error("Unset emulator environment variables before using this production migration.");
  }
  const file = process.argv[2];
  if (!file) throw new Error("Provide the path to the reviewed ownership manifest.");
  const manifest = JSON.parse(await readFile(file, "utf8"));
  const projectId = (await prompt.question("Firebase project ID: ")).trim();
  if (!projectId || projectId !== manifest.projectId) throw new Error("Project ID does not match the manifest.");
  app = initializeApp({ projectId, credential: applicationDefault() });
  const db = getFirestore(app);
  const mappings = await prepareTrackerOwnership(db, manifest, projectId);
  console.log(`Validated ${mappings.length} tracker mappings for ${projectId}. No KV data will be modified.`);
  const confirmed = await prompt.question("Confirm writes are stopped, backups verified, and the complete KV inventory and ownership reviewed. Type the project ID to proceed: ");
  if (confirmed !== projectId) throw new Error("Confirmation did not match; no mappings were written.");
  await applyTrackerOwnership(db, mappings);
  console.log("Ownership mappings created or verified. Keep writes stopped until the coordinated rollout is complete.");
} catch (error) {
  console.error("Tracker ownership migration failed:", error.message);
  process.exitCode = 1;
} finally {
  prompt.close();
  if (app) await deleteApp(app);
}
