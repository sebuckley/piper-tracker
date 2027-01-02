import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import React from "react";
import TestRenderer, { act } from "react-test-renderer";

let server;
let ProfileImagePicker;

before(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.document = {
    body: { style: {} },
    getElementById: () => null,
  };
  globalThis.URL.createObjectURL = () => "blob:test-image";
  globalThis.URL.revokeObjectURL = () => {};
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true },
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
  });
  ({ default: ProfileImagePicker } = await server.ssrLoadModule(
    "/src/components/ProfileImagePicker.jsx"
  ));
});

after(async () => {
  await server.close();
  delete globalThis.document;
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

function textContent(node) {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(textContent).join("");
  return node?.children ? textContent(node.children) : "";
}

function findButton(root, label) {
  return root.findAllByType("button").find(
    (button) => button.props["aria-label"] === label || textContent(button).trim() === label
  );
}

function findCropViewport(root) {
  return root.findAll((node) =>
    node.type === "div" && node.props.style?.touchAction === "none"
  )[0];
}

function pointerEvent(pointerId, clientX, clientY, target) {
  return {
    pointerId,
    pointerType: "touch",
    button: 0,
    clientX,
    clientY,
    preventDefault() {},
    currentTarget: target,
  };
}

async function renderPicker() {
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(
      React.createElement(ProfileImagePicker, {
        label: "Test",
        initials: "T",
        onUpload: async () => {},
        onRemove: async () => {},
      })
    );
  });
  await act(async () => {
    renderer.root.findByType("input").props.onChange({
      target: {
        files: [{ type: "image/png", size: 1000 }],
      },
    });
  });
  return renderer;
}

test("crop controls preserve state when modes change and reset explicitly", async () => {
  const renderer = await renderPicker();
  const root = renderer.root;
  assert.equal(findButton(root, "Touch controls").props["aria-pressed"], true);

  await act(async () => findButton(root, "Zoom in").props.onClick());
  const zoomedWidth = findCropViewport(root)
    .findByType("img").props.style.width;
  assert.equal(zoomedWidth, "120%");

  await act(async () => findButton(root, "Button controls").props.onClick());
  assert.equal(findButton(root, "Button controls").props["aria-pressed"], true);
  assert.equal(
    findCropViewport(root).findByType("img").props.style.width,
    zoomedWidth
  );
  assert.ok(findButton(root, "Move image up"));
  assert.ok(findButton(root, "Move image down"));
  assert.ok(findButton(root, "Move image left"));
  assert.ok(findButton(root, "Move image right"));

  await act(async () => findButton(root, "Reset crop").props.onClick());
  assert.equal(findCropViewport(root).findByType("img").props.style.width, "100%");
  await act(async () => renderer.unmount());
});

test("crop pointer handlers pinch and continue dragging after cancellation", async () => {
  const renderer = await renderPicker();
  const viewport = findCropViewport(renderer.root);
  const target = {
    clientWidth: 300,
    clientHeight: 300,
    setPointerCapture() {},
    hasPointerCapture: () => true,
    releasePointerCapture() {},
  };

  await act(async () => {
    viewport.props.onPointerDown(pointerEvent(1, 100, 150, target));
    viewport.props.onPointerDown(pointerEvent(2, 200, 150, target));
    viewport.props.onPointerMove(pointerEvent(1, 50, 150, target));
    viewport.props.onPointerMove(pointerEvent(2, 250, 150, target));
  });
  assert.equal(findCropViewport(renderer.root).findByType("img").props.style.width, "200%");

  await act(async () => {
    viewport.props.onPointerCancel(pointerEvent(2, 250, 150, target));
    viewport.props.onPointerMove(pointerEvent(1, 75, 175, target));
  });
  const style = findCropViewport(renderer.root).findByType("img").props.style;
  assert.notEqual(style.left, "0%");
  assert.notEqual(style.top, "0%");

  await act(async () => renderer.unmount());
});
