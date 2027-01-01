import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

test("getting started steps follow the completion rules and link to the right areas", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const React = (await import("react")).default;
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { MemoryRouter } = await import("react-router-dom");
    const { GettingStartedView, InviteFamilyCard } = await server.ssrLoadModule("/src/components/GettingStarted.jsx");
    const { getSetupSteps } = await server.ssrLoadModule("/src/utils/setupSteps.js");
    const { ROLE_DESCRIPTIONS, CHILD_VIEW_EXPLANATION } = await server.ssrLoadModule("/src/utils/uxCopy.js");

    const empty = {
      behaviourLogs: [], achievements: [], sportsFeedback: [],
      rewards: [{ id: "pocket-money" }], bankAccounts: {}, customEvents: [],
      familyMembers: [{ uid: "a" }], pendingInvitations: 0, canInvite: true
    };
    const done = steps => steps.filter(step => step.done).map(step => step.key);

    assert.deepEqual(done(getSetupSteps(empty)), []);
    assert.deepEqual(getSetupSteps(empty).map(step => step.to), ["/stars", "/settings/rewards", "/settings/bank", "/calendar", "/settings/family"]);
    assert.deepEqual(done(getSetupSteps({ ...empty, bankAccounts: { a1: { id: "a1" } } })), ["pocketMoney"]);
    assert.deepEqual(done(getSetupSteps({ ...empty, achievements: [{ id: 1 }] })), ["star"]);
    assert.deepEqual(done(getSetupSteps({ ...empty, sportsFeedback: [{ starsAwarded: 0 }] })), []);
    assert.deepEqual(done(getSetupSteps({ ...empty, sportsFeedback: [{ starsAwarded: 2 }] })), ["star"]);
    assert.deepEqual(done(getSetupSteps({ ...empty, rewards: [{ id: "pocket-money" }, { id: "x" }] })), ["reward"]);
    assert.deepEqual(done(getSetupSteps({ ...empty, customEvents: [{ id: "e" }] })), ["event"]);
    assert.deepEqual(done(getSetupSteps({ ...empty, pendingInvitations: 1 })), ["invite"]);
    assert.deepEqual(done(getSetupSteps({ ...empty, familyMembers: [{}, {}] })), ["invite"]);
    assert.equal(getSetupSteps({ ...empty, canInvite: false }).length, 4);

    const wrap = element => renderToStaticMarkup(React.createElement(MemoryRouter, null, element));
    const html = wrap(React.createElement(GettingStartedView, { steps: getSetupSteps(empty) }));
    assert.match(html, /You(&#x27;|')re 0 of 5 steps complete/);
    assert.match(html, /href="\/settings\/family"/);
    assert.match(wrap(React.createElement(InviteFamilyCard)), /Invite Family/);

    assert.match(ROLE_DESCRIPTIONS.viewer, /cannot make changes/);
    assert.match(CHILD_VIEW_EXPLANATION, /^Child View allows your child/);
  } finally {
    await server.close();
  }
});
