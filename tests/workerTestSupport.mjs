export async function mockWorkerClient(server, worker, env) {
  const { auth } = await server.ssrLoadModule("/src/hooks/firebaseConfig.js");
  auth.currentUser = { uid: "user", getIdToken: async () => "test-token" };
  env.FIREBASE_PROJECT_ID = "test-project";
  env.FIREBASE_WEB_API_KEY = "test-key";
  const fields = object => Object.fromEntries(Object.entries(object).map(([name, value]) => [name, { stringValue: value }]));
  return async (url, options) => {
    const target = new URL(url);
    if (target.hostname === "identitytoolkit.googleapis.com") {
      return Response.json({ users: [{ localId: "user" }] });
    }
    if (target.hostname === "firestore.googleapis.com") {
      const owner = target.pathname.includes("/trackerOwners/");
      return Response.json({ fields: fields(owner
        ? { familyGroupId: "family" }
        : { familyGroupId: "family", role: "owner", Admin: "user" }) });
    }
    return worker.fetch(new Request(url, options), env);
  };
}
