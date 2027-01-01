const reads = new Set(["/api/templates", "/api/rewards", "/api/clubs"]);
const submissions = new Set([
  "/api/submit/sport", "/api/submit/skill", "/api/submit/routine",
  "/api/submit/category", "/api/submit/reward", "/api/submit/club",
  "/api/submit/club-update"
]);
const approvals = new Set([
  "/api/approve/sport", "/api/approve/skill", "/api/approve/routine",
  "/api/approve/category", "/api/approve/reward", "/api/approve/club",
  "/api/approve/club-update", "/api/update/template"
]);
const pendingTypes = "(?:sports|skills|routines|categories|clubs|club-updates|rewards)";
const identifier = "[A-Za-z0-9_-]+";
const pendingList = new RegExp(`^/api/pending/${pendingTypes}$`);
const pendingItem = new RegExp(`^/api/pending/${pendingTypes}/[^/]+$`);
const template = /^\/api\/templates\/[^/]+$/;
const user = new RegExp(`^/api/user/(${identifier})$`);
const state = new RegExp(`^/api/state/(${identifier})$`);
const migration = new RegExp(`^/api/state/(${identifier})/migrate$`);
const feedbackItem = /^\/api\/feedback\/([A-Za-z0-9_-]+)$/;
const feedbackScreenshot = /^\/api\/feedback\/([A-Za-z0-9_-]+)\/screenshot$/;
const feedbackTester = /^\/api\/feedback\/([A-Za-z0-9_-]+)\/tester$/;

export function routePolicy(method, path) {
  if (method === "POST" && path === "/api/registration/invitations") return { access: "admin" };
  if (method === "POST" && path === "/api/registration/tracker-reservations") return { access: "editor" };
  if (method === "GET" && reads.has(path)) return { access: "member" };
  if (method === "POST" && path === "/api/feedback") return { access: "member" };
  if (method === "POST" && path === "/api/activity/heartbeat") return { access: "member" };
  if (/^\/api\/profile-images\/(?:user|child|club)\/[^/]+$/.test(path) &&
      ["GET", "PUT", "DELETE"].includes(method)) return { access: "member" };
  if (method === "GET" && path === "/api/admin/users") return { access: "admin" };
  if ((method === "GET" && path === "/api/feedback") ||
      (method === "PATCH" && feedbackItem.test(path)) ||
      (method === "PATCH" && feedbackTester.test(path)) ||
      (method === "GET" && feedbackScreenshot.test(path))) return { access: "admin" };
  if (method === "POST" && submissions.has(path)) return { access: "editor" };
  if ((method === "POST" && approvals.has(path)) ||
      (method === "DELETE" && template.test(path)) ||
      (method === "GET" && pendingList.test(path)) ||
      (method === "DELETE" && pendingItem.test(path)) ||
      (method === "GET" && ["/api/admin/storage", "/api/admin/pending/list"].includes(path)) ||
      (method === "DELETE" && ["/api/admin/pending/all", "/api/admin/pending/sports",
        "/api/admin/pending/skills", "/api/admin/pending/categories"].includes(path))) {
    return { access: "admin" };
  }
  const userMatch = path.match(user);
  if (userMatch && ["GET", "PUT", "DELETE"].includes(method)) {
    return { access: "self", uid: userMatch[1] };
  }
  const stateMatch = path.match(state);
  if (stateMatch && ["GET", "PUT", "DELETE"].includes(method)) {
    return { access: method === "GET" ? "child-read" : "child-write", childId: stateMatch[1] };
  }
  const migrationMatch = path.match(migration);
  if (method === "POST" && migrationMatch) {
    return { access: "child-write", childId: migrationMatch[1] };
  }
  return null;
}

export function permits(policy, principal, ownerFamilyId) {
  if (!policy || !principal || typeof principal.uid !== "string" ||
      typeof principal.familyId !== "string" || !principal.familyId ||
      !["owner", "editor", "viewer"].includes(principal.role)) return false;
  switch (policy.access) {
    case "member":
      return true;
    case "editor":
      return principal.role === "owner" || principal.role === "editor";
    case "admin":
      return principal.admin === "Super_admin";
    case "self":
      return principal.uid === policy.uid;
    case "child-read":
      return typeof ownerFamilyId === "string" && ownerFamilyId === principal.familyId;
    case "child-write":
      return typeof ownerFamilyId === "string" && ownerFamilyId === principal.familyId &&
        (principal.role === "owner" || principal.role === "editor");
    default:
      return false;
  }
}
