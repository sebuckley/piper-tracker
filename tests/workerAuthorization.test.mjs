import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

test("Worker denies unauthenticated, forged and cross-family requests before accessing KV", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  const originalFetch = globalThis.fetch;
  try {
    const { default: worker } = await server.ssrLoadModule("/worker/piper-worker.js");
    const values = new Map([["state:child-a", "family-a-state"], ["state:child-b", "family-b-state"]]);
    const env = {
      FIREBASE_PROJECT_ID: "test-project", FIREBASE_WEB_API_KEY: "test-key",
      TRACKER_DATA: {
        get: async key => values.get(key) ?? null,
        put: async (key, value) => values.set(key, value),
        delete: async key => values.delete(key)
      }
    };
    const profiles = {
      owner: { familyGroupId: "a", role: "owner", Admin: "user" },
      viewer: { familyGroupId: "a", role: "viewer", Admin: "user" },
      other: { familyGroupId: "b", role: "owner", Admin: "user" },
      admin: { familyGroupId: "a", role: "owner", Admin: "Super_admin" }
    };
    const fields = object => Object.fromEntries(Object.entries(object).map(([k, v]) => [k, { stringValue: v }]));
    globalThis.fetch = async (url, options) => {
      const target = new URL(url);
      if (target.host === "identitytoolkit.googleapis.com") {
        const { idToken } = JSON.parse(options.body);
        return profiles[idToken] ? Response.json({ users: [{ localId: idToken }] }) : new Response("", { status: 400 });
      }
      const token = options.headers.Authorization.slice(7);
      const parts = target.pathname.split("/");
      const id = parts.at(-1);
      if (parts.at(-2) === "users" && id === token) return Response.json({ fields: fields(profiles[id]) });
      if (parts.at(-2) === "trackerOwners") {
        const familyGroupId = { "child-a": "a", "child-b": "b" }[id];
        if (familyGroupId && profiles[token]?.familyGroupId === familyGroupId) {
          return Response.json({ fields: fields({ familyGroupId }) });
        }
      }
      return new Response("", { status: 403 });
    };
    const request = (path, token, method = "GET", body) => worker.fetch(new Request(`https://worker.test${path}`, {
      method, headers: token ? { Authorization: `Bearer ${token}` } : {}, body
    }), env);
    assert.equal((await request("/api/state/child-a")).status, 401);
    assert.equal((await request("/api/state/child-a", "forged")).status, 401);
    assert.equal((await request("/api/state/child-a", "other")).status, 403);
    assert.equal((await request("/api/state/child-b", "owner", "PUT", "overwrite")).status, 403);
    assert.equal(values.get("state:child-b"), "family-b-state");
    assert.equal((await request("/api/state/child-a", "viewer", "PUT", "overwrite")).status, 403);
    assert.equal(await (await request("/api/state/child-a", "viewer")).text(), "family-a-state");
    assert.equal((await request("/api/user/other", "owner")).status, 403);
    assert.equal((await request("/api/admin/pending/all", "owner", "DELETE")).status, 403);
    assert.equal((await request("/api/state/child-a/extra", "admin")).status, 404);
  } finally {
    globalThis.fetch = originalFetch;
    await server.close();
  }
});

test("public registration requires a functioning rate limit outside local emulators", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const { default: worker } = await server.ssrLoadModule("/worker/piper-worker.js");
    const env = {
      FIREBASE_PROJECT_ID: "test-project", FIREBASE_WEB_API_KEY: "test-key",
      INVITED_REGISTRATION_ENABLED: "true"
    };
    const send = (bindings, ip) => worker.fetch(new Request("https://worker.test/api/registration/register", {
      method: "POST",
      headers: ip ? { "CF-Connecting-IP": ip } : {},
      body: "{}"
    }), { ...env, ...bindings });
    assert.equal((await send({})).status, 503);
    assert.equal((await send({}, "192.0.2.1")).status, 503);
    assert.equal((await send({ REGISTRATION_RATE_LIMITER: { limit: async () => ({ success: true }) } }, "not-an-ip")).status, 503);
    let receivedKey;
    const limiter = { limit: async ({ key }) => { receivedKey = key; return { success: false }; } };
    assert.equal((await send({ REGISTRATION_RATE_LIMITER: limiter }, "2001:db8::1")).status, 429);
    assert.equal(receivedKey, "2001:db8::1");
    limiter.limit = async () => ({ success: true });
    assert.equal((await send({ REGISTRATION_RATE_LIMITER: limiter }, "192.0.2.1")).status, 400);
    limiter.limit = async () => { throw new Error("unavailable"); };
    assert.equal((await send({ REGISTRATION_RATE_LIMITER: limiter }, "192.0.2.1")).status, 503);
  } finally {
    await server.close();
  }
});

test("maintenance mode blocks every Worker request except CORS preflight before authorization or storage", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  const originalFetch = globalThis.fetch;
  try {
    const { default: worker } = await server.ssrLoadModule("/worker/piper-worker.js");
    let contacted = false;
    globalThis.fetch = async () => { contacted = true; throw new Error("Unexpected authorization call"); };
    const env = {
      MAINTENANCE_MODE: "true",
      TRACKER_DATA: {
        get: async () => { contacted = true; throw new Error("Unexpected storage read"); },
        put: async () => { contacted = true; throw new Error("Unexpected storage write"); }
      }
    };
    for (const [method, path] of [
      ["GET", "/"], ["GET", "/api/state/child-a"], ["PUT", "/api/state/child-a"],
      ["DELETE", "/api/state/child-a"], ["POST", "/api/state/child-a/migrate"],
      ["POST", "/api/registration/register"], ["POST", "/api/registration/tracker-reservations"],
      ["GET", "/api/templates"], ["GET", "/api/rewards"], ["POST", "/api/unknown"]
    ]) {
      const response = await worker.fetch(new Request(`https://worker.test${path}`, { method }), env);
      assert.equal(response.status, 503, `${method} ${path}`);
      assert.match((await response.json()).error, /maintenance/);
      assert.equal(response.headers.get("Cache-Control"), "no-store");
    }
    assert.equal((await worker.fetch(new Request("https://worker.test/api/state/child-a", { method: "OPTIONS" }), env)).status, 204);
    assert.equal(contacted, false);
    assert.equal((await worker.fetch(new Request("https://worker.test/"), { MAINTENANCE_MODE: "false" })).status, 200);
    assert.equal((await worker.fetch(new Request("https://worker.test/"), { MAINTENANCE_MODE: "invalid" })).status, 503);
  } finally {
    globalThis.fetch = originalFetch;
    await server.close();
  }
});
