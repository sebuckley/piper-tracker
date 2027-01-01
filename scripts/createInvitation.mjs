import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { applicationDefault, deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createInvitation } from "./invitations.mjs";

const prompt = createInterface({ input: stdin, output: stdout });
let app;
try {
  if (!stdin.isTTY) throw new Error("Run this command in an interactive terminal.");
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error("Unset Firebase emulator environment variables before creating a production invitation.");
  }
  const projectId = (await prompt.question("Firebase project ID: ")).trim();
  if (!projectId) throw new Error("A project ID is required.");
  const confirmation = await prompt.question(`This creates a real invitation in "${projectId}". Type the project ID to confirm: `);
  if (confirmation !== projectId) throw new Error("Project confirmation did not match; no invitation was created.");
  app = initializeApp({ credential: applicationDefault(), projectId });
  const { key, expiresAt } = await createInvitation(getFirestore(app));
  console.log(`Invitation key (shown once): ${key}`);
  console.log(`Expires: ${new Date(expiresAt).toISOString()}`);
  console.log("Share this key privately. Live registration is not yet enabled.");
} catch (error) {
  console.error("Could not create invitation:", error.message);
  process.exitCode = 1;
} finally {
  prompt.close();
  if (app) await deleteApp(app);
}
