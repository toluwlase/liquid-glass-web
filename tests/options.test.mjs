import test from "node:test";
import assert from "node:assert/strict";
import { LiquidGlassController, VERSION, normalizeOptions } from "../src/index.js";

test("exports a semantic version", () => {
  assert.equal(VERSION, "0.1.0");
});

test("normalizes unsafe performance and optical values", () => {
  const options = normalizeOptions({
    magnification: 9,
    pointerFrameMs: 1,
    scrollSettleMs: 900,
    lensDurationMs: 4,
    theme: "sepia"
  });
  assert.equal(options.magnification, 1.3);
  assert.equal(options.pointerFrameMs, 8);
  assert.equal(options.scrollSettleMs, 500);
  assert.equal(options.lensDurationMs, 80);
  assert.equal(options.theme, "auto");
});

test("keeps custom selectors and opt-out flags", () => {
  const options = normalizeOptions({
    surfaceSelector: ".glass",
    actionSelector: ".action",
    groupSelector: ".toolbar",
    observe: false,
    localLenses: false,
    sharedLenses: false
  });
  assert.equal(options.surfaceSelector, ".glass");
  assert.equal(options.actionSelector, ".action");
  assert.equal(options.groupSelector, ".toolbar");
  assert.equal(options.observe, false);
  assert.equal(options.localLenses, false);
  assert.equal(options.sharedLenses, false);
});

test("controller is inert without a browser root", () => {
  const controller = new LiquidGlassController({ root: null });
  assert.equal(controller.mount(), controller);
  assert.equal(controller.mounted, false);
});
