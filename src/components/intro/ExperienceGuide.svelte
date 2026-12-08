<script lang="ts">
  import { onMount, tick } from "svelte";
  import {
    experienceGuideSteps,
    getGuideHighlightRect,
    getGuidePanelPosition,
    type GuideRect,
  } from "./guide";

  export let onComplete: () => void = () => {};
  export let stepIndex = 0;

  let mounted = false;
  let viewportWidth = 0;
  let viewportHeight = 0;
  let panelWidth = 0;
  let panelHeight = 0;
  let highlights: GuideRect[] = [];
  let dialog: HTMLDialogElement;
  let nextButton: HTMLButtonElement;

  $: step = experienceGuideSteps[stepIndex];
  $: isLastStep = stepIndex === experienceGuideSteps.length - 1;

  const updateHighlights = (index: number) => {
    highlights = experienceGuideSteps[index].targets.flatMap((selector) => {
      const element = document.querySelector(selector);
      if (!element) return [];
      const bounds = element.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return [];
      return [getGuideHighlightRect(bounds, viewportWidth, viewportHeight)];
    });
  };

  const updateHighlightsAfterRender = async (index: number) => {
    // The circle hint is inserted for its guide step; measure it after the DOM updates.
    await tick();
    if (mounted && index === stepIndex) updateHighlights(index);
  };

  $: if (viewportWidth && viewportHeight) updateHighlightsAfterRender(stepIndex);
  $: panelPosition = getGuidePanelPosition(
    step.placement, highlights[0], viewportWidth, viewportHeight, panelWidth, panelHeight,
  );

  const handleNext = () => {
    if (isLastStep) onComplete();
    else stepIndex += 1;
  };

  onMount(() => {
    mounted = true;
    // A native modal keeps touches and keyboard focus out of the story during the guide.
    dialog.showModal();
    updateHighlights(stepIndex);
    nextButton.focus({ preventScroll: true });

    const observer = new ResizeObserver(() => updateHighlights(stepIndex));
    observer.observe(document.documentElement);
    for (const selector of experienceGuideSteps.flatMap((item) => item.targets)) {
      const element = document.querySelector(selector);
      if (element) observer.observe(element);
    }
    return () => {
      mounted = false;
      observer.disconnect();
      if (dialog.open) dialog.close();
    };
  });
</script>

<svelte:window bind:innerWidth={viewportWidth} bind:innerHeight={viewportHeight} />

<dialog
  bind:this={dialog}
  aria-labelledby="experience-guide-title"
  aria-describedby="experience-guide-description"
  on:cancel={(event) => { event.preventDefault(); onComplete(); }}
>
  <svg
    class="guide-spotlight"
    width={viewportWidth}
    height={viewportHeight}
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <mask id="experience-guide-mask" maskUnits="userSpaceOnUse">
        <rect width={viewportWidth} height={viewportHeight} fill="white" />
        {#each highlights as highlight}
          <rect
            x={highlight.left} y={highlight.top}
            width={highlight.width} height={highlight.height}
            rx="8" fill="black"
          />
        {/each}
      </mask>
    </defs>
    <rect
      width={viewportWidth} height={viewportHeight}
      fill="rgba(0, 0, 0, 0.45)" mask="url(#experience-guide-mask)"
    />
    {#each highlights as highlight}
      <rect
        x={highlight.left} y={highlight.top}
        width={highlight.width} height={highlight.height}
        rx="8" fill="none" stroke="white" stroke-width="3"
      />
    {/each}
  </svg>

  <div
    class="guide-panel"
    bind:clientWidth={panelWidth}
    bind:clientHeight={panelHeight}
    style:left={`${panelPosition.left}px`}
    style:top={`${panelPosition.top}px`}
  >
    <div aria-live="polite" aria-atomic="true">
      <p class="guide-progress">Step {stepIndex + 1} of {experienceGuideSteps.length}</p>
      <h2 id="experience-guide-title">{step.title}</h2>
      <p id="experience-guide-description">{step.description}</p>
    </div>
    <div class="guide-actions">
      {#if !isLastStep}
        <button class="guide-skip" type="button" on:click={onComplete}>Skip guide</button>
      {/if}
      {#if stepIndex > 0}
        <button type="button" on:click={() => stepIndex -= 1}>Back</button>
      {/if}
      <button bind:this={nextButton} class="guide-next" type="button" on:click={handleNext}>
        {isLastStep ? "Start exploring" : "Next"}
      </button>
    </div>
  </div>
</dialog>

<style>
  dialog {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: #fff;
    overflow: hidden;
  }

  dialog::backdrop {
    background: transparent;
  }

  .guide-spotlight {
    position: fixed;
    inset: 0;
    pointer-events: none;
  }

  .guide-panel {
    position: fixed;
    width: min(24rem, calc(100vw - 32px));
    max-height: calc(100vh - 32px);
    padding: 20px;
    overflow-y: auto;
    color-scheme: dark;
    border: 1px solid rgba(107, 107, 107, 0.35);
    border-radius: 8px;
    background: #151c24;
    box-shadow: 0 8px 32px rgb(0 0 0 / 50%);
  }

  .guide-progress {
    margin: 0 0 8px;
    color: #c7cdd4;
    font-size: 13px;
  }

  h2 {
    margin: 0;
    font-size: 24px;
    line-height: 1.2;
  }

  #experience-guide-description {
    margin: 12px 0 20px;
    font-size: 16px;
    line-height: 1.5;
  }

  .guide-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
  }

  button {
    min-height: 48px;
    padding: 10px 16px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: #fff;
    font-size: 18px;
    cursor: pointer;
    touch-action: manipulation;
  }

  .guide-next {
    min-height: 2.75rem;
    padding: 0.65rem 1.1rem;
    border-radius: 0.2rem;
    background: #495563;
    font-size: inherit;
    font-weight: 700;
    line-height: 1.2;
  }

  .guide-skip {
    margin-right: auto;
    padding: 10px 0;
    border-color: transparent;
    color: #c7cdd4;
    font-size: 14px;
  }

  button:hover {
    filter: brightness(1.2);
  }

  .guide-next:hover {
    filter: brightness(1.14);
  }

  button:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
  }

  .guide-next:focus-visible {
    outline-offset: 4px;
  }
</style>
