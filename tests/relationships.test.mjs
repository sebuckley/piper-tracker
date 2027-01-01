import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

test("relationship helpers reuse existing details and avoid duplicate entry", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const React = (await import("react")).default;
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { cleanRelationship, resolveRelationship, buildNewChildRelationships, hasRelationship } =
      await server.ssrLoadModule("/src/utils/relationships.js");
    const { RelationshipPromptView } = await server.ssrLoadModule("/src/components/RelationshipPrompt.jsx");
    const RelationshipFields = (await server.ssrLoadModule("/src/components/RelationshipFields.jsx")).default;

    assert.deepEqual(cleanRelationship({ role: "Overlord", knownAs: "  Daddy " }), { role: "", knownAs: "Daddy" });
    assert.equal(hasRelationship({}), false);

    const dad = { uid: "d", relationshipRole: "Dad", knownAs: "Daddy" };
    const nana = { uid: "n" };
    const child = { relationships: { n: { role: "Grandparent", knownAs: "Nana" }, d: { role: "Mum", knownAs: "" } } };
    assert.deepEqual(resolveRelationship(dad, child), { role: "Mum", knownAs: "Daddy" });
    assert.deepEqual(resolveRelationship(nana, null), { role: "", knownAs: "" });

    assert.deepEqual(
      buildNewChildRelationships({ members: [dad, nana], children: [child], mine: { role: "Dad", knownAs: "Daddy" }, myUid: "d" }),
      { d: { role: "Dad", knownAs: "Daddy" }, n: { role: "Grandparent", knownAs: "Nana" } }
    );
    assert.deepEqual(buildNewChildRelationships({ members: [nana], children: [], mine: {}, myUid: "n" }), {});

    const html = renderToStaticMarkup(React.createElement(RelationshipPromptView, {
      value: { role: "", knownAs: "" }, onChange() {}, onSave() {}, onSkip() {}, busy: false, error: ""
    }));
    assert.match(html, /How are you known to Piper\?/);
    assert.match(html, /Not now/);
    assert.match(renderToStaticMarkup(React.createElement(RelationshipFields, {
      idPrefix: "x", value: { role: "Aunt", knownAs: "Auntie Sarah" }, onChange() {}
    })), /value="Auntie Sarah"/);
  } finally {
    await server.close();
  }
});
