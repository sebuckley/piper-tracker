import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { randomUUID } from "node:crypto";
import { createD1Query, importTrackers } from "./trackerD1Import.mjs";

const prompt = createInterface({ input: stdin, output: stdout });
try {
  if (!stdin.isTTY) throw new Error("Run this command in an interactive terminal.");
  const accountId = (await prompt.question("Cloudflare account ID: ")).trim();
  console.log(`Using Cloudflare account ID: ${accountId.length}`);
  console.log(`Using Cloudflare API token: ${process.env.CLOUDFLARE_API_TOKEN ? "set" : "not set"}`);
  const databaseId = (await prompt.question("Empty staging D1 database ID: ")).trim();
  const query = createD1Query({ accountId, databaseId, token: process.env.CLOUDFLARE_API_TOKEN });
  console.log(`Target account: ${accountId}; staging D1 database: ${databaseId}.`);
  const confirmation = await prompt.question("This test writes and removes one synthetic row. Confirm this is the empty STAGING database by typing its database ID: ");
  if (confirmation !== databaseId) throw new Error("Confirmation did not match; no test attempted.");
  const rows = (await query("SELECT child_id FROM tracker_state LIMIT 1")).results;
  if (rows.length) throw new Error("The staging tracker table is not empty; no test attempted.");
  const childId = `staging_probe_${randomUUID().replaceAll("-", "")}`;
  const state = JSON.stringify({ payload: { iv: Array(12).fill(1), cipher: Array(16).fill(2) } });
  console.log(`Synthetic test row: ${childId}`);
  await importTrackers(query, [{ childId, familyGroupId: "staging", state }]);
  const deleted = await query("DELETE FROM tracker_state WHERE child_id = ?1 AND state = ?2", [childId, state]);
  if (deleted.meta?.changes !== 1) throw new Error("Synthetic row cleanup was not confirmed.");
  if ((await query("SELECT child_id FROM tracker_state LIMIT 1")).results.length) {
    throw new Error("The staging tracker table is not empty after the test.");
  }
  console.log("Remote parameterized import, verification and synthetic-row cleanup succeeded.");
} catch (error) {
  console.error("Staging D1 API test failed:", error.message);
  console.error("Check the staging database before retrying; a synthetic row may remain.");
  process.exitCode = 1;
} finally {
  prompt.close();
}
