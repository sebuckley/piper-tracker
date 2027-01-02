import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_PROFILE_IMAGE_BYTES,
  createProfileCropGesture,
  getProfileCropFrame,
  getProfileCropSourceRect,
  moveProfileCrop,
  pinchProfileCrop,
  resetProfileCrop,
  validateProfileImage,
  zoomProfileCrop,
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

test("profile crop export geometry covers landscape, portrait and zoom boundaries", () => {
  assert.deepEqual(
    getProfileCropSourceRect(1200, 900, { x: 0, y: 100, zoom: 1 }),
    { sourceX: 0, sourceY: 0, sourceSide: 900 }
  );
  assert.deepEqual(
    getProfileCropSourceRect(900, 1200, { x: 100, y: 100, zoom: 2 }),
    { sourceX: 450, sourceY: 750, sourceSide: 450 }
  );
  const square = getProfileCropSourceRect(
    1000,
    1000,
    { x: 25, y: 75, zoom: 3 }
  );
  assert.ok(Math.abs(square.sourceX - 1000 / 3 / 2) < 0.000001);
  assert.ok(Math.abs(square.sourceY - 500) < 0.000001);
  assert.ok(Math.abs(square.sourceSide - 1000 / 3) < 0.000001);
});

test("zoom preserves the visible crop centre", () => {
  const before = getProfileCropSourceRect(
    1200,
    900,
    { x: 25, y: 75, zoom: 1 }
  );
  const next = zoomProfileCrop(
    { x: 25, y: 75, zoom: 1 },
    3,
    1200,
    900
  );
  const after = getProfileCropSourceRect(1200, 900, next);
  assert.ok(
    Math.abs(
      (before.sourceX + before.sourceSide / 2) -
      (after.sourceX + after.sourceSide / 2)
    ) < 0.000001
  );
  assert.ok(
    Math.abs(
      (before.sourceY + before.sourceSide / 2) -
      (after.sourceY + after.sourceSide / 2)
    ) < 0.000001
  );
});

test("preview frame offsets and exported source rectangle describe the same crop", () => {
  const imageWidth = 1600;
  const imageHeight = 900;
  const crop = { x: 80, y: 20, zoom: 2 };
  const frame = getProfileCropFrame(imageWidth, imageHeight, crop.zoom);
  const source = getProfileCropSourceRect(imageWidth, imageHeight, crop);
  const previewLeft = (frame.width - 100) * crop.x / 100;
  const previewTop = (frame.height - 100) * crop.y / 100;
  assert.ok(
    Math.abs(previewLeft - (source.sourceX / source.sourceSide) * 100) < 0.000001
  );
  assert.ok(
    Math.abs(previewTop - (source.sourceY / source.sourceSide) * 100) < 0.000001
  );
});

test("pinch gestures zoom in and out while preserving the crop boundaries", () => {
  const pointers = new Map([
    [1, { x: 100, y: 150 }],
    [2, { x: 200, y: 150 }],
  ]);
  const gesture = createProfileCropGesture(pointers, resetProfileCrop());
  pointers.set(1, { x: 50, y: 150 });
  pointers.set(2, { x: 250, y: 150 });
  const zoomedIn = pinchProfileCrop(gesture, pointers, 1200, 900, 300, 300);
  assert.equal(zoomedIn.zoom, 2);

  const zoomOutGesture = createProfileCropGesture(pointers, zoomedIn);
  pointers.set(1, { x: 125, y: 150 });
  pointers.set(2, { x: 175, y: 150 });
  const zoomedOut = pinchProfileCrop(
    zoomOutGesture,
    pointers,
    1200,
    900,
    300,
    300
  );
  assert.equal(zoomedOut.zoom, 1);
});

test("pinch zoom clamps to the existing zoom limits", () => {
  const pointers = new Map([
    [1, { x: 100, y: 100 }],
    [2, { x: 110, y: 100 }],
  ]);
  const maximumGesture = createProfileCropGesture(
    pointers,
    { x: 50, y: 50, zoom: 3 }
  );
  pointers.set(2, { x: 300, y: 100 });
  assert.equal(
    pinchProfileCrop(maximumGesture, pointers, 900, 1200, 300, 300).zoom,
    3
  );

  const minimumGesture = createProfileCropGesture(
    pointers,
    { x: 50, y: 50, zoom: 1 }
  );
  pointers.set(2, { x: 101, y: 100 });
  assert.equal(
    pinchProfileCrop(minimumGesture, pointers, 900, 1200, 300, 300).zoom,
    1
  );
});

test("crop gesture transitions from pinch to drag after pointer cancellation", () => {
  const crop = { x: 30, y: 70, zoom: 2 };
  const pointers = new Map([
    [1, { x: 100, y: 100 }],
    [2, { x: 200, y: 100 }],
  ]);
  assert.equal(createProfileCropGesture(pointers, crop).type, "pinch");
  pointers.delete(2);
  const gesture = createProfileCropGesture(pointers, crop);
  assert.equal(gesture.type, "drag");
  assert.equal(gesture.pointerId, 1);
  assert.deepEqual(gesture.crop, crop);
  pointers.delete(1);
  assert.equal(createProfileCropGesture(pointers, crop), null);
});

test("reset crop returns centred minimum zoom without changing control mode", () => {
  assert.deepEqual(resetProfileCrop(), { x: 50, y: 50, zoom: 1 });
});
