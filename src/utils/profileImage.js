export const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_SOURCE_IMAGE_BYTES = 25 * 1024 * 1024;
const TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function validateProfileImage(file) {
  if (!file) return "Choose an image.";
  if (!TYPES.has(file.type)) return "Choose a PNG, JPEG or WebP image.";
  if (file.size > MAX_SOURCE_IMAGE_BYTES) return "Choose a photo smaller than 25 MB.";
  return "";
}

export async function resizeProfileImage(file) {
  const error = validateProfileImage(file);
  if (error) throw new Error(error);
  const bitmap = await createImageBitmap(file);
  const side = 512;
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot prepare profile images.");
  const sourceSide = Math.min(bitmap.width, bitmap.height);
  const sourceX = (bitmap.width - sourceSide) / 2;
  const sourceY = (bitmap.height - sourceSide) / 2;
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
