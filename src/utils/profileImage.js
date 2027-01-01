export const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024;
const TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function validateProfileImage(file) {
  if (!file) return "Choose an image.";
  if (!TYPES.has(file.type)) return "Choose a PNG, JPEG or WebP image.";
  if (file.size > MAX_PROFILE_IMAGE_BYTES) return "Images must be 2 MB or smaller.";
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
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.84)
  );
  if (!blob) throw new Error("The image could not be prepared.");
  return new File([blob], "profile.webp", { type: "image/webp" });
}
