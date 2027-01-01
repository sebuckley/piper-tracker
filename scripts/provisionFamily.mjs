import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { applicationDefault, deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { provisionFamily } from "./provisionFamilyCore.mjs";

const prompt = createInterface({ input: stdin, output: stdout });
let app;
try {
  if (!stdin.isTTY) throw new Error("Run this command in an interactive terminal.");
  const projectId = (await prompt.question("Firebase project ID: ")).trim();
  const email = (await prompt.question("Invited user's email: ")).trim();
  const firstName = (await prompt.question("First name: ")).trim();
  const lastName = (await prompt.question("Last name: ")).trim();
  const familyName = (await prompt.question("Family name: ")).trim();
  if (!projectId || !email || !firstName || !lastName || !familyName) {
    throw new Error("All fields are required; no account was created.");
  }
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error("Emulator environment variables are set. Unset them before using this production provisioning command.");
  }
  const confirmation = await prompt.question(`This creates a real Auth account and Firestore family in project "${projectId}". Type the project ID to confirm: `);
  if (confirmation !== projectId) throw new Error("Project confirmation did not match; no account was created.");
  app = initializeApp({ credential: applicationDefault(), projectId });
  const { uid, familyGroupId } = await provisionFamily({
    auth: getAuth(app), db: getFirestore(app), email, firstName, lastName, familyName
  });
  console.log(`Created user ${uid} and family ${familyGroupId}.`);
  console.log("Ask the invited user to use 'Forgot your password?' on the login page to set their own password.");
} catch (error) {
  console.error("Family provisioning failed:", error.message);
  if (error.cause) console.error("Cause:", error.cause.message);
  process.exitCode = 1;
} finally {
  prompt.close();
  if (app) await deleteApp(app);
}
