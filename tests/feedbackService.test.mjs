import { test } from "node:test";
import assert from "node:assert/strict";
import { feedbackService } from "../worker/feedbackService.js";

const principal = {
  uid: "user-1",
  email: "parent@example.test",
  familyId: "family-1",
  role: "owner",
  admin: "user",
};

function r2Store() {
  const values = new Map();
  return {
    values,
    async put(key, value, options) {
      values.set(key, {
        body: new Uint8Array(value),
        httpMetadata: options?.httpMetadata || {},
      });
    },
    async get(key) {
      return values.get(key) || null;
    },
    async delete(key) {
      values.delete(key);
    },
  };
}

test("feedback service validates screenshots and stores private metadata", async () => {
  const bucket = r2Store();
  const firestoreWrites = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    const target = String(url);
    if (target.includes(":beginTransaction")) {
      return new Response(JSON.stringify({ transaction: "tx" }), { status: 200 });
    }
    if (target.includes(":commit")) {
      const body = JSON.parse(options.body);
      firestoreWrites.push(body);
      return new Response("{}", { status: 200 });
    }
    if (target.includes(":runQuery")) return Response.json([]);
    if (target.includes(":rollback")) return new Response("{}", { status: 200 });
    if (target.includes("oauth2.googleapis.com/token")) {
      throw new Error("Non-emulator token request was not expected.");
    }
    throw new Error(`Unexpected request: ${url}`);
  };

  try {
    const form = new FormData();
    form.set("category", "problem");
    form.set("description", "A button did not respond.");
    form.set("route", "/calendar");
    form.set("appVersion", "1.2.3");
    form.set("contactPermission", "true");
    form.set(
      "screenshot",
      new File(
        [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
        "screen.png",
        { type: "image/png" }
      )
    );

    const response = await feedbackService(
      new Request("https://worker.test/api/feedback", { method: "POST", body: form }),
      {
        FIREBASE_EMULATOR_MODE: "true",
        FIREBASE_PROJECT_ID: "demo-piper-feedback",
        FEEDBACK_SCREENSHOTS: bucket,
      },
      principal,
      "/api/feedback"
    );

    assert.equal(response.status, 201);
    const data = await response.json();
    assert.equal(data.route, "/calendar");
    assert.equal(data.userId, "user-1");
    assert.equal(data.status, "new");
    assert.equal(data.hasScreenshot, true);
    assert.equal(bucket.values.size, 1);
    assert.equal(firestoreWrites.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("feedback rejects invalid and oversized screenshots", async () => {
  const base = {
    FIREBASE_EMULATOR_MODE: "true",
    FIREBASE_PROJECT_ID: "demo-piper-feedback",
    FEEDBACK_SCREENSHOTS: r2Store(),
  };
  for (const file of [
    new File(["not-an-image"], "screen.txt", { type: "text/plain" }),
    new File([new Uint8Array(3 * 1024 * 1024 + 1)], "large.png", { type: "image/png" }),
    new File([new Uint8Array([1, 2, 3, 4])], "spoofed.png", { type: "image/png" }),
  ]) {
    const form = new FormData();
    form.set("category", "problem");
    form.set("description", "A problem");
    form.set("route", "/chores");
    form.set("appVersion", "1.0.0");
    form.set("screenshot", file);
    const response = await feedbackService(
      new Request("https://worker.test/api/feedback", { method: "POST", body: form }),
      base,
      principal,
      "/api/feedback"
    );
    assert.ok([400, 413].includes(response.status));
  }
});

test("description-only feedback does not require screenshot storage", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes(":beginTransaction")) {
      return new Response(JSON.stringify({ transaction: "tx" }), { status: 200 });
    }
    if (String(url).includes(":commit")) return new Response("{}", { status: 200 });
    if (String(url).includes(":rollback")) return new Response("{}", { status: 200 });
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const form = new FormData();
    form.set("category", "positive");
    form.set("description", "Everything worked.");
    form.set("route", "/");
    form.set("appVersion", "1.0.0");
    const response = await feedbackService(
      new Request("https://worker.test/api/feedback", { method: "POST", body: form }),
      {
        FIREBASE_EMULATOR_MODE: "true",
        FIREBASE_PROJECT_ID: "demo-piper-feedback",
      },
      principal,
      "/api/feedback"
    );
    assert.equal(response.status, 201);
    assert.equal((await response.json()).hasScreenshot, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("super admin tester endpoint updates only the submitted account", async () => {
  const originalFetch = globalThis.fetch;
  const committed = [];
  globalThis.fetch = async (url, options = {}) => {
    const target = String(url);
    if (target.includes(":beginTransaction")) {
      return Response.json({ transaction: "tx" });
    }
    if (target.includes(":batchGet")) {
      const body = JSON.parse(options.body);
      const name = body.documents[0];
      if (name.endsWith("/feedback/feedback-1")) {
        return Response.json([{
          found: {
            name,
            fields: {
              userId: { stringValue: "user-1" },
              status: { stringValue: "new" },
              category: { stringValue: "problem" },
              description: { stringValue: "Test" },
              route: { stringValue: "/calendar" },
              appVersion: { stringValue: "1.0.0" },
              submittedAt: { integerValue: "123" },
              updatedAt: { integerValue: "123" },
              familyId: { stringValue: "family-1" },
              contactPermission: { booleanValue: false },
            },
          },
        }]);
      }
      if (name.endsWith("/users/user-1")) {
        return Response.json([{
          found: { name, fields: { uid: { stringValue: "user-1" } } },
        }]);
      }
      throw new Error(`Unexpected document: ${name}`);
    }
    if (target.includes(":commit")) {
      committed.push(JSON.parse(options.body));
      return Response.json({});
    }
    if (target.includes(":rollback")) return Response.json({});
    throw new Error(`Unexpected request: ${url}`);
  };
  try {
    const response = await feedbackService(
      new Request("https://worker.test/api/feedback/feedback-1/tester", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ betaTester: true }),
      }),
      {
        FIREBASE_EMULATOR_MODE: "true",
        FIREBASE_PROJECT_ID: "demo-piper-feedback",
      },
      { ...principal, admin: "Super_admin" },
      "/api/feedback/feedback-1/tester"
    );
    assert.equal(response.status, 200);
    assert.equal((await response.json()).betaTester, true);
    const writes = committed[0].writes;
    assert.equal(writes.length, 2);
    assert.match(writes[0].update.name, /\/users\/user-1$/);
    assert.equal(writes[0].update.fields.betaTester.booleanValue, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
