<script lang="ts">
  export let showStudentTapHint = false;
</script>

<!-- A non-interactive overlay; touches pass through to the map underneath. -->
<aside class="map-instructions" aria-label="Map interaction instructions">
  <p class="instruction-row">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M9 14V4.5a1.5 1.5 0 0 1 3 0V10" />
      <path d="M12 9a1.5 1.5 0 0 1 3 0v2" />
      <path d="M15 10a1.5 1.5 0 0 1 3 0v2" />
      <path
        d="M18 11a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6h-2.2a5 5 0 0 1-4-2l-4.2-5.6a1.7 1.7 0 0 1 2.5-2.3L9 14"
      />
    </svg>
    <span>Drag to move</span>
  </p>
  <p class="instruction-row">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M8 3H3v5M3 3l5.5 5.5M16 21h5v-5M21 21l-5.5-5.5" />
      <circle cx="9.5" cy="9.5" r="1.5" />
      <circle cx="14.5" cy="14.5" r="1.5" />
    </svg>
    <span>Pinch to zoom</span>
  </p>
  {#if showStudentTapHint}
    <p class="instruction-row">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
      </svg>
      <span>Tap a circle for name and address</span>
    </p>
  {/if}
</aside>

<style>
  .map-instructions {
    position: absolute;
    /* Leave the existing top-right Mapbox logo visible above the panel. */
    top: 5px;
    right: 5px;
    z-index: 3;
    display: grid;
    gap: 16px;
    box-sizing: border-box;
    max-width: calc(100% - 48px);
    padding: 12px 16px;
    border-radius: 5px;
    background: rgb(0, 28, 35);
    box-shadow: 0 4px 14px rgb(0 0 0 / 25%);
    color: #fff;
    font-family: var(--font-sans);
    font-size: 16px;
    font-weight: 500;
    line-height: 1.4;
    pointer-events: none;
    user-select: none;
  }

  .instruction-row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    margin: 0;
  }

  svg {
    flex: 0 0 24px;
    width: 24px;
    height: 24px;
  }

  span {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  @media (max-width: 480px) {
    .map-instructions {
      top: 48px;
      right: 12px;
      gap: 14px;
      max-width: calc(100% - 24px);
      padding: 14px;
      font-size: 15px;
    }
  }
</style>
