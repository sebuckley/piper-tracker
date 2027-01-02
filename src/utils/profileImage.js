export const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_SOURCE_IMAGE_BYTES = 25 * 1024 * 1024;
const TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function cropValue(value, fallback) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? clamp(numeric, 0, 100) : fallback;
}

export function validateProfileImage(file) {
  if (!file) return "Choose an image.";
  if (!TYPES.has(file.type)) return "Choose a PNG, JPEG or WebP image.";
  if (file.size > MAX_SOURCE_IMAGE_BYTES) return "Choose a photo smaller than 25 MB.";
  return "";
}

export function getProfileCropFrame(imageWidth, imageHeight, zoom = 1) {
  const aspect = imageWidth / imageHeight;
  const safeZoom = clamp(Number(zoom) || 1, 1, 3);
  if (!Number.isFinite(aspect) || aspect <= 0) {
    return { width: 100 * safeZoom, height: 100 * safeZoom };
  }
  return {
    width: Math.max(1, aspect) * safeZoom * 100,
    height: Math.max(1, 1 / aspect) * safeZoom * 100,
  };
}

export function getProfileCropSourceRect(
  imageWidth,
  imageHeight,
  crop = { x: 50, y: 50, zoom: 1 }
) {
  const width = Math.max(0, Number(imageWidth) || 0);
  const height = Math.max(0, Number(imageHeight) || 0);
  const zoom = clamp(Number(crop.zoom) || 1, 1, 3);
  const side = Math.min(width, height) / zoom;
  const maxX = Math.max(0, width - side);
  const maxY = Math.max(0, height - side);
  const xPercent = cropValue(crop.x, 50);
  const yPercent = cropValue(crop.y, 50);
  return {
    sourceX: maxX * xPercent / 100,
    sourceY: maxY * yPercent / 100,
    sourceSide: side,
  };
}

export function zoomProfileCrop(
  crop,
  nextZoom,
  imageWidth,
  imageHeight
) {
  const currentZoom = clamp(Number(crop.zoom) || 1, 1, 3);
  const zoom = clamp(Number(nextZoom) || 1, 1, 3);
  const width = Math.max(0, Number(imageWidth) || 0);
  const height = Math.max(0, Number(imageHeight) || 0);
  const current = getProfileCropSourceRect(
    width,
    height,
    { ...crop, zoom: currentZoom }
  );
  const next = getProfileCropSourceRect(
    width,
    height,
    { x: 50, y: 50, zoom }
  );
  const nextMaxX = Math.max(0, width - next.sourceSide);
  const nextMaxY = Math.max(0, height - next.sourceSide);
  const centreX = current.sourceX + current.sourceSide / 2;
  const centreY = current.sourceY + current.sourceSide / 2;
  return {
    zoom,
    x: nextMaxX
      ? clamp(((centreX - next.sourceSide / 2) / nextMaxX) * 100, 0, 100)
      : cropValue(crop.x, 50),
    y: nextMaxY
      ? clamp(((centreY - next.sourceSide / 2) / nextMaxY) * 100, 0, 100)
      : cropValue(crop.y, 50),
  };
}

export function moveProfileCrop(crop, deltaXPercent, deltaYPercent, frame) {
  const overflowX = Math.max(0, frame.width - 100);
  const overflowY = Math.max(0, frame.height - 100);
  return {
    x: overflowX
      ? clamp(crop.x - (deltaXPercent / overflowX) * 100, 0, 100)
      : crop.x,
    y: overflowY
      ? clamp(crop.y - (deltaYPercent / overflowY) * 100, 0, 100)
      : crop.y,
  };
}

export function resetProfileCrop() {
  return { x: 50, y: 50, zoom: 1 };
}

function pointerPosition(pointer) {
  return { x: Number(pointer.x) || 0, y: Number(pointer.y) || 0 };
}

export function createProfileCropGesture(pointers, crop) {
  const entries = [...pointers.entries()].slice(0, 2);
  if (entries.length >= 2) {
    const [first, second] = entries;
    const a = pointerPosition(first[1]);
    const b = pointerPosition(second[1]);
    return {
      type: "pinch",
      pointerIds: [first[0], second[0]],
      startDistance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
      startMidpoint: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      crop: { ...crop },
    };
  }
  if (entries.length === 1) {
    const [pointerId, pointer] = entries[0];
    return {
      type: "drag",
      pointerId,
      pointerX: Number(pointer.x) || 0,
      pointerY: Number(pointer.y) || 0,
      crop: { ...crop },
    };
  }
  return null;
}

export function pinchProfileCrop(
  gesture,
  pointers,
  imageWidth,
  imageHeight,
  viewportWidth,
  viewportHeight
) {
  if (!gesture || gesture.type !== "pinch") return { ...gesture?.crop };
  const first = pointers.get(gesture.pointerIds[0]);
  const second = pointers.get(gesture.pointerIds[1]);
  if (!first || !second) return { ...gesture.crop };
  const a = pointerPosition(first);
  const b = pointerPosition(second);
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const zoomed = zoomProfileCrop(
    gesture.crop,
    gesture.crop.zoom * distance / gesture.startDistance,
    imageWidth,
    imageHeight
  );
  const width = Math.max(1, Number(viewportWidth) || 1);
  const height = Math.max(1, Number(viewportHeight) || 1);
  const moved = moveProfileCrop(
    zoomed,
    ((midpoint.x - gesture.startMidpoint.x) / width) * 100,
    ((midpoint.y - gesture.startMidpoint.y) / height) * 100,
    getProfileCropFrame(imageWidth, imageHeight, zoomed.zoom)
  );
  return { ...zoomed, ...moved };
}

export async function resizeProfileImage(file, crop = { x: 50, y: 50, zoom: 1 }) {
  const error = validateProfileImage(file);
  if (error) throw new Error(error);
  const bitmap = await createImageBitmap(file);
  const side = 512;
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot prepare profile images.");
  const { sourceX, sourceY, sourceSide } = getProfileCropSourceRect(
    bitmap.width,
    bitmap.height,
    crop
  );
  context.drawImage(bitmap, sourceX, sourceY, sourceSide, sourceSide, 0, 0, side, side);
  bitmap.close();
  let blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.86)
  );
  if (blob?.size > MAX_PROFILE_IMAGE_BYTES) {
    blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.72)
    );
  }
  if (!blob) throw new Error("The image could not be prepared.");
  if (blob.size > MAX_PROFILE_IMAGE_BYTES) {
    throw new Error("This photo could not be compressed small enough. Try a simpler image.");
  }
  return new File([blob], "profile.webp", { type: "image/webp" });
}
