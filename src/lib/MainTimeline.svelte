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
  const womenMedicsMarkerStartYear = 1916;
  const womenMedicsMarkerEndYear = 1966;
  const areaChartMilestoneLabelGap = 1;
  const womenMedicalEducationPeriodStartYear = 1886;
  const womenMedicalEducationPeriodEndYear = 1911;
  const womenMedicalEducationPeriodHeight = 70;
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
  $: expandedMilestonePathLength = height - 100;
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
  // During the expanded medical-education period, the doctors chart takes
  // ownership of the travelling marker. The endpoints deliberately hand off
  // at 1886 and back at 1911.
  $: isDoctorsChartMarkerActive =
    currentYear >= womenMedicalEducationPeriodStartYear &&
    currentYear < womenMedicalEducationPeriodEndYear;
  $: isWomenMedicsChartMarkerActive =
    currentYear >= womenMedicsMarkerStartYear &&
    currentYear <= womenMedicsMarkerEndYear;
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
  $: milestoneComparison300LineY =
    timelineY - expandedMilestonePathLength + 20;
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
    <!-- gradient -->
    <rect
      x="0"
      y={timelineY - 25}
      {width}
      height="25"
      fill="rgba(0, 0, 0, 0.2)"
      aria-hidden="true"
    ></rect>
    <!-- timeline background -->
    <rect
      class="timeline-background"
      x="0"
      y={timelineY}
      {width}
      height={height - timelineY}
      aria-hidden="true"
    ></rect>

    <!-- school/college period -->
    {#if currentYear >= womenMedicalEducationPeriodStartYear && currentYear <= womenMedicalEducationPeriodEndYear}
      <rect
        class="women-medical-education-period"
        x={yearToX(womenMedicalEducationPeriodStartYear)}
        y={timelineY}
        width={yearToX(womenMedicalEducationPeriodEndYear) -
          yearToX(womenMedicalEducationPeriodStartYear)}
        height={womenMedicalEducationPeriodHeight}
        aria-label="Women's medical education period, 1886 to 1911"
      ></rect>
      <!-- <line
        class="women-medical-education-period-edge"
        x1={yearToX(womenMedicalEducationPeriodStartYear)}
        y1={timelineY}
        x2={yearToX(womenMedicalEducationPeriodStartYear)}
        y2={height}
        aria-hidden="true"
      ></line>
      <line
        class="women-medical-education-period-edge"
        x1={yearToX(womenMedicalEducationPeriodEndYear)}
        y1={timelineY}
        x2={yearToX(womenMedicalEducationPeriodEndYear)}
        y2={height}
        aria-hidden="true"
      ></line> -->
      <text
        class="women-medical-education-period-label"
        x={yearToX(womenMedicalEducationPeriodStartYear) - 14}
        y={timelineY + tickLength + 16}
        text-anchor="end">{womenMedicalEducationPeriodStartYear}</text
      >
      <path
        class="women-medical-education-period-arrow"
        d="M -9 -4 L -2 0 L -9 4 Z"
        transform={`translate(${yearToX(womenMedicalEducationPeriodStartYear)}, ${timelineY + tickLength + 12})`}
        aria-hidden="true"
      />
      <text
        class="women-medical-education-period-label"
        x={yearToX(womenMedicalEducationPeriodEndYear) + 14}
        y={timelineY + tickLength + 16}
        text-anchor="start">{womenMedicalEducationPeriodEndYear}</text
      >
      <path
        class="women-medical-education-period-arrow"
        d="M 9 -4 L 2 0 L 9 4 Z"
        transform={`translate(${yearToX(womenMedicalEducationPeriodEndYear)}, ${timelineY + tickLength + 12})`}
        aria-hidden="true"
      />
      <text
        class="women-medical-education-period-label"
        x={(yearToX(womenMedicalEducationPeriodStartYear) +
          yearToX(womenMedicalEducationPeriodEndYear)) /
          2}
        y={timelineY + tickLength + 16}
        text-anchor="middle">Non-University Medical Education</text
      >
    {/if}

    <g class="timeline-underlay" aria-hidden="true">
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
    </g>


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
          <text x="0" y={tickLength + 16} text-anchor="middle">{year}</text>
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
      showTimelineMarker={isDoctorsChartMarkerActive}
    />

    <UniAreaChart
      bind:this={uniAreaChart}
      bind:markerY={womenMedicsMarkerY}
      {width}
      {currentYear}
      domainStartYear={timelineDomainStart}
      domainEndYear={timelineDomainEnd}
      {timelineY}
      {yearToX}
      {womenMedicsData}
      {menMedicsData}
      menComparisonActive={menComparisonRequested}
      showWomenMedicsMarker={isWomenMedicsChartMarkerActive}
      markerLabelOnLeft={pausedMilestoneId === "pause-1920" ||
        (pausedMilestoneId === "pause-1966" && !menComparisonRequested)}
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
    {#if isCurrentYearInTimelineDomain && !isDoctorsChartMarkerActive}
      <circle
        cx={currentYearX}
        cy={isWomenMedicsChartMarkerActive
          ? womenMedicsMarkerY
          : timelineY}
        r="7"
        fill="#fff"
        stroke="black"
        stroke-width="2"
      ></circle>
    {/if}
  {/if}
</svg>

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

  .timeline-underlay {
    opacity: 0.4;
  }

  .timeline-background {
    fill: #151c24d7;
  }

  .women-medical-education-period {
    fill: rgb(111, 99, 99);
  }

  .women-medical-education-period-edge {
    stroke: rgba(180, 180, 180, 0.95);
    stroke-width: 1px;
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

  .women-medical-education-period-label {
    fill: rgba(255, 255, 255, 0.9);
    font-size: 12px;
    font-weight: 500;
  }

  .women-medical-education-period-arrow {
    fill: rgba(180, 180, 180, 0.9);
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
