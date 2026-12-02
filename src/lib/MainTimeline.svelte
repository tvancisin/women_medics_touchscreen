<script lang="ts">
  import { historicalEvents } from "./utils/const";
  import HistoricalEvents from "./HistoricalEvents.svelte";
  import DoctorsAreaChart from "./DoctorsAreaChart.svelte";
  import UniAreaChart from "./UniAreaChart.svelte";
  import Milestone from "./Milestone.svelte";

  type WomenMedicsDatum = { year: number; number: number };
  type TimelineMilestone = {
    id: string;
    year: number;
    label: string;
    renderOnTimeline?: boolean;
  };
  type RenderedMilestone = TimelineMilestone & { milestoneIds: string[] };

  export let width = 0;
  export let height = 0;
  export let currentYear: number;
  export let startYear: number;
  export let universityEstablishedYear: number;
  export let endYear: number;
  export let timelineDomainStart: number;
  export let timelineDomainEnd: number;
  export let timelineY: number;
  export let axisStart: number;
  export let axisRight: number;
  export let milestones: TimelineMilestone[] = [];
  export let pausedMilestoneId: string | null = null;
  export let menComparisonRequested = false;
  export let activeMilestoneStemTipBottomOffset = 90;
  export let womenDoctorsData: unknown = [];
  export let womenMedicsData: WomenMedicsDatum[] = [];
  export let menMedicsData: WomenMedicsDatum[] = [];
  export let yearToX: (year: number) => number;
  export let timelineStretchProgress = 0;
  export let womenMedicsMarkerY = 0;

  const tickLength = 5;
  const inactiveMilestoneLabelLeftExtent = 8;
  const inactiveMilestoneLabelRightExtent = 6;
  const inactiveMilestoneLabelGap = 2;
  const activeMilestoneLabelGap = 6;
  const womenMedicsAreaChartStartYear = 1914;
  const womenMedicsAreaChartOverlapYear = 1916;
  const womenMedicsCountStartYear = 1916;
  const womenMedicsCountEndYear = 1966;
  const areaChartMilestoneLabelGap = 1;
  const womenMedicalEducationPeriodStartYear = 1886;
  const womenMedicalEducationPeriodEndYear = 1911;
  // Every other year gives 12 evenly spaced interior ticks instead of 24.
  const womenMedicalEducationPeriodTickYears = Array.from(
    {
      length: Math.floor(
        (womenMedicalEducationPeriodEndYear -
          womenMedicalEducationPeriodStartYear -
          1) /
          2,
      ),
    },
    (_, index) => womenMedicalEducationPeriodStartYear + (index + 1) * 2,
  );
  const mutedInactiveMilestoneYears = new Set([1886, 1889, 1911, 1915]);
  let expandedMilestonePathLength = 0;
  let inactiveMilestoneLabelXs = new Map<string, number>();
  let milestoneComponents: Record<string, Milestone | null> = {};
  let uniAreaChart: UniAreaChart;
  let womenMedicsCountLabel = "";
  let yearLabelWidth = 60;

  function measureYearLabel(element: SVGTextElement) {
    const updateWidth = () => {
      // Include the outline so the visible text stays inside the right margin.
      yearLabelWidth = Math.ceil(element.getComputedTextLength()) + 2;
    };
    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);
    updateWidth();
    return { destroy: () => observer.disconnect() };
  }

  export const isSettled = () =>
    (uniAreaChart?.isSettled() ?? true) &&
    Object.values(milestoneComponents).every(
      (component) => !component || component.isSettled(),
    );
  const buildTimelineTickValues = (maxYear: number) => {
    const values = [startYear];
    for (let year = 1600; year <= maxYear; year += 50) values.push(year);
    return values;
  };
  const buildMinorTimelineTickValues = (maxYear: number) => {
    const values = [];
    for (let year = 1625; year < maxYear; year += 50) values.push(year);
    return values;
  };

  $: currentYearX = yearToX(currentYear);
  // Keep the expanded stem 40px below the top when the timeline moves;
  // clamp its length so it cannot turn negative in a very short viewport.
  $: expandedMilestonePathLength = Math.max(0, timelineY - 40);
  $: yearCounterPanelX = currentYearX;
  $: yearCounterTextX = yearCounterPanelX;
  $: yearsSinceUniversityEstablished = Math.max(
    0,
    Math.floor(currentYear) - universityEstablishedYear,
  );
  $: yearCounterUnit = yearsSinceUniversityEstablished === 1 ? "Year" : "Years";
  $: axisEnd = currentYearX;
  $: fullTickValues =
    width > 0 && height > 0 ? buildTimelineTickValues(endYear) : [];
  $: fullMinorTickValues =
    width > 0 && height > 0 ? buildMinorTimelineTickValues(endYear) : [];
  $: tickValues =
    width > 0 && height > 0 ? buildTimelineTickValues(currentYear) : [];
  $: minorTickValues =
    width > 0 && height > 0 ? buildMinorTimelineTickValues(currentYear) : [];
  $: displayYear = Math.floor(currentYear);
  $: isCurrentYearInTimelineDomain =
    currentYear >= timelineDomainStart && currentYear <= timelineDomainEnd;
  // Chart counts follow the data while the travelling circle stays on the timeline.
  $: showDoctorsCount =
    currentYear >= womenMedicalEducationPeriodStartYear &&
    currentYear < womenMedicalEducationPeriodEndYear;
  $: showWomenMedicsCount =
    currentYear >= womenMedicsCountStartYear &&
    currentYear <= womenMedicsCountEndYear;
  const buildRenderedMilestones = (maximumYear = Number.POSITIVE_INFINITY) => {
    const milestonesByYear = new Map<number, TimelineMilestone[]>();

    for (const milestone of milestones) {
      if (maximumYear < milestone.year || milestone.renderOnTimeline === false)
        continue;
      const milestonesForYear = milestonesByYear.get(milestone.year) ?? [];
      milestonesForYear.push(milestone);
      milestonesByYear.set(milestone.year, milestonesForYear);
    }

    return Array.from(milestonesByYear.values()).map((milestonesForYear) => {
      const labelMilestone = milestonesForYear[milestonesForYear.length - 1];
      return {
        ...labelMilestone,
        milestoneIds: milestonesForYear.map((milestone) => milestone.id),
      } satisfies RenderedMilestone;
    });
  };
  $: timelineMilestones = buildRenderedMilestones();
  $: visibleMilestones = buildRenderedMilestones(displayYear);
  $: inactiveMilestoneLabelXs = (() => {
    const labelXs = new Map<string, number>();
    let nextLeft = Number.POSITIVE_INFINITY;
    const rightBoundaryX =
      yearToX(womenMedicsAreaChartStartYear) - areaChartMilestoneLabelGap;

    for (const milestone of [...timelineMilestones].reverse()) {
      const targetX = yearToX(milestone.year);

      // The spacing rule protects the chart that begins in 1914. Keep 1916
      // in this pass so its inactive stem sits left of the chart, then let
      // the nearby 1911 milestone retain the standard gap to its left.
      // Later milestones remain anchored to their own years.
      if (
        milestone.year >= womenMedicsAreaChartStartYear &&
        milestone.year !== womenMedicsAreaChartOverlapYear
      ) {
        labelXs.set(milestone.id, targetX);
        continue;
      }

      const maximumX = Number.isFinite(nextLeft)
        ? nextLeft -
          inactiveMilestoneLabelGap -
          inactiveMilestoneLabelRightExtent
        : rightBoundaryX - inactiveMilestoneLabelRightExtent;
      const labelX = Math.min(targetX, maximumX);

      labelXs.set(milestone.id, labelX);
      nextLeft = labelX - inactiveMilestoneLabelLeftExtent;
    }

    return labelXs;
  })();
  $: milestoneComparison300LineY = timelineY - expandedMilestonePathLength + 20;
  $: milestoneComparison110LineY = milestoneComparison300LineY + 40;
  $: milestoneComparison300StartX = yearToX(1726) + 5;
  $: milestoneComparison110StartX = yearToX(1916) + 5;
  $: milestoneComparisonEndX = yearToX(2026) - 5;
  $: milestoneComparison1916LineY = height / 2;
  $: milestoneComparison1916StartX = yearToX(1726) + 5;
  $: milestoneComparison1916EndX = yearToX(1916) - 5;
  $: milestoneComparison1916LabelX =
    (milestoneComparison1916StartX + milestoneComparison1916EndX) / 2;
  $: milestoneComparison300LabelX =
    (milestoneComparison300StartX + milestoneComparisonEndX) / 2;
  $: milestoneComparison110LabelX =
    (milestoneComparison110StartX + milestoneComparisonEndX) / 2;
