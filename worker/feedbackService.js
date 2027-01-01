import { serviceAccessToken } from "./googleService.js";
import { ServiceFirestore } from "./serviceFirestore.js";

class FeedbackError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const MAX_SCREENSHOT_BYTES = 3 * 1024 * 1024;
const CATEGORIES = new Set(["problem", "improvement", "positive", "help"]);
const STATUSES = new Set(["new", "in_progress", "resolved", "closed"]);
const SCREENSHOT_TYPES = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"]
]);

function validId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

function stringField(fields, name, fallback = "") {
  return typeof fields?.[name]?.stringValue === "string"
    ? fields[name].stringValue
    : fallback;
}

function integerField(fields, name, fallback = 0) {
  return Number(fields?.[name]?.integerValue ?? fallback);
}

function boolField(fields, name) {
  return fields?.[name]?.booleanValue === true;
}

function feedbackFromDocument(document) {
  const fields = document.fields || {};
  return {
    id: document.name.split("/").pop(),
    category: stringField(fields, "category"),
    description: stringField(fields, "description"),
    route: stringField(fields, "route"),
    appVersion: stringField(fields, "appVersion"),
    submittedAt: integerField(fields, "submittedAt"),
    updatedAt: integerField(fields, "updatedAt"),
    userId: stringField(fields, "userId"),
    userEmail: stringField(fields, "userEmail"),
    familyId: stringField(fields, "familyId"),
    contactPermission: boolField(fields, "contactPermission"),
    hasScreenshot: Boolean(stringField(fields, "screenshotKey")),
    screenshotName: stringField(fields, "screenshotName"),
    status: stringField(fields, "status", "new"),
    adminNotes: stringField(fields, "adminNotes"),
    betaTester: boolField(fields, "betaTester")
  };
}

function feedbackRecordFromData(id, data) {
  return {
    id,
    category: data.category,
    description: data.description,
    route: data.route,
    appVersion: data.appVersion,
    submittedAt: data.submittedAt,
    updatedAt: data.updatedAt,
    userId: data.userId,
    userEmail: data.userEmail,
    familyId: data.familyId,
    contactPermission: data.contactPermission === true,
    hasScreenshot: Boolean(data.screenshotKey),
    screenshotName: data.screenshotName || "",
    status: data.status || "new",
    adminNotes: data.adminNotes || "",
    betaTester: data.betaTester === true
  };
}

async function readJson(request) {
  if (!request.body) throw new FeedbackError(400, "Feedback details are required.");
  const text = await request.text();
  if (new TextEncoder().encode(text).length > 8192) {
    throw new FeedbackError(413, "Request is too large.");
  }
  try {
    const value = JSON.parse(text);
    if (!value || Array.isArray(value) || typeof value !== "object") throw new Error("Invalid");
    return value;
  } catch {
    throw new FeedbackError(400, "Invalid request.");
  }
}

