import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { serviceAccessToken } from "../worker/googleService.js";

test("service account signs a scoped assertion and only sends it to Google", async () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" }
  });
  const credentials = {
    project_id: "example-project", client_email: "service@example-project.iam.gserviceaccount.com",
    private_key: privateKey, token_uri: "https://oauth2.googleapis.com/token"
  };
  const env = { FIREBASE_PROJECT_ID: credentials.project_id, GOOGLE_SERVICE_ACCOUNT: JSON.stringify(credentials) };
  let calls = 0;
  const fetcher = async (url, options) => {
    calls++;
    assert.equal(url, "https://oauth2.googleapis.com/token");
    assert.equal(options.redirect, "manual");
    const form = new URLSearchParams(options.body);
    assert.equal(form.get("grant_type"), "urn:ietf:params:oauth:grant-type:jwt-bearer");
    const [header, claims, signature] = form.get("assertion").split(".");
    assert.deepEqual(JSON.parse(Buffer.from(header, "base64url").toString()), { alg: "RS256", typ: "JWT" });
    const payload = JSON.parse(Buffer.from(claims, "base64url").toString());
    assert.equal(payload.iss, credentials.client_email);
    assert.equal(payload.aud, credentials.token_uri);
    assert.equal(payload.exp - payload.iat, 3600);
    assert.equal(payload.scope, "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit");
    assert.ok(createVerify("RSA-SHA256").update(`${header}.${claims}`).verify(publicKey, Buffer.from(signature, "base64url")));
    return Response.json({ access_token: "test-access-token" });
  };
  assert.equal(await serviceAccessToken(env, fetcher), "test-access-token");
  assert.equal(calls, 1);
  await assert.rejects(serviceAccessToken({ ...env, FIREBASE_PROJECT_ID: "another-project" }, fetcher), /Invalid service account/);
  await assert.rejects(serviceAccessToken({
    ...env, GOOGLE_SERVICE_ACCOUNT: JSON.stringify({ ...credentials, token_uri: "https://example.test" })
  }, fetcher), /Invalid service account/);
  assert.equal(calls, 1);
});

test("emulator service credentials are restricted to demo projects", async () => {
  assert.equal(await serviceAccessToken({ FIREBASE_EMULATOR_MODE: "true", FIREBASE_PROJECT_ID: "demo-example" }), "owner");
  await assert.rejects(serviceAccessToken({ FIREBASE_EMULATOR_MODE: "true", FIREBASE_PROJECT_ID: "production" }), /Invalid emulator/);
});