</script>

<svg {width} {height}>
  {#if width > 0 && height > 0}
    <defs>
      <marker
        id="milestone-comparison-arrow"
        viewBox="0 0 10 10"
        refX="5"
        refY="5"
        markerWidth="6"
        markerHeight="6"
        orient="auto-start-reverse"
      >
        <path d="M 0 0 L 10 5 L 0 10 z" class="milestone-comparison-arrow" />
      </marker>
    </defs>
    <!-- shaded background above  -->
    <rect
      x="0"
      y={timelineY - 25}
      {width}
      height="25"
      fill="rgba(0, 0, 0, 0.2)"
      aria-hidden="true"
    ></rect>

    <!-- background below -->
    <rect
      class="timeline-background"
      x="0"
      y={timelineY}
      {width}
      height={height - timelineY}
      aria-hidden="true"
    ></rect>

    <!-- <g class="timeline-underlay" aria-hidden="true">
      <line
        class="domain"
        x1={axisStart}
        y1={timelineY}
        x2={axisRight}
        y2={timelineY}
      ></line>

      {#each fullTickValues as year}
        {#if !(timelineStretchProgress > 0 && year === 1900)}
          <g
            class="tick"
            transform={`translate(${yearToX(year)}, ${timelineY})`}
          >
            <line x1="0" y1="0" x2="0" y2={tickLength}></line>
            <text x="0" y={tickLength + 16} text-anchor="middle">{year}</text>
          </g>
        {/if}
      {/each}

      {#each fullMinorTickValues as year}
        <g
          class="minor-tick"
          transform={`translate(${yearToX(year)}, ${timelineY})`}
        >
          <line x1="0" y1="0" x2="0" y2={tickLength}></line>
        </g>
      {/each}
    </g> -->

    {#if currentYear >= 1583}
      <line
        class="domain"
        x1={yearToX(1583)}
        y1={timelineY}
        x2={axisEnd}
        y2={timelineY}
      ></line>
    {/if}

    {#each tickValues as year}
      {#if !(timelineStretchProgress > 0 && year === 1900)}
        <g class="tick" transform={`translate(${yearToX(year)}, ${timelineY})`}>
          <line x1="0" y1="0" x2="0" y2={tickLength}></line>
          {#if year !== startYear}
            <text x="0" y={tickLength + 20} text-anchor="middle">{year}</text>
          {/if}
        </g>
      {/if}
    {/each}

    {#each minorTickValues as year}
      <g
        class="minor-tick"
        transform={`translate(${yearToX(year)}, ${timelineY})`}
      >
        <line x1="0" y1="0" x2="0" y2={tickLength}></line>
      </g>
    {/each}

    {#if timelineStretchProgress > 0}
      <g class="timeline-stretch-ticks" opacity={timelineStretchProgress}>
        {#each womenMedicalEducationPeriodTickYears as year}
          <g
            class="tick"
            transform={`translate(${yearToX(year)}, ${timelineY})`}
          >
            <line x1="0" y1="0" x2="0" y2={tickLength}></line>
          </g>
        {/each}
      </g>
    {/if}

    <HistoricalEvents
      events={historicalEvents}
      {currentYear}
      domainStartYear={timelineDomainStart}
      domainEndYear={timelineDomainEnd}
      {height}
      {timelineY}
      {yearToX}
    />

    <DoctorsAreaChart
      {womenDoctorsData}
      {currentYear}
      {timelineY}
      {yearToX}
      {womenMedicsData}
      showStudentCount={showDoctorsCount}
    />

    <UniAreaChart
      bind:this={uniAreaChart}
      bind:markerY={womenMedicsMarkerY}
      bind:countLabel={womenMedicsCountLabel}
      {width}
      {currentYear}
      domainStartYear={timelineDomainStart}
      domainEndYear={timelineDomainEnd}
      {timelineY}
      {yearToX}
      {womenMedicsData}
      {menMedicsData}
      menComparisonActive={menComparisonRequested}
      {showWomenMedicsCount}
    />

    {#each visibleMilestones as milestone (milestone.id)}
      <Milestone
        bind:this={milestoneComponents[milestone.id]}
        x={yearToX(milestone.year)}
        labelX={inactiveMilestoneLabelXs.get(milestone.id) ??
          yearToX(milestone.year)}
        {height}
        {timelineY}
        label={milestone.label}
        active={milestone.milestoneIds.includes(pausedMilestoneId ?? "")}
        {activeMilestoneStemTipBottomOffset}
        mutedInactiveLabel={mutedInactiveMilestoneYears.has(milestone.year)}
        expandedPathLength={expandedMilestonePathLength}
      />
    {/each}

    {#if displayYear === 1916}
      <g
        class="milestone-comparison"
        aria-label="190 years between 1726 and 1916"
      >
        <line
          x1={milestoneComparison1916StartX}
          y1={milestoneComparison1916LineY}
          x2={milestoneComparison1916EndX}
          y2={milestoneComparison1916LineY}
          marker-start="url(#milestone-comparison-arrow)"
          marker-end="url(#milestone-comparison-arrow)"
        />
        <text
          x={milestoneComparison1916LabelX}
          y={milestoneComparison1916LineY - 10}
          text-anchor="middle">190 years</text
        >
      </g>
    {/if}

    {#if displayYear === 2026}
      <Milestone
        bind:this={milestoneComponents["end"]}
        x={yearToX(2026)}
        {height}
        {timelineY}
        label="2026"
        labelOnLeft={true}
        expandedInactive={true}
        expandedPathLength={expandedMilestonePathLength}
      />
      <g
        class="milestone-comparison"
        aria-label="300 years between 1726 and 2026"
      >
        <line
          x1={milestoneComparison300StartX}
          y1={milestoneComparison300LineY}
          x2={milestoneComparisonEndX}
          y2={milestoneComparison300LineY}
          marker-start="url(#milestone-comparison-arrow)"
          marker-end="url(#milestone-comparison-arrow)"
        />
        <text
          x={milestoneComparison300LabelX}
          y={milestoneComparison300LineY - 10}
          text-anchor="middle">Men: 300 years</text
        >
      </g>
      <g
        class="milestone-comparison"
        aria-label="110 years between 1916 and 2026"
      >
        <line
          x1={milestoneComparison110StartX}
          y1={milestoneComparison110LineY}
          x2={milestoneComparisonEndX}
          y2={milestoneComparison110LineY}
          marker-start="url(#milestone-comparison-arrow)"
          marker-end="url(#milestone-comparison-arrow)"
        />
        <text
          x={milestoneComparison110LabelX}
          y={milestoneComparison110LineY - 10}
          text-anchor="middle">Women: 110 years</text
        >
      </g>
    {/if}

    <!-- Render last so the travelling timeline marker remains above every chart and milestone layer. -->
    {#if isCurrentYearInTimelineDomain}
      <circle
        cx={currentYearX}
        cy={timelineY}
        r="7"
        fill="#fff"
        stroke="black"
        stroke-width="2"
      ></circle>
      {#if currentYear < endYear}
        <!-- Stop at the right margin; the final year is already on its stem. -->
        <text
          use:measureYearLabel
          class="current-year-label"
          x={Math.min(currentYearX + 8, width - yearLabelWidth - 5)}
          y={timelineY + 27}
          text-anchor="start"
        >
          {displayYear}
        </text>
      {/if}
    {/if}
  {/if}
</svg>

<!-- Render outside the SVG so cards and other chart layers cannot hide the count. -->
{#if width > 0 && height > 0 && womenMedicsCountLabel}
  <div
    class="women-medics-count"
    style:left={`${currentYearX}px`}
    style:top={`${womenMedicsMarkerY}px`}
    style:max-width={`${Math.max(0, width - currentYearX - 20)}px`}
  >
    {womenMedicsCountLabel}
  </div>
{/if}

<style>
  svg {
    position: relative;
    z-index: 1;
    display: block;
    pointer-events: none;
  }

  .domain {
    stroke: rgb(255, 255, 255);
    stroke-width: 2px;
  }

  .women-medics-count {
    position: absolute;
    z-index: 4;
    width: max-content;
    box-sizing: border-box;
    padding: 4px 8px;
    border-radius: 4px;
    background: #000;
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
    transform: translateY(-50%);
    pointer-events: none;
  }

  .timeline-underlay {
    opacity: 0.4;
  }

  .timeline-background {
    fill: #000000d7;
  }

  .tick line {
    stroke: #fff;
  }

  .minor-tick line {
    stroke: #fff;
  }

  .tick text {
    fill: #fff;
    font-size: 16px;
    font-weight: 500;
  }

  .current-year-label {
    fill: #fff;
    font-size: 24px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.06em;
    stroke: #000;
    stroke-width: 3px;
    stroke-linejoin: round;
    paint-order: stroke fill;
  }

  .milestone-comparison line {
    stroke: rgba(180, 180, 180, 0.95);
    stroke-width: 1.5;
  }

  .milestone-comparison-arrow {
    fill: rgba(180, 180, 180, 0.95);
  }

  .milestone-comparison text {
    fill: rgba(180, 180, 180, 0.95);
    font-size: 14px;
    font-weight: 500;
    pointer-events: none;
  }
</style>
