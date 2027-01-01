import { test } from "node:test";
import assert from "node:assert/strict";
import { profileImageService } from "../worker/profileImageService.js";

const principal = {
  uid: "user-1",
  familyId: "family-1",
  role: "owner",
  admin: "user",
};

function r2Store() {
  const values = new Map();
  return {
    values,
    async put(key, value, options) { values.set(key, { body: new Uint8Array(value), httpMetadata: options?.httpMetadata || {} }); },
    async get(key) { return values.get(key) || null; },
    async delete(key) { values.delete(key); },
  };
}

test("profile image service stores a validated private user image", async () => {
  const bucket = r2Store();
  const writes = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    const target = String(url);
    if (target.includes(":beginTransaction")) return Response.json({ transaction: "tx" });
    if (target.includes(":batchGet")) return Response.json([{
      found: {
        name: JSON.parse(options.body).documents[0],
        fields: { uid: { stringValue: "user-1" } }
      }
    }]);
    if (target.includes(":commit")) {
      writes.push(JSON.parse(options.body));
      return Response.json({});
    }
    if (target.includes(":rollback")) return Response.json({});
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const response = await profileImageService(
      new Request("https://worker.test/api/profile-images/user/user-1", {
        method: "PUT",
        headers: { "Content-Type": "image/png" },
        body: png,
      }),
      {
        FIREBASE_EMULATOR_MODE: "true",
        FIREBASE_PROJECT_ID: "demo-piper-media",
        PROFILE_MEDIA: bucket,
      },
      principal,
      "/api/profile-images/user/user-1"
    );
    assert.equal(response.status, 200);
    assert.match((await response.json()).avatarUrl, /\/api\/profile-images\/user\/user-1/);
    assert.equal(bucket.values.size, 1);
    assert.equal(writes.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("profile image service rejects spoofed and oversized images", async () => {
  for (const [body, type, expected] of [
    [new Uint8Array([1, 2, 3]), "image/png", 400],
    [new Uint8Array(2 * 1024 * 1024 + 1), "image/png", 413],
    [new TextEncoder().encode("<svg/>"), "image/svg+xml", 400],
  ]) {
    const response = await profileImageService(
      new Request("https://worker.test/api/profile-images/user/user-1", {
        method: "PUT",
        headers: { "Content-Type": type },
        body,
      }),
      {
        FIREBASE_EMULATOR_MODE: "true",
        FIREBASE_PROJECT_ID: "demo-piper-media",
        PROFILE_MEDIA: r2Store(),
      },
      principal,
      "/api/profile-images/user/user-1"
    );
    assert.equal(response.status, expected);
  }
});

test("users cannot upload another user's profile image", async () => {
  const response = await profileImageService(
    new Request("https://worker.test/api/profile-images/user/other", {
      method: "PUT",
      headers: { "Content-Type": "image/png" },
      body: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    }),
    {
      FIREBASE_EMULATOR_MODE: "true",
      FIREBASE_PROJECT_ID: "demo-piper-media",
      PROFILE_MEDIA: r2Store(),
    },
    principal,
    "/api/profile-images/user/other"
  );
  assert.equal(response.status, 403);
});
