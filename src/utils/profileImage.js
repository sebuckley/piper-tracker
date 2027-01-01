export const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_SOURCE_IMAGE_BYTES = 25 * 1024 * 1024;
const TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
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
  const minSourceSide = Math.min(bitmap.width, bitmap.height);
  const zoom = Math.max(1, Math.min(3, Number(crop.zoom) || 1));
  const sourceSide = minSourceSide / zoom;
  const maxX = bitmap.width - sourceSide;
  const maxY = bitmap.height - sourceSide;
  const sourceX = maxX * Math.max(0, Math.min(100, Number(crop.x) || 0)) / 100;
  const sourceY = maxY * Math.max(0, Math.min(100, Number(crop.y) || 0)) / 100;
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