async function createFeedback(request, env, principal, db) {
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > MAX_SCREENSHOT_BYTES + 128 * 1024) {
    throw new FeedbackError(413, "Feedback is too large.");
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    throw new FeedbackError(400, "Feedback must be submitted as a form.");
  }

  const category = String(form.get("category") || "");
  const description = String(form.get("description") || "").trim();
  const route = String(form.get("route") || "");
  const appVersion = String(form.get("appVersion") || "");
  const contactPermission = String(form.get("contactPermission") || "") === "true";
  const screenshotEntry = form.get("screenshot");
  const screenshot = screenshotEntry instanceof File && screenshotEntry.size > 0
    ? screenshotEntry
    : null;

  if (!CATEGORIES.has(category)) throw new FeedbackError(400, "Choose a valid feedback category.");
  if (!description || description.length > 4000) {
    throw new FeedbackError(400, "Describe the feedback in 4,000 characters or fewer.");
  }
  if (!/^\/[A-Za-z0-9_./-]{0,199}$/.test(route) || /[?#]/.test(route)) {
    throw new FeedbackError(400, "The captured application route is invalid.");
  }
  if (!/^[A-Za-z0-9._+-]{1,64}$/.test(appVersion)) {
    throw new FeedbackError(400, "The application version is invalid.");
  }
  if (screenshot && !SCREENSHOT_TYPES.has(screenshot.type)) {
    throw new FeedbackError(400, "Screenshots must be PNG, JPEG or WebP images.");
  }
  if (screenshot && screenshot.size > MAX_SCREENSHOT_BYTES) {
    throw new FeedbackError(413, "Screenshots must be 3 MB or smaller.");
  }
  if (screenshot && screenshot.name.length > 200) {
    throw new FeedbackError(400, "The screenshot filename is too long.");
  }
  if (screenshot && !env.FEEDBACK_SCREENSHOTS) {
    throw new FeedbackError(503, "Screenshot storage is not configured.");
  }

  const id = crypto.randomUUID();
  const submittedAt = Date.now();
  const extension = screenshot ? SCREENSHOT_TYPES.get(screenshot.type) : null;
  const screenshotKey = screenshot
    ? `feedback/${principal.familyId}/${principal.uid}/${id}.${extension}`
    : "";

  if (screenshot) {
    const bytes = new Uint8Array(await screenshot.arrayBuffer());
    const validPng = screenshot.type === "image/png" &&
      bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const validJpeg = screenshot.type === "image/jpeg" &&
      bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const validWebp = screenshot.type === "image/webp" &&
      bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
    if (!validPng && !validJpeg && !validWebp) {
      throw new FeedbackError(400, "The screenshot contents do not match a supported image type.");
    }
    await env.FEEDBACK_SCREENSHOTS.put(
      screenshotKey,
      bytes,
      {
        httpMetadata: { contentType: screenshot.type },
        customMetadata: {
          feedbackId: id,
          familyId: principal.familyId,
          betaTester: principal.betaTester === true,
          userId: principal.uid
        }
      }
    );
  }

  const record = {
    category,
    description,
    route,
    appVersion,
    submittedAt,
    updatedAt: submittedAt,
    userId: principal.uid,
    userEmail: contactPermission ? principal.email || "" : "",
    familyId: principal.familyId,
    contactPermission,
    screenshotKey,
    screenshotName: screenshot?.name || "",
    status: "new",
    adminNotes: ""
  };

  try {
    await db.transaction(async transaction => ({
      writes: [transaction.create(`feedback/${id}`, record)],
      result: null
    }));
  } catch (error) {
    if (screenshotKey) {
      await env.FEEDBACK_SCREENSHOTS.delete(screenshotKey).catch(() => {});
    }
    throw error;
  }

  return { status: 201, body: { ...feedbackRecordFromData(id, record) } };
}

async function listFeedback(db) {
  const items = await db.transaction(async transaction => {
    const rows = [];
    let cursor;
    do {
      const query = {
        from: [{ collectionId: "feedback" }],
        orderBy: [
          { field: { fieldPath: "submittedAt" }, direction: "DESCENDING" },
          { field: { fieldPath: "__name__" }, direction: "ASCENDING" }
        ],
        limit: 100
      };
      if (cursor) query.startAt = { values: [{ referenceValue: cursor }], before: false };
      const page = await transaction.query(query);
      const documents = page.filter(row => row.document).map(row => row.document);
      rows.push(...documents.map(feedbackFromDocument));
      cursor = documents.length === 100 ? documents[documents.length - 1].name : null;
    } while (cursor);
    return { writes: [], result: rows };
  });
  return { status: 200, body: items };
}

async function updateFeedback(request, db, id) {
  if (!validId(id)) throw new FeedbackError(400, "Invalid feedback ID.");
  const body = await readJson(request);
  const status = body.status;
  const adminNotes = body.adminNotes;
  if (!STATUSES.has(status) || typeof adminNotes !== "string" || adminNotes.length > 4000) {
    throw new FeedbackError(400, "Provide a valid status and notes no longer than 4,000 characters.");
  }

  return db.transaction(async transaction => {
    const path = `feedback/${id}`;
    const current = await transaction.get(path);
    if (!current) throw new FeedbackError(404, "Feedback was not found.");
    const updatedAt = Date.now();
    const updated = {
      ...current,
      status,
      adminNotes: adminNotes.trim(),
      updatedAt
    };
    return {
      writes: [transaction.update(path, { status, adminNotes: updated.adminNotes, updatedAt })],
      result: { status: 200, body: feedbackRecordFromData(id, updated) }
    };
  });
}

