import { test } from "node:test";
import assert from "node:assert/strict";
import { permits, routePolicy } from "../worker/accessPolicy.js";

const owner = { uid: "u1", familyId: "family-a", role: "owner", admin: "user" };
const viewer = { ...owner, uid: "u2", role: "viewer" };
const superAdmin = { ...owner, admin: "Super_admin" };

test("global operations distinguish members, editors and super admins", () => {
  assert.equal(permits(routePolicy("POST", "/api/feedback"), viewer), true);
  assert.equal(permits(routePolicy("POST", "/api/activity/heartbeat"), viewer), true);
  assert.equal(permits(routePolicy("GET", "/api/admin/users"), viewer), false);
  assert.equal(permits(routePolicy("GET", "/api/admin/users"), superAdmin), true);
  assert.equal(permits(routePolicy("PUT", "/api/profile-images/user/u1"), owner), true);
  assert.equal(permits(routePolicy("GET", "/api/profile-images/child/child-1"), viewer), true);
  assert.equal(permits(routePolicy("GET", "/api/feedback"), viewer), false);
  assert.equal(permits(routePolicy("GET", "/api/feedback"), superAdmin), true);
  assert.equal(permits(routePolicy("PATCH", "/api/feedback/item-1"), owner), false);
  assert.equal(permits(routePolicy("PATCH", "/api/feedback/item-1"), superAdmin), true);
  assert.equal(permits(routePolicy("GET", "/api/feedback/item-1/screenshot"), owner), false);
  assert.equal(permits(routePolicy("GET", "/api/feedback/item-1/screenshot"), superAdmin), true);
  assert.equal(permits(routePolicy("PATCH", "/api/feedback/item-1/tester"), owner), false);
  assert.equal(permits(routePolicy("PATCH", "/api/feedback/item-1/tester"), superAdmin), true);

  for (const path of ["/api/templates", "/api/rewards", "/api/clubs"]) {
    assert.equal(permits(routePolicy("GET", path), viewer), true);
  }
  for (const path of ["/api/submit/sport", "/api/submit/skill", "/api/submit/routine",
    "/api/submit/category", "/api/submit/reward", "/api/submit/club", "/api/submit/club-update"]) {
    assert.equal(permits(routePolicy("POST", path), owner), true);
    assert.equal(permits(routePolicy("POST", path), viewer), false);
  }
  for (const [method, path] of [
    ["GET", "/api/pending/skills"], ["DELETE", "/api/pending/rewards/example"],
    ["POST", "/api/approve/club"], ["POST", "/api/update/template"],
    ["DELETE", "/api/templates/example"], ["GET", "/api/admin/storage"],
    ["DELETE", "/api/admin/pending/all"]
  ]) {
    assert.equal(permits(routePolicy(method, path), owner), false);
    assert.equal(permits(routePolicy(method, path), superAdmin), true);
  }
});

test("child access requires a trusted matching owner and appropriate family role", () => {
  for (const [method, path] of [["GET", "/api/state/child"], ["PUT", "/api/state/child"],
    ["DELETE", "/api/state/child"], ["POST", "/api/state/child/migrate"]]) {
    const policy = routePolicy(method, path);
    assert.equal(policy.childId, "child");
    assert.equal(permits(policy, owner, "family-a"), true);
    assert.equal(permits(policy, owner, "family-b"), false);
    assert.equal(permits(policy, owner), false);
    assert.equal(permits(policy, viewer, "family-a"), method === "GET");
    assert.equal(permits(policy, null, "family-a"), false);
  }
});

test("user records are private and unknown or malformed routes fail closed", () => {
  assert.equal(permits(routePolicy("GET", "/api/user/u1"), owner), true);
  assert.equal(permits(routePolicy("PUT", "/api/user/u2"), owner), false);
  for (const [method, path] of [["GET", "/api/state/child/extra"], ["GET", "/api/state/%2F"],
    ["PUT", "/api/user/u1/extra"], ["POST", "/api/admin/anything"],
    ["POST", "/api/state/child"], ["GET", "/api/pending/unknown"]]) {
    assert.equal(routePolicy(method, path), null);
    assert.equal(permits(routePolicy(method, path), superAdmin, "family-a"), false);
  }
  assert.equal(permits(routePolicy("GET", "/api/templates"), { ...owner, familyId: "" }), false);
  assert.equal(permits(routePolicy("GET", "/api/templates"), { ...owner, role: "admin" }), false);
});
