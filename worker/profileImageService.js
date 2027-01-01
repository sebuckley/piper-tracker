import { serviceAccessToken } from "./googleService.js";
import { ServiceFirestore } from "./serviceFirestore.js";

class ImageError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const TYPES = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
]);
const MAX_BYTES = 2 * 1024 * 1024;
const idPattern = /^[A-Za-z0-9_-]{1,128}$/;

function validId(value) {
  return typeof value === "string" && idPattern.test(value);
}

async function readAndValidateImage(request) {
  const contentType = (request.headers.get("Content-Type") || "").split(";")[0];
  if (!TYPES.has(contentType)) throw new ImageError(400, "Upload a PNG, JPEG or WebP image.");
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > MAX_BYTES) throw new ImageError(413, "Images must be 2 MB or smaller.");
  if (!request.body) throw new ImageError(400, "An image is required.");
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_BYTES) {
    throw new ImageError(413, "Images must be 2 MB or smaller.");
  }
  const validPng = contentType === "image/png" &&
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const validJpeg = contentType === "image/jpeg" &&
    bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const validWebp = contentType === "image/webp" &&
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (!validPng && !validJpeg && !validWebp) {
    throw new ImageError(400, "Image contents do not match the declared type.");
  }
  return { bytes, contentType, extension: TYPES.get(contentType) };
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}

async function checkFamilyChild(db, familyId, childId) {
  const child = await db.transaction(async transaction => ({
    writes: [],
    result: await transaction.get(`familyGroups/${familyId}/children/${childId}`)
  }));
  if (!child) throw new ImageError(404, "Child profile was not found.");
}

async function saveDocumentImage(db, path, key, reference) {
  await db.transaction(async transaction => ({
    writes: [transaction.update(path, { avatarUrl: reference, avatarKey: key })],
    result: null
  }));
}

async function uploadUser(request, env, principal, db, id) {
  if (id !== principal.uid) throw new ImageError(403, "You can only upload your own image.");
  const { bytes, contentType, extension } = await readAndValidateImage(request);
  const key = `profiles/users/${principal.uid}/avatar.${extension}`;
  await env.PROFILE_MEDIA.put(key, bytes, {
    httpMetadata: { contentType },
    customMetadata: { ownerType: "user", ownerId: principal.uid }
  });
  try {
    const reference = `/api/profile-images/user/${encodeURIComponent(principal.uid)}`;
    await saveDocumentImage(db, `users/${principal.uid}`, key, reference);
    return json({ avatarUrl: reference });
  } catch (error) {
    await env.PROFILE_MEDIA.delete(key).catch(() => {});
    throw error;
  }
}

async function uploadChild(request, env, principal, db, childId) {
  if (!validId(childId)) throw new ImageError(400, "Invalid child ID.");
  if (!["owner", "editor"].includes(principal.role)) throw new ImageError(403, "Only family owners or editors can update child images.");
  await checkFamilyChild(db, principal.familyId, childId);
  const { bytes, contentType, extension } = await readAndValidateImage(request);
  const key = `profiles/families/${principal.familyId}/children/${childId}/avatar.${extension}`;
  await env.PROFILE_MEDIA.put(key, bytes, {
    httpMetadata: { contentType },
    customMetadata: { ownerType: "child", familyId: principal.familyId, childId }
  });
  try {
    const reference = `/api/profile-images/child/${encodeURIComponent(childId)}`;
    await saveDocumentImage(
      db,
      `familyGroups/${principal.familyId}/children/${childId}`,
      key,
      reference
    );
    return json({ avatarUrl: reference });
  } catch (error) {
    await env.PROFILE_MEDIA.delete(key).catch(() => {});
    throw error;
  }
}

async function uploadClub(request, env, principal, clubLogoId) {
  if (!["owner", "editor"].includes(principal.role)) {
    throw new ImageError(403, "Only family owners or editors can upload club logos.");
  }
  if (!validId(clubLogoId)) throw new ImageError(400, "Invalid club logo ID.");
  const key = `clubs/${clubLogoId}/logo`;
  const existing = await env.PROFILE_MEDIA.head(key);
  if (existing && existing.customMetadata?.ownerUid !== principal.uid) {
    throw new ImageError(403, "That logo belongs to another user.");
  }
  const { bytes, contentType } = await readAndValidateImage(request);
  await env.PROFILE_MEDIA.put(key, bytes, {
    httpMetadata: { contentType },
    customMetadata: {
      ownerType: "club",
      ownerUid: principal.uid,
      familyId: principal.familyId
    }
  });
  return json({
    avatarUrl: `/api/profile-images/club/${encodeURIComponent(clubLogoId)}`
  });
}