async function updateTester(request, db, id) {
  if (!validId(id)) throw new FeedbackError(400, "Invalid feedback ID.");
  const body = await readJson(request);
  if (typeof body.betaTester !== "boolean") {
    throw new FeedbackError(400, "Beta tester status must be true or false.");
  }

  return db.transaction(async transaction => {
    const feedbackPath = `feedback/${id}`;
    const feedback = await transaction.get(feedbackPath);
    if (!feedback) throw new FeedbackError(404, "Feedback was not found.");
    if (!validId(feedback.userId)) throw new FeedbackError(409, "The feedback user is invalid.");
    const userPath = `users/${feedback.userId}`;
    const user = await transaction.get(userPath);
    if (!user) throw new FeedbackError(404, "The feedback user no longer exists.");
    const updatedAt = Date.now();
    const updated = {
      ...feedback,
      betaTester: body.betaTester,
      updatedAt
    };
    return {
      writes: [
        transaction.update(userPath, { betaTester: body.betaTester }),
        transaction.update(feedbackPath, { betaTester: body.betaTester, updatedAt })
      ],
      result: { status: 200, body: feedbackRecordFromData(id, updated) }
    };
  });
}

async function getScreenshot(env, db, id) {
  if (!validId(id)) throw new FeedbackError(400, "Invalid feedback ID.");
  const feedback = await db.transaction(async transaction => ({
    writes: [],
    result: await transaction.get(`feedback/${id}`)
  }));
  if (!feedback) throw new FeedbackError(404, "Feedback was not found.");
  if (!feedback.screenshotKey) throw new FeedbackError(404, "No screenshot is attached.");
  if (!env.FEEDBACK_SCREENSHOTS) throw new FeedbackError(503, "Screenshot storage is not configured.");
  const screenshot = await env.FEEDBACK_SCREENSHOTS.get(feedback.screenshotKey);
  if (!screenshot) throw new FeedbackError(404, "Screenshot is unavailable.");
  return new Response(screenshot.body, {
    status: 200,
    headers: {
      "Content-Type": screenshot.httpMetadata?.contentType || "application/octet-stream",
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

export async function feedbackService(request, env, principal, path) {
  try {
    if (!validId(principal?.uid) || !validId(principal?.familyId)) {
      throw new FeedbackError(401, "Authentication required.");
    }
    const token = await serviceAccessToken(env);
    const db = new ServiceFirestore(env, token);
    if (request.method === "POST" && path === "/api/feedback") {
      const result = await createFeedback(request, env, principal, db);
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
      });
    }
    if (request.method === "GET" && path === "/api/feedback") {
      const result = await listFeedback(db);
      return new Response(JSON.stringify(result.body), {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" }
      });
    }
    const screenshotMatch = /^\/api\/feedback\/([^/]+)\/screenshot$/.exec(path);
    if (request.method === "GET" && screenshotMatch) {
      return getScreenshot(env, db, screenshotMatch[1]);
    }
    const itemMatch = /^\/api\/feedback\/([^/]+)$/.exec(path);
    if (request.method === "PATCH" && itemMatch) {
      const result = await updateFeedback(request, db, itemMatch[1]);
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
      });
    }
    const testerMatch = /^\/api\/feedback\/([^/]+)\/tester$/.exec(path);
    if (request.method === "PATCH" && testerMatch) {
      const result = await updateTester(request, db, testerMatch[1]);
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
      });
    }
    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    if (error instanceof FeedbackError) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: error.status,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
      });
    }
    console.error(JSON.stringify({ event: "feedback_service_failed", name: error?.name || "Error" }));
    return new Response(JSON.stringify({ error: "Feedback service is temporarily unavailable. Please retry." }), {
      status: 503,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    });
  }
}
