import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { createD1Query, importTrackers, prepareImport } from "./trackerD1Import.mjs";

const prompt = createInterface({ input: stdin, output: stdout });
try {
  if (!stdin.isTTY) throw new Error("Run this command in an interactive terminal.");
  if (!process.argv[2]) throw new Error("Provide the path to the reviewed private manifest.");
  const records = await prepareImport(process.argv[2]);
  const accountId = (await prompt.question("Cloudflare account ID: ")).trim();
  const databaseId = (await prompt.question("D1 database ID: ")).trim();
  const query = createD1Query({ accountId, databaseId, token: process.env.CLOUDFLARE_API_TOKEN });
  console.log(`Validated ${records.length} tracker backup(s). Target account: ${accountId}; D1 database: ${databaseId}.`);
  const confirmation = await prompt.question("Confirm writes are stopped, backups independently verified, inventory and ownership reviewed, and this is the intended empty D1 database. Type the D1 database ID to proceed: ");
  if (confirmation !== databaseId) throw new Error("Confirmation did not match; no import attempted.");
  await importTrackers(query, records);
  console.log("Every reviewed tracker matches D1 and no extra tracker rows were found. Keep writes stopped until the coordinated rollout is complete.");
} catch (error) {
  console.error("D1 import failed:", error.message);
  process.exitCode = 1;
} finally {
  prompt.close();
}