async function readImage(env, db, principal, type, id) {
  let image;
  let key;
  if (type === "user") {
    if (id !== principal.uid) {
      const profile = await db.transaction(async transaction => ({
        writes: [],
        result: await transaction.get(`users/${id}`, ["familyGroupId"])
      }));
      if (!profile || profile.familyGroupId !== principal.familyId) {
        throw new ImageError(403, "You cannot access that image.");
      }
    }
    const ownProfile = await db.transaction(async transaction => ({
      writes: [],
      result: await transaction.get(`users/${id}`, ["avatarKey"])
    }));
    key = ownProfile?.avatarKey;
  } else if (type === "child") {
    await checkFamilyChild(db, principal.familyId, id);
    const child = await db.transaction(async transaction => ({
      writes: [],
      result: await transaction.get(`familyGroups/${principal.familyId}/children/${id}`, ["avatarKey"])
    }));
    key = child?.avatarKey;
  } else {
    key = `clubs/${id}/logo`;
  }
  if (!key) throw new ImageError(404, "No profile image is available.");
  image = await env.PROFILE_MEDIA.get(key);
  if (!image) throw new ImageError(404, "Profile image was not found.");
  return new Response(image.body, {
    status: 200,
    headers: {
      "Content-Type": image.httpMetadata?.contentType || "application/octet-stream",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

async function removeImage(env, db, principal, type, id) {
  let path;
  if (type === "user") {
    if (id !== principal.uid) throw new ImageError(403, "You can only remove your own image.");
    path = `users/${principal.uid}`;
  } else if (type === "child") {
    if (!["owner", "editor"].includes(principal.role)) throw new ImageError(403, "Only family owners or editors can remove child images.");
    await checkFamilyChild(db, principal.familyId, id);
    path = `familyGroups/${principal.familyId}/children/${id}`;
  } else {
    if (!["owner", "editor"].includes(principal.role) && principal.admin !== "Super_admin") {
      throw new ImageError(403, "Only family owners, editors or Super Admins can remove club logos.");
    }
    const key = `clubs/${id}/logo`;
    const current = await env.PROFILE_MEDIA.head(key);
    if (!current) throw new ImageError(404, "Club logo was not found.");
    if (current.customMetadata?.ownerUid !== principal.uid &&
        principal.admin !== "Super_admin") {
      throw new ImageError(403, "That logo belongs to another user.");
    }
    await env.PROFILE_MEDIA.delete(key);
    return json({ avatarUrl: "" });
  }
  const current = await db.transaction(async transaction => ({
    writes: [],
    result: await transaction.get(path, ["avatarKey"])
  }));
  if (current?.avatarKey) await env.PROFILE_MEDIA.delete(current.avatarKey);
  await saveDocumentImage(db, path, "", "");
  return json({ avatarUrl: "" });
}

export async function profileImageService(request, env, principal, path) {
  try {
    if (!validId(principal?.uid) || !validId(principal?.familyId)) {
      throw new ImageError(401, "Authentication required.");
    }
    if (!env.PROFILE_MEDIA) throw new ImageError(503, "Profile image storage is not configured.");
    const match = /^\/api\/profile-images\/(user|child|club)\/([^/]+)$/.exec(path);
    if (!match) throw new ImageError(404, "Not found");
    const [, type, id] = match;
    let db = null;
    if (type !== "club") {
      const token = await serviceAccessToken(env);
      db = new ServiceFirestore(env, token);
    }
    if (request.method === "PUT") {
      if (type === "user") return await uploadUser(request, env, principal, db, id);
      if (type === "child") return await uploadChild(request, env, principal, db, id);
      return await uploadClub(request, env, principal, id);
    }
    if (request.method === "GET") return await readImage(env, db, principal, type, id);
    if (request.method === "DELETE") return await removeImage(env, db, principal, type, id);
    throw new ImageError(404, "Not found");
  } catch (error) {
    if (error instanceof ImageError) return json({ error: error.message }, error.status);
    console.error(JSON.stringify({ event: "profile_image_failed", name: error?.name || "Error" }));
    return json({ error: "Profile image service is temporarily unavailable." }, 503);
  }
}
