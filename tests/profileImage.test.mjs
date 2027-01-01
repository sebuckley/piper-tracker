import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_PROFILE_IMAGE_BYTES,
  getProfileCropFrame,
  moveProfileCrop,
  validateProfileImage,
} from "../src/utils/profileImage.js";

test("profile sources may be larger than the final upload limit", () => {
  assert.equal(
    validateProfileImage({ type: "image/jpeg", size: 8 * 1024 * 1024 }),
    ""
  );
  assert.match(
    validateProfileImage({ type: "image/jpeg", size: 26 * 1024 * 1024 }),
    /25 MB/
  );
  assert.match(
    validateProfileImage({ type: "image/gif", size: 1000 }),
    /PNG, JPEG or WebP/
  );
  assert.equal(MAX_PROFILE_IMAGE_BYTES, 2 * 1024 * 1024);
});

test("profile crop movement follows visible image overflow on both axes", () => {
  const frame = getProfileCropFrame(4 / 3, 1, 2);
  assert.ok(Math.abs(frame.width - 800 / 3) < 0.000001);
  assert.equal(frame.height, 200);

  const next = moveProfileCrop(
    { x: 50, y: 50 },
    (800 / 3 - 100) / 4,
    25,
    frame
  );
  assert.ok(Math.abs(next.x - 25) < 0.000001);
  assert.equal(next.y, 25);
});

test("profile crop cannot move an axis that has no image overflow", () => {
  const frame = getProfileCropFrame(4 / 3, 1, 1);
  const next = moveProfileCrop({ x: 50, y: 50 }, 10, 10, frame);
  assert.ok(next.x < 50);
  assert.equal(next.y, 50);
});
