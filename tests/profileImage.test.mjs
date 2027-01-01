import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_PROFILE_IMAGE_BYTES, validateProfileImage } from "../src/utils/profileImage.js";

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
