import assert from "node:assert/strict";
import test from "node:test";
import {
  experienceGuideSteps,
  getGuideHighlightRect,
  getGuidePanelPosition,
} from "../src/components/intro/guide.ts";

test("guide follows the requested order and highlights both navigation arrows", () => {
  assert.deepEqual(experienceGuideSteps.map(step => step.title), [
    "Timeline", "Back and next", "Explore the map", "Tap for details", "Reset",
  ]);
  assert.deepEqual(experienceGuideSteps[1].targets, [
    ".milestone-arrow--back", ".milestone-arrow--next",
  ]);
});

test("the circle hint is reserved for its separate map-details explanation", () => {
  assert.equal(experienceGuideSteps[2].description, "Drag to move. Pinch to zoom.");
  assert.deepEqual(experienceGuideSteps.filter(step => step.showTapHint).map(step => step.title), [
    "Tap for details",
  ]);
  assert.deepEqual(experienceGuideSteps[3].targets, ['[data-guide-target="map-details"]']);
});

test("spotlights pad targets and keep outlines inside the screen", () => {
  assert.deepEqual(getGuideHighlightRect({ left: 100, top: 80, width: 80, height: 40 }, 1920, 1080), {
    left: 92, top: 72, width: 96, height: 56,
  });
  assert.deepEqual(getGuideHighlightRect({ left: 0, top: 990, width: 1920, height: 90 }, 1920, 1080), {
    left: 4, top: 982, width: 1912, height: 94,
  });
});

test("timeline explanation sits above its highlight and arrow explanation stays centered", () => {
  const target = { left: 4, top: 982, width: 1912, height: 94 };
  assert.deepEqual(getGuidePanelPosition("above", target, 1920, 1080, 384, 240), {
    left: 768, top: 722,
  });
  assert.deepEqual(getGuidePanelPosition("center", target, 1920, 1080, 384, 240), {
    left: 768, top: 420,
  });
});

test("every guide panel remains within narrow, short, and large viewports", () => {
  for (const [width, height] of [[320, 568], [768, 480], [1920, 1080], [3840, 2560]]) {
    const panelWidth = Math.min(384, width - 32);
    const panelHeight = 280;
    for (const step of experienceGuideSteps) {
      for (const target of [
        { left: 0, top: 0, width: 100, height: 80 },
        { left: width - 100, top: height - 80, width: 100, height: 80 },
        undefined,
      ]) {
        const position = getGuidePanelPosition(step.placement, target, width, height, panelWidth, panelHeight);
        assert.ok(position.left >= 16 && position.left + panelWidth <= width - 16);
        assert.ok(position.top >= 16 && position.top + panelHeight <= height - 16);
      }
    }
  }
});
