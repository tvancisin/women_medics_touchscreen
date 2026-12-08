export type GuideRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type GuidePlacement = "above" | "center" | "below-start" | "below-end";
type GuideStep = {
  title: string;
  description: string;
  targets: string[];
  placement: GuidePlacement;
  showTapHint?: boolean;
};

export const experienceGuideSteps: GuideStep[] = [
  {
    title: "Timeline",
    description: "Track the year and historical events as you move through the story.",
    targets: ['[data-guide-target="timeline"]'],
    placement: "above",
  },
  {
    title: "Back and forth",
    description: "Use the arrows on either side to move between moments in the story. Back becomes available after the first moment.",
    targets: [".milestone-arrow--back", ".milestone-arrow--next"],
    placement: "center",
  },
  {
    title: "Explore the map",
    description: "Drag to move. Pinch to zoom.",
    targets: [".map-instructions"],
    placement: "below-end",
  },
  {
    title: "Tap for details",
    description: "Only some circles show details when tapped.",
    targets: ['[data-guide-target="map-details"]'],
    placement: "below-end",
    showTapHint: true,
  },
  {
    title: "Reset",
    description: "Tap RESET to return to the intro screen and start the story again.",
    targets: [".reset-button"],
    placement: "below-start",
  },
];

export function getGuideHighlightRect(
  target: GuideRect,
  viewportWidth: number,
  viewportHeight: number,
): GuideRect {
  // Pad the target, keeping the highlight outline inside the visible screen.
  const left = Math.max(4, target.left - 8);
  const top = Math.max(4, target.top - 8);
  const right = Math.min(viewportWidth - 4, target.left + target.width + 8);
  const bottom = Math.min(viewportHeight - 4, target.top + target.height + 8);
  return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

export function getGuidePanelPosition(
  placement: GuidePlacement,
  target: GuideRect | undefined,
  viewportWidth: number,
  viewportHeight: number,
  panelWidth: number,
  panelHeight: number,
) {
  let left = (viewportWidth - panelWidth) / 2;
  let top = (viewportHeight - panelHeight) / 2;

  if (target && placement === "above") top = target.top - panelHeight - 20;
  if (target && (placement === "below-start" || placement === "below-end")) {
    left = placement === "below-start" ? target.left : target.left + target.width - panelWidth;
    top = target.top + target.height + 20;
  }

  // A resized or short viewport must not push the guide's controls off screen.
  return {
    left: Math.max(16, Math.min(left, viewportWidth - panelWidth - 16)),
    top: Math.max(16, Math.min(top, viewportHeight - panelHeight - 16)),
  };
}
