<script lang="ts">
  type HistoricalEvent = {
    startYear: number;
    endYear: number;
    description: string;
  };

  export let events: HistoricalEvent[] = [];
  export let currentYear: number;
  export let domainStartYear: number;
  export let domainEndYear: number;
  export let height: number;
  export let timelineY: number;
  export let yearToX: (year: number) => number;

  const labelLineHeight = 14;
  // Reserve two lines plus a gap for each of the alternating label rows.
  const labelRowHeight = labelLineHeight * 2 + 4;

  const getEventLabelLines = (description: string) => {
    // Explicit breaks keep the wording grouped naturally; longer new labels also wrap.
    if (description.includes("\n")) return description.split(/\r?\n/);

    const words = description.trim().split(/\s+/);
    if (words.length <= 2) return [description];

    const splitIndex = Math.ceil(words.length / 2);
    return [words.slice(0, splitIndex).join(" "), words.slice(splitIndex).join(" ")];
  };

  $: eventBandHeight = Math.max(0, height - timelineY);
  $: eventBandY = timelineY;
</script>

{#each events as event, index (event.description + index)}
  {@const start = event.startYear}
  {@const end = event.endYear}
  {@const visibleStart = Math.max(start, domainStartYear)}
  {@const visibleEnd = Math.min(end, currentYear, domainEndYear)}
  {@const isVisible = visibleEnd >= visibleStart}
  {#if isVisible}
    {@const x1 = yearToX(visibleStart)}
    {@const x2 = yearToX(visibleEnd)}
    {@const labelLines = getEventLabelLines(event.description)}
    {@const accessibleLabel = event.description.replace(/\s+/g, " ")}
    <rect
      class="historical-event"
      x={Math.min(x1, x2)}
      y={eventBandY}
      width={Math.max(1, Math.abs(x2 - x1))}
      height={eventBandHeight}
      fill="#fff"
      aria-label={accessibleLabel}
    />
    <!-- Keep each event on a stable alternating row as the timeline advances. -->
    <text
      class="event-label"
      x={x2 - 5}
      y={eventBandY + eventBandHeight - 5 - (index % 2) * labelRowHeight -
        (labelLines.length - 1) * labelLineHeight}
      text-anchor={event.startYear <= domainStartYear ? "start" : "end"}
      aria-label={accessibleLabel}
    >
      {#each labelLines as line, lineIndex}
        <tspan x={x2 - 5} dy={lineIndex === 0 ? 0 : labelLineHeight}>{line}</tspan>
      {/each}
    </text>
  {/if}
{/each}

<style>
  .historical-event {
    opacity: 0.15;
    pointer-events: none;
  }
  .event-label {
    fill: rgb(172, 172, 172);
    font-size: 11px;
    font-weight: 600;
    pointer-events: none;
  }
</style>
