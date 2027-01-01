import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

test("Worker client sends tokens only to approved Worker origins and detects account changes", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  const previousFetch = globalThis.fetch;
  try {
    const { workerFetch, publicWorkerFetch } = await server.ssrLoadModule("/src/utils/workerFetch.js");
    const { auth } = await server.ssrLoadModule("/src/hooks/firebaseConfig.js");
    let calls = 0;
    globalThis.fetch = async (url, options) => {
      calls++;
      assert.equal(url, "http://127.0.0.1:8787/api/templates");
      assert.equal(options.headers.get("Authorization"), "Bearer example-token");
      return new Response("[]");
    };
    auth.currentUser = { uid: "u", getIdToken: async () => "example-token" };
    await workerFetch("http://127.0.0.1:8787/api/templates");
    await assert.rejects(workerFetch("https://example.test/api/templates"), /unrecognized/);
    await assert.rejects(workerFetch("http://127.0.0.1:8787/other"), /unrecognized/);
    assert.equal(calls, 1);
    auth.currentUser = { uid: "u", getIdToken: async () => {
      auth.currentUser = null;
      return "example-token";
    } };
    await assert.rejects(workerFetch("http://127.0.0.1:8787/api/templates"), /user changed/);
    assert.equal(calls, 1);
    globalThis.fetch = async (url, options) => {
      calls++;
      assert.equal(url, "http://127.0.0.1:8787/api/registration/register");
      assert.equal(options.headers.has("Authorization"), false);
      assert.equal(options.credentials, "omit");
      assert.equal(options.redirect, "error");
      return new Response("{}");
    };
    await publicWorkerFetch("http://127.0.0.1:8787/api/registration/register", {
      headers: { Authorization: "should-not-be-sent" }
    });
    await assert.rejects(publicWorkerFetch("https://example.test/api/registration/register"), /unrecognized/);
    await assert.rejects(publicWorkerFetch("http://127.0.0.1:8787/api/templates"), /Unrecognized/);
    assert.equal(calls, 2);

    auth.currentUser = { uid: "u", getIdToken: async () => "example-token" };
    globalThis.fetch = async (_url, options) => new Promise((resolve, reject) => {
      options.signal.addEventListener("abort", () => reject(options.signal.reason), { once: true });
    });
    await assert.rejects(
      workerFetch("http://127.0.0.1:8787/api/templates", { timeoutMs: 10 }),
      error => error.name === "TimeoutError"
    );
  } finally {
    globalThis.fetch = previousFetch;
    await server.close();
  }
});
