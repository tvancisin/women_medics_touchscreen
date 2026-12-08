<script lang="ts">
  import { onMount, tick } from "svelte";
  import { cubicOut } from "svelte/easing";
  import { getCSV, getJson } from "./components/utils/loaders";
  import { creditsByYear, milestones } from "./components/utils/const";
  import AppIntro from "./components/intro/AppIntro.svelte";
  import AppLoadingScreen from "./components/intro/AppLoadingScreen.svelte";
  import ExperienceGuide from "./components/intro/ExperienceGuide.svelte";
  import { experienceGuideSteps } from "./components/intro/guide";
  import BackgroundMap from "./components/map/BackgroundMap.svelte";
  import MainTimeline from "./components/timeline/MainTimeline.svelte";

  const baseUrl = import.meta.env.BASE_URL;
  const publicUrl = (path: string) => `${baseUrl}${path}`;

  const startYear = 1582,
    universityEstablishedYear = 1582,
    endYear = 2026;

  const timelineAdvanceYearsPerSecond = 50,
    minimumTimelineAdvanceDurationMs = 600,
    maximumTimelineAdvanceDurationMs = 3_000,
    margin = { top: 20, right: 40, bottom: 90, left: 40 };

  // keeping the detail div inside screen
  const milestoneCardWidth = 400,
    universityFoundedImageAspectRatio = 7272 / 5461,
    milestoneCardMaxHeightRatio = 0.7,
    milestoneCardStemGap = 5;
  // Heading (22px), its 10px image gap, and 12px top/bottom card padding.
  const universityFoundedCardChromeHeight = 56;
  // One 15px credit line and its 10px image gap.
  const universityFoundedMapCreditHeight = 25;

  // Position cards by their content, since several cards share the 1911 stem.
  const card_left = [1726, 1809];
  const clampedLeft = (x: number, year: number) => {
    if (card_left.includes(year)) {
      return x - milestoneCardWidth;
    } else {
      return x;
    }
  };

  const splitMilestoneYears = new Set([
      1809, 1862, 1867, 1870, 1875, 1886, 1889, 1911,
    ]),
    universityFoundedMapCredit =
      creditsByYear.find((credits) => credits.year === 1583)?.map ?? "",
    edinburgh1682MapCredit =
      creditsByYear.find((credits) => credits.year === 1682)?.map ?? "",
    schoolOfMedicineMapCredit =
      creditsByYear.find((credits) => credits.year === 1726)?.map ?? "",
    firstClassesMapCredit =
      creditsByYear.find((credits) => credits.year === 1867)?.map ?? "",
    surgeonsHallRiotMapCredit =
      creditsByYear.find((credits) => credits.year === 1870)?.map ?? "",
    physiologyStudentsMapCredit =
      creditsByYear.find((credits) => credits.year === 1875)?.map ?? "",
    schoolForWomenMapCredit =
      creditsByYear.find((credits) => credits.year === 1886)?.map ?? "",
    collegeForWomenMapCredit =
      creditsByYear.find((credits) => credits.year === 1889)?.map ?? "";
  // const womenDoctorsWarMilestoneYear = 1919;

  let height = 0,
    width = 0,
    womenMedicsMarkerY = 0,
    milestoneCardHeights: Record<string, number> = {},
    garrettJourneyData: unknown = null,
    barryJourneyData: unknown = null,
    riotData: unknown = null,
    firstClassesPathsData: unknown = null,
    physiologyPathsData: unknown = null,
    colonies: unknown = null,
    suez: unknown = null,
    edinburghRoutes: unknown = null,
    womenDoctorsWarData: unknown = null,
    womenDoctorsData: unknown = null,
    womenCareers1915Data: unknown = null,
    internationalMedics1926Data: Array<Record<string, string>> = [],
    currentYear = startYear,
    timelineAdvanceFrameId: number | null = null,
    isAdvancingTimeline = false,
    activeMilestoneIndex = -1,
    pausedAtYear: number | null = null,
    pausedMilestoneId: string | null = null,
    menComparisonRequested = false,
    csvDataReady = false,
    jsonDataReady = false,
    fontsReady = false,
    mapReady = false,
    mapWarmupProgress = 0,
    loadError = "",
    mapInstanceKey = 0,
    hasDismissedLoading = false,
    introVisible = false,
    hasEnteredExperience = false,
    guideVisible = false,
    guideStepIndex = 0,
    reloadData: (() => void) | null = null,
    backgroundMap: BackgroundMap,
    mainTimeline: MainTimeline,
    mapYear = startYear,
    mapMilestoneId: string | null = null,
    isStepReady = false,
    stepError = "",
    stepCheckFrameId: number | null = null,
    stepCheckVersion = 0,
    backButton: HTMLButtonElement,
    nextButton: HTMLButtonElement,
    navigationDirection = 1;

  $: readinessComplete = [csvDataReady, jsonDataReady, fontsReady, mapReady];
  $: readinessCount = readinessComplete.filter(Boolean).length;
  $: loadingProgress =
    (((csvDataReady ? 1 : 0) +
      (jsonDataReady ? 1 : 0) +
      (fontsReady ? 1 : 0) +
      mapWarmupProgress) /
      readinessComplete.length) *
    100;
  $: isReadyToEnter = readinessCount === readinessComplete.length && !loadError;
  $: loadingStatus = isReadyToEnter ? "Ready" : "Loading";

  let womenMedicsData: Array<{ year: number; number: number }> = [],
    menMedicsData: Array<{ year: number; number: number }> = [];
  $: activeCredits = creditsByYear.find(
    (credits) => credits.year === pausedAtYear,
  );
  $: mapCredit = activeCredits?.map ?? "";
  $: imageCredit = activeCredits?.image ?? "";
  let edinburghSevenData: Array<Record<string, string>> = [];
  let showEdinburghFortyCredits = false;
  // Each visit starts with the portraits, including after returning from Reset.
  $: if (pausedMilestoneId !== "edinburgh-forty") {
    showEdinburghFortyCredits = false;
  }
  const edinburghSevenNames = [
      "Sophia Jex-Blake",
      "Isabel Pryer",
      "Mary Pechey",
      "Matilda Chaplin",
      "Helen Evans",
      "Mary Anderson",
      "Emily Bovell",
    ],
    edinburghSevenOrder = new Map(
      edinburghSevenNames.map((name, index) => [name, index]),
    );

  type FirstClassesGeoDatum = {
    source_data?: {
      entry_year?: number | string;
    };
  };
  let firstClassesGeoData: FirstClassesGeoDatum[] = [];

  type WomenDoctorDatum = {
    source_data?: {
      "Year of student registration"?: number | string | null;
    };
  };

  type WomenCareer1915Datum = {
    source_data?: {
      career_location_1915?: {
        country?: string | null;
        region?: string | null;
      } | null;
    };
  };

  type CareerCountryCount = {
    country: string;
    count: number;
    percent: number;
  };

  const edinburghFortyImageUrl = (img?: string) => {
    const fileName = String(img ?? "").trim();
    if (!fileName || fileName.toLowerCase() === "null") return undefined;

    const normalizedPath = fileName.startsWith("/")
        ? fileName.slice(1)
        : `img/edin_forty/${fileName}`,
      src = publicUrl(normalizedPath);
    return `url("${src}")`;
  };

  const universityFoundedBackgroundImage = `url("${publicUrl("img/edinburgh_1583.jpg")}")`;
  type PhysiologyGeoDatum = {
    source_data?: {
      entry_year?: number | string;
    };
  };
  let womenPhysiologyGeoData: PhysiologyGeoDatum[] = [];

  const getStudentRegistrationYear = (doctor: WomenDoctorDatum) => {
    const rawYear = doctor.source_data?.["Year of student registration"];

    if (rawYear === null || rawYear === undefined || rawYear === "") {
      return Number.POSITIVE_INFINITY;
    }

    const year = Number(rawYear);
    return Number.isFinite(year) ? year : Number.POSITIVE_INFINITY;
  };

  const getAcademicYearEnd = (value: string | undefined) => {
    const [startText, endText] = String(value ?? "")
        .trim()
        .split(/[-–—]/)
        .map((year) => year.trim()),
      startYear = Number(startText),
      endYear = Number(endText ?? startText);

    if (!Number.isFinite(startYear) || !Number.isFinite(endYear)) {
      return Number.NaN;
    }

    if (!endText || endText.length >= startText.length) {
      return endYear;
    }

    const abbreviatedDigits = 10 ** endText.length,
      endAcademicYear =
        Math.floor(startYear / abbreviatedDigits) * abbreviatedDigits + endYear;

    return endAcademicYear < startYear
      ? endAcademicYear + abbreviatedDigits
      : endAcademicYear;
  };

  const getCareerCountry = (
    careerLocation: NonNullable<
      WomenCareer1915Datum["source_data"]
    >["career_location_1915"],
  ) => {
    const country = String(careerLocation?.country ?? "").trim();
    if (!country || country.toLowerCase() === "null") return null;

    if (country.toLowerCase() === "democratic republic of the congo") {
      return "Congo";
    }

    if (country.toLowerCase() === "myanmar (burma)") {
      return "Myanmar";
    }

    if (country.toLowerCase() !== "united kingdom") return country;

    const region = String(careerLocation?.region ?? "")
      .trim()
      .toLowerCase();
    if (region === "london") return "England";
    if (["england", "scotland", "wales", "ireland"].includes(region)) {
      return `${region[0].toUpperCase()}${region.slice(1)}`;
    }

    return country;
  };

  const buildCareerCountryCounts = (rawData: unknown): CareerCountryCount[] => {
    if (!Array.isArray(rawData)) return [];

    const countsByCountry = new Map<string, number>();

    for (const row of rawData as WomenCareer1915Datum[]) {
      const country = getCareerCountry(row.source_data?.career_location_1915);
      if (!country) continue;
      countsByCountry.set(country, (countsByCountry.get(country) ?? 0) + 1);
    }

    const countries = Array.from(countsByCountry.entries()).sort(
        ([countryA, countA], [countryB, countB]) =>
          countB - countA || countryA.localeCompare(countryB),
      ),
      maxCount = Math.max(...countries.map(([, count]) => count), 1);

    return countries.map(([country, count]) => ({
      country,
      count,
      percent: (count / maxCount) * 100,
    }));
  };

  $: careerCountryCounts = buildCareerCountryCounts(womenCareers1915Data);
  $: orderedEdinburghFortyData = [...edinburghSevenData].sort(
    (personA, personB) =>
      (edinburghSevenOrder.get(personA.name) ?? Number.MAX_SAFE_INTEGER) -
      (edinburghSevenOrder.get(personB.name) ?? Number.MAX_SAFE_INTEGER),
  );

  $: maxSpan = Math.max(0, width - margin.left - margin.right);
  $: timelineY = Math.max(margin.top, height - margin.bottom);

  $: milestoneCardMaxHeight = height * milestoneCardMaxHeightRatio;
  $: milestoneCardTopOffset = (height - milestoneCardMaxHeight) / 2;
  $: activeMilestoneCardHeight = pausedMilestoneId
    ? (milestoneCardHeights[pausedMilestoneId] ?? milestoneCardMaxHeight)
    : milestoneCardMaxHeight;
  // Use the rendered border-box height so stems follow text wrapping, images,
  // and viewport changes, including the two cards sharing the 1911 stem.
  $: activeMilestoneStemTipBottomOffset = Math.max(
    0,
    height -
      milestoneCardTopOffset -
      activeMilestoneCardHeight -
      milestoneCardStemGap,
  );
  $: universityFoundedPreferredWidth =
    Math.max(
      0,
      milestoneCardMaxHeight -
        universityFoundedCardChromeHeight -
        universityFoundedMapCreditHeight,
    ) *
      universityFoundedImageAspectRatio +
    24; // Include the two 12px side insets.
  $: universityFoundedCardWidth = Math.min(
    universityFoundedPreferredWidth,
    Math.max(0, width - margin.left),
  );

  // Map each year to the fixed timeline range.
  $: yearToX = (year: number) => {
    const yearProgress = (year - startYear) / (endYear - startYear);
    return margin.left + yearProgress * maxSpan;
  };

  // Inspect the active card, including CSS portraits, rather than delaying
  // navigation by an estimated loading/animation duration.
  const waitForStep = async () => {
    const version = ++stepCheckVersion;
    await tick();
    if (version !== stepCheckVersion) return;
    try {
      const card = document.querySelector(".milestone-card.is-active");
      await Promise.all(
        Array.from(card?.querySelectorAll("img, [style]") ?? []).map(
          async (element) => {
            if (element instanceof HTMLImageElement) return element.decode();
            const url = getComputedStyle(element).backgroundImage.match(
              /^url\(["']?(.*?)["']?\)$/,
            )?.[1];
            if (url) {
              const image = new Image();
              image.src = url;
              await image.decode();
            }
          },
        ),
      );
    } catch {
      if (version === stepCheckVersion)
        stepError =
          "A step image could not load. Check your connection and retry.";
      return;
    }

    if (version !== stepCheckVersion) return;
    const check = () => {
      stepCheckFrameId = null;
      if (version !== stepCheckVersion || stepError) return;
      if (
        mapReady &&
        !isAdvancingTimeline &&
        backgroundMap?.isSettled() &&
        mainTimeline?.isSettled()
      ) {
        isStepReady = true;
        tick().then(() => {
          if (
            version !== stepCheckVersion ||
            !hasEnteredExperience ||
            guideVisible
          )
            return;
          const button = navigationDirection < 0 ? backButton : nextButton;
          (button?.disabled
            ? navigationDirection < 0
              ? nextButton
              : backButton
            : button
          )?.focus({ preventScroll: true });
        });
        return;
      }
      stepCheckFrameId = requestAnimationFrame(check);
    };
    stepCheckFrameId = requestAnimationFrame(check);
  };

  const finishAtMilestone = (index: number) => {
    const milestone = milestones[index];
    if (milestone?.id === "pause-1966") {
      menComparisonRequested = false;
    }
    activeMilestoneIndex = index;
    currentYear = milestone?.year ?? endYear;
    pausedAtYear = milestone?.year ?? null;
    pausedMilestoneId = milestone?.id ?? null;
    // Start the destination's map effects with its card, after the timeline
    // circle arrives. Intermediate years must not trigger map effects.
    mapYear = milestone?.year ?? endYear;
    mapMilestoneId = milestone?.id ?? null;
    waitForStep();
  };

  const advanceToMilestone = (index: number) => {
    const milestone = milestones[index];
    if (
      guideVisible ||
      index < 0 ||
      index > milestones.length ||
      isAdvancingTimeline ||
      (hasEnteredExperience && activeMilestoneIndex >= 0 && !isStepReady)
    )
      return;

    navigationDirection = index < activeMilestoneIndex ? -1 : 1;
    isStepReady = false;
    stepError = "";
    if (timelineAdvanceFrameId !== null) {
      cancelAnimationFrame(timelineAdvanceFrameId);
    }

    const fromYear = currentYear,
      targetYear = milestone?.year ?? endYear;
    // The two 1911 cards share a stem: switch cards without collapsing it.
    if (fromYear === targetYear) {
      finishAtMilestone(index);
      return;
    }
    const duration = Math.min(
        maximumTimelineAdvanceDurationMs,
        Math.max(
          minimumTimelineAdvanceDurationMs,
          (Math.abs(targetYear - fromYear) / timelineAdvanceYearsPerSecond) *
            1_000,
        ),
      ),
      startedAt = performance.now();

    pausedAtYear = null;
    pausedMilestoneId = null;
    isAdvancingTimeline = true;

    const step = (now: number) => {
      // A RAF timestamp can precede the click handler's performance.now().
      // Keep the first frame at the starting year so its stem stays mounted.
      const progress = Math.min(1, Math.max(0, (now - startedAt) / duration));
      currentYear = fromYear + (targetYear - fromYear) * cubicOut(progress);

      if (progress < 1) {
        timelineAdvanceFrameId = requestAnimationFrame(step);
        return;
      }

      currentYear = targetYear;
      timelineAdvanceFrameId = null;
      isAdvancingTimeline = false;
      finishAtMilestone(index);
    };

    timelineAdvanceFrameId = requestAnimationFrame(step);
  };

  const handleNextMilestone = () => {
    if (pausedMilestoneId === "pause-1966" && !menComparisonRequested) {
      menComparisonRequested = true;
      isStepReady = false;
      stepError = "";
      navigationDirection = 1;
      waitForStep();
      return;
    }

    advanceToMilestone(activeMilestoneIndex + 1);
  };

  const handlePreviousMilestone = () => {
    if (pausedMilestoneId === "pause-1966") {
      menComparisonRequested = false;
    }
    advanceToMilestone(activeMilestoneIndex - 1);
  };

  const handleStepRetry = () => {
    stepError = "";
    document
      .querySelectorAll<HTMLImageElement>(".milestone-card.is-active img")
      .forEach((image) => {
        image.src = image.currentSrc || image.src;
      });
    mapReady = false;
    mapYear = startYear;
    mapMilestoneId = null;
    mapInstanceKey += 1;
    waitForStep();
  };

  const handleLoadingEnter = () => {
    hasDismissedLoading = true;
    introVisible = true;
  };

  const handleExplore = () => {
    guideStepIndex = 0;
    introVisible = false;
    hasEnteredExperience = true;
    // Reveal the first card with the intro handoff, without an empty-map interval.
    currentYear = milestones[0].year;
    advanceToMilestone(0);
    // Show the guide with the first card, without waiting for its animations to settle.
    guideVisible = true;
  };

  const handleGuideComplete = async () => {
    guideVisible = false;
    await tick();
    nextButton?.focus({ preventScroll: true });
  };

  const handleReset = async () => {
    guideVisible = false;
    guideStepIndex = 0;
    // Cancel both navigation and pending image/readiness checks before hiding the story.
    stepCheckVersion += 1;
    if (stepCheckFrameId !== null) cancelAnimationFrame(stepCheckFrameId);
    stepCheckFrameId = null;
    if (timelineAdvanceFrameId !== null)
      cancelAnimationFrame(timelineAdvanceFrameId);
    timelineAdvanceFrameId = null;

    backgroundMap.resetView();
    isAdvancingTimeline = false;
    isStepReady = false;
    stepError = "";
    activeMilestoneIndex = -1;
    currentYear = startYear;
    pausedAtYear = null;
    pausedMilestoneId = null;
    menComparisonRequested = false;
    navigationDirection = 1;
    mapYear = startYear;
    mapMilestoneId = null;
    hasEnteredExperience = false;
    introVisible = true;

    // Keep the map component, its instance key, and all loaded data unchanged.
    await tick();
    document
      .querySelector<HTMLButtonElement>(".explore-button")
      ?.focus({ preventScroll: true });
  };

  const handleMapReady = () => {
    mapWarmupProgress = 1;
    mapReady = true;
    if (hasEnteredExperience) {
      mapYear = milestones[activeMilestoneIndex]?.year ?? endYear;
      mapMilestoneId = milestones[activeMilestoneIndex]?.id ?? null;
    }
  };

  const handleMapWarmupProgress = (progress: number) => {
    mapWarmupProgress = Math.max(0, Math.min(1, progress));
  };

  const handleMapLoadError = () => {
    guideVisible = false;
    if (hasEnteredExperience) {
      isStepReady = false;
      stepError = "The map could not load. Check your connection and retry.";
    } else {
      loadError =
        "The map could not be loaded. Check your connection and try again.";
    }
  };

  const handleRetry = () => {
    loadError = "";
    csvDataReady = false;
    jsonDataReady = false;
    mapReady = false;
    mapWarmupProgress = 0;
    mapInstanceKey += 1;
    reloadData?.();
  };

  // init
  onMount(() => {
    const loadCsvData = async () => {
      try {
        const [
          rawWomenMedicsData,
          rawMenMedicsData,
          rawEdinburghSevenData,
          rawInternationalMedics1926Data,
        ] = (await getCSV([
          publicUrl("data/women_medics_1914_1966.csv"),
          publicUrl("data/men_medics_1836_1966.csv"),
          publicUrl("data/edinburgh_forty.csv"),
          publicUrl("data/1926_international_medics.csv"),
        ])) as [
          Array<{ year?: string; number?: string }>,
          Array<Record<string, string>>,
          Array<Record<string, string>>,
          Array<Record<string, string>>,
        ];

        womenMedicsData = rawWomenMedicsData
          .map((row: { year?: string; number?: string }) => {
            const year = getAcademicYearEnd(row.year),
              total = Number(row.number);
            return { year, number: total };
          })
          .filter(
            (row: { year: number; number: number }) =>
              Number.isFinite(row.year) && Number.isFinite(row.number),
          );

        menMedicsData = rawMenMedicsData
          .map((row: { year?: string; number?: string }) => {
            const year = getAcademicYearEnd(row.year),
              total = Number(row.number);
            return { year, number: total };
          })
          .filter(
            (row: { year: number; number: number }) =>
              Number.isFinite(row.year) && Number.isFinite(row.number),
          );

        edinburghSevenData = rawEdinburghSevenData;
        internationalMedics1926Data = rawInternationalMedics1926Data;
        csvDataReady = true;

        // firstClassesData = first_classes;
      } catch (error: unknown) {
        console.error("Failed to load", error);
        loadError =
          "The timeline data could not be loaded. Check your connection and try again.";
      }
    };

    const loadJsonData = async () => {
      try {
        const [
          rawWomenPhysiologyGeoData,
          rawGarrettJourneyData,
          rawBarryJourneyData,
          rawFirstClasses,
          rawFirstClassesPaths,
          rawPhysiologyPaths,
          rawWomenDoctors,
          rawWomenDoctors1915,
          rawColonies,
          rawSuez,
          rawEdinburghRoutes,
          rawWomenWarData,
          rawRiotData,
        ] = await getJson([
          publicUrl("data/women_physiology_geo.json"),
          publicUrl("data/geo/garrett_journey.json"),
          publicUrl("data/geo/barry_journey.json"),
          publicUrl("data/first_women_classes_1867_geo.json"),
          publicUrl("data/geo/walking_paths_first_classes.json"),
          publicUrl("data/geo/walking_paths_physiology.json"),
          publicUrl("data/women_doctors_enhanced.json"),
          publicUrl("data/women_careers_1915.json"),
          publicUrl("data/geo/colonies_1885.json"),
          publicUrl("data/geo/suez_routes.json"),
          publicUrl("data/geo/edinburgh_routes.json"),
          publicUrl("data/women_war.json"),
          publicUrl("data/geo/riot.json"),
        ]);

        womenPhysiologyGeoData = Array.isArray(rawWomenPhysiologyGeoData)
          ? (rawWomenPhysiologyGeoData as PhysiologyGeoDatum[])
          : [];

        firstClassesGeoData = Array.isArray(rawFirstClasses)
          ? (rawFirstClasses as FirstClassesGeoDatum[])
          : [];

        garrettJourneyData = rawGarrettJourneyData ?? null;
        barryJourneyData = rawBarryJourneyData ?? null;
        riotData = rawRiotData ?? null;
        firstClassesPathsData = rawFirstClassesPaths ?? null;
        physiologyPathsData = rawPhysiologyPaths ?? null;
        colonies = rawColonies ?? null;
        suez = rawSuez ?? null;
        edinburghRoutes = rawEdinburghRoutes ?? null;
        womenDoctorsWarData = rawWomenWarData ?? null;
        womenDoctorsData = Array.isArray(rawWomenDoctors)
          ? [...(rawWomenDoctors as WomenDoctorDatum[])].sort((a, b) => {
              return (
                getStudentRegistrationYear(a) - getStudentRegistrationYear(b)
              );
            })
          : null;
        womenCareers1915Data = Array.isArray(rawWomenDoctors1915)
          ? rawWomenDoctors1915
          : null;
        jsonDataReady = true;
      } catch (error: unknown) {
        console.error("Failed to load timeline JSON data", error);
        loadError =
          "The map data could not be loaded. Check your connection and try again.";
      }
    };

    reloadData = () => {
      loadCsvData();
      loadJsonData();
    };
    reloadData();

    const waitForFonts = async () => {
      try {
        await document.fonts?.ready;
      } catch (error: unknown) {
        console.warn("Font loading check failed", error);
      } finally {
        fontsReady = true;
      }
    };
    waitForFonts();

    return () => {
      stepCheckVersion += 1;
      if (stepCheckFrameId !== null) cancelAnimationFrame(stepCheckFrameId);
      if (timelineAdvanceFrameId !== null) {
        cancelAnimationFrame(timelineAdvanceFrameId);
      }
      reloadData = null;
    };
  });
</script>

<main
  id="experience"
  class:experience-active={hasEnteredExperience}
  bind:clientWidth={width}
  bind:clientHeight={height}
  style:--milestone-card-max-height={`${milestoneCardMaxHeight}px`}
  style:--milestone-card-top={`${milestoneCardTopOffset}px`}
  aria-hidden={!hasEnteredExperience}
  inert={!hasEnteredExperience}
>
  <!-- 1919 map inputs temporarily disabled:
  {womenDoctorsWarData}
  showWomenDoctorsWarLocations={pausedAtYear === womenDoctorsWarMilestoneYear}
  -->
  {#key mapInstanceKey}
    <BackgroundMap
      bind:this={backgroundMap}
      currentYear={mapYear}
      {garrettJourneyData}
      {barryJourneyData}
      {riotData}
      {womenPhysiologyGeoData}
      {firstClassesGeoData}
      {firstClassesPathsData}
      {physiologyPathsData}
      {womenDoctorsData}
      {womenCareers1915Data}
      {colonies}
      {suez}
      {edinburghRoutes}
      {edinburghSevenData}
      {internationalMedics1926Data}
      showWomenDoctorBirthplaces={mapMilestoneId ===
        "school-and-college-students"}
      showWomenDoctorCareerLocations={mapMilestoneId === "career-locations"}
      showInternationalMedics1926={mapMilestoneId ===
        "international-female-medics"}
      showGuideTapHint={Boolean(
        guideVisible && experienceGuideSteps[guideStepIndex]?.showTapHint,
      )}
      onReady={handleMapReady}
      onLoadError={handleMapLoadError}
      onWarmupProgress={handleMapWarmupProgress}
    />
  {/key}
  {#if hasEnteredExperience}
    <nav class="step-navigation" aria-label="Milestone navigation">
      <button
        class="reset-button"
        type="button"
        aria-label="Reset visualization and return to the intro"
        on:click={handleReset}
      >
        RESET
      </button>
      {#if stepError}
        <div class="step-error" role="alert">
          <p>{stepError}</p>
          <button
            class="retry-button"
            type="button"
            disabled={isAdvancingTimeline}
            on:click={handleStepRetry}
          >
            Retry
          </button>
        </div>
      {/if}
      <button
        bind:this={backButton}
        class="milestone-arrow milestone-arrow--back"
        type="button"
        aria-label="Previous milestone"
        style:visibility={guideVisible ||
        (isStepReady && activeMilestoneIndex > 0)
          ? "visible"
          : "hidden"}
        disabled={!isStepReady || activeMilestoneIndex <= 0}
        on:click={handlePreviousMilestone}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="m 15 5 -7 7 7 7" />
        </svg>
      </button>
      <button
        bind:this={nextButton}
        class="milestone-arrow milestone-arrow--next"
        type="button"
        aria-label="Next milestone"
        style:visibility={guideVisible ||
        (isStepReady && activeMilestoneIndex < milestones.length)
          ? "visible"
          : "hidden"}
        disabled={!isStepReady || activeMilestoneIndex >= milestones.length}
        on:click={handleNextMilestone}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="m 9 5 7 7 -7 7" />
        </svg>
      </button>
    </nav>
  {/if}
  <MainTimeline
    bind:this={mainTimeline}
    bind:womenMedicsMarkerY
    {width}
    {height}
    {currentYear}
    {startYear}
    {universityEstablishedYear}
    {endYear}
    {timelineY}
    {milestones}
    {pausedMilestoneId}
    {menComparisonRequested}
    {activeMilestoneStemTipBottomOffset}
    {womenDoctorsData}
    {womenMedicsData}
    {menMedicsData}
    {yearToX}
  />

  {#if currentYear === 1682}
    <p class="timeline-map-credit milestone-map-credit">
      Map: {edinburgh1682MapCredit}
    </p>
  {/if}

  {#if pausedMilestoneId === "pause-1920"}
    <div
      class="milestone-card is-active milestone-card--chart-note milestone-card--chart-right"
      style:left={`${yearToX(1920)}px`}
      style:top={`${womenMedicsMarkerY}px`}
      style:max-width={`${Math.max(0, width - yearToX(1920) - 20)}px`}
    >
      <p class="milestone-card-title">
        We know the numbers of women medical students because of Dr John Martin
        and his research into the student numbers at the University between 1836
        and 2019.
      </p>
      <div class="milestone-map-section">
        <p class="milestone-map-credit">
          Martin, John N. T. “Student Numbers at Edinburgh University,
          1836–2019.”
          <cite>University of Edinburgh Journal</cite> 49, no. 4 (Winter 2020): 293–302.
        </p>
      </div>
    </div>
  {/if}

  {#if pausedMilestoneId === "international-female-medics"}
    <div
      class="milestone-card is-active milestone-card--chart-note milestone-card--chart-right"
      style:left={`${yearToX(1926)}px`}
      style:top={`${womenMedicsMarkerY}px`}
      style:max-width={`${Math.max(0, width - yearToX(1926) - 20)}px`}
    >
      <p class="milestone-card-title">
        Tess Rodrigues from the Heritage Collections recently transcribed and
        digitized the 1925-26 Matriculation Roll, which allowed to see a much
        fuller picture of the student body. The map shows the birth locations of
        female student medics.
      </p>
    </div>
  {/if}

  {#if pausedMilestoneId === "pause-1966" && !menComparisonRequested}
    <div
      class="milestone-card is-active milestone-card--chart-note milestone-card--chart-right"
      style:left={`${yearToX(1966)}px`}
      style:top={`${womenMedicsMarkerY}px`}
      style:max-width={`${Math.max(0, width - yearToX(1966) - 20)}px`}
    >
      <p class="milestone-card-title">
        We don't yet have the women medics numbers past 1966. We do, however,
        have the numbers for men medics dating back to 1836. click next to see
        those.
      </p>
    </div>
  {/if}

  {#each milestones as milestone (milestone.id)}
    {@const year = milestone.contentYear}
    {@const cardCredits = creditsByYear.find(
      (credits) => credits.year === year,
    )}
    {@const cardImageCredit = cardCredits?.image ?? ""}
    <div
      class="milestone-card"
      class:milestone-card--university-founded={year === 1583}
      class:milestone-card--edinburgh-forty={year === 1869}
      class:milestone-card--women-doctors-1911={year === 1911}
      class:milestone-card--split={splitMilestoneYears.has(year)}
      class:is-active={pausedMilestoneId === milestone.id}
      bind:offsetHeight={milestoneCardHeights[milestone.id]}
      style:display={milestone.renderOnTimeline === false ? "none" : undefined}
      style:left={`${clampedLeft(yearToX(milestone.year), year)}px`}
      style:width={year === 1583 && pausedMilestoneId === milestone.id
        ? `${universityFoundedCardWidth}px`
        : undefined}
    >
      <h1 class="milestone-card-heading">
        {milestone.label}
      </h1>
      {#if year === 1583}
        <div
          class="university-founded-card-image"
          style:background-image={universityFoundedBackgroundImage}
          style:aspect-ratio={universityFoundedImageAspectRatio}
        ></div>
        <p class="milestone-map-credit">{universityFoundedMapCredit}</p>
      {:else if year === 1726}
        <div class="milestone-card-text-only">
          <div class="milestone-card-title">
            In 1726, when the School of Medicine was established, the population
            of Edinburgh was roughly 40,000. The education took place at the Old
            College (currently School of Law) as well as at the Old Surgeon's
            Hall.
          </div>
          <div class="milestone-map-section">
            <p class="milestone-map-credit">
              Map: {schoolOfMedicineMapCredit}
            </p>
          </div>
        </div>
      {:else if year === 1809}
        <div class="milestone-card-split-layout">
          <div class="milestone-card-split-half milestone-card-split-image">
            <img
              class="milestone-image"
              src={publicUrl("img/barry.jpg")}
              alt="Margaret Bulkley / James Barry"
            />
          </div>
          <div class="milestone-card-split-half milestone-card-split-text">
            <div class="milestone-card-title">
              Born as Margaret Anne Bulkley, James Barry lived as a man
              throughout their medical education and career. In 1809, they
              travelled from London to Edinburgh by boat (~9 days of travel) to
              study medicine and graduated in 1812.
            </div>
          </div>
        </div>
      {:else if year === 1862}
        <div class="milestone-card-split-layout">
          <div class="milestone-card-split-half milestone-card-split-image">
            <img
              class="milestone-image"
              src={publicUrl("img/garrett_pic.jpg")}
              alt="Elizabeth Garrett"
            />
          </div>
          <div class="milestone-card-split-half milestone-card-split-text">
            <div class="milestone-card-title">
              Elizabeth Garrett Anderson came to Edinburgh (most likely by
              train) in 1862, trying to enrol at the School of Medicine. She
              also tried to enrol at Universities of Cambridge, Glasgow, Oxford,
              and St Andrews, but was rejected by all.
            </div>
          </div>
        </div>
      {:else if year === 1867}
        <div class="milestone-card-split-layout">
          <div class="milestone-card-split-half milestone-card-split-image">
            <img
              class="milestone-image"
              src={publicUrl("img/first_english_classes_building.jpg")}
              alt="David Masson"
            />
          </div>
          <div class="milestone-card-split-half milestone-card-split-text">
            <div class="milestone-card-title">
              The first classes women could attend at the University ( before
              the 'Edinburgh Seven') were David Masson's English Literature
              classes. A supporter of women's suffrage, Masson started teaching
              women in 1867 at Hopetoun Rooms (67-73 Queen Street).
            </div>
            <div class="milestone-map-section">
              <p class="milestone-map-credit">Map: {firstClassesMapCredit}</p>
            </div>
          </div>
        </div>
      {:else if year === 1869}
        <p class="edinburgh-forty-intro">
          The first women to matriculate at a university in the UK are well
          known as the '<span class="edinburgh-seven-label">
            Edinburgh Seven
          </span>'. What's much less known is that actually 40 women
          matriculated at the School of Medicine between 1869 and 1873.
        </p>
        {#if showEdinburghFortyCredits}
          <section
            id="edinburgh-forty-content"
            class="edinburgh-forty-credits"
            aria-label="Portrait image credits"
            tabindex="0"
          >
            <h2>Image credits</h2>
            {#if cardCredits?.imageCredits?.length}
              <ul>
                {#each cardCredits.imageCredits as credit}
                  <li>{credit}</li>
                {/each}
              </ul>
            {:else}
              <p>Image credits will be added here.</p>
            {/if}
          </section>
        {:else}
          <div id="edinburgh-forty-content" class="edinburgh_forty">
            {#each orderedEdinburghFortyData as d (d.name)}
              <div
                class="edinburgh_forty-item"
                class:edinburgh_forty-item--edinburgh-seven={edinburghSevenOrder.has(
                  d.name,
                )}
              >
                <div
                  class="edinburgh_forty-circle"
                  style:background-image={edinburghFortyImageUrl(d.img)}
                ></div>
                <div class="edinburgh_forty-name">{d.name}</div>
              </div>
            {/each}
          </div>
        {/if}
        {#if pausedMilestoneId === milestone.id}
          <button
            class="edinburgh-forty-credits-tab"
            type="button"
            aria-controls="edinburgh-forty-content"
            aria-pressed={showEdinburghFortyCredits}
            title={showEdinburghFortyCredits
              ? "Show portraits"
              : "Show image credits"}
            on:click={() =>
              (showEdinburghFortyCredits = !showEdinburghFortyCredits)}
          >
            Image credits
          </button>
        {/if}
      {:else if year === 1870}
        <div class="milestone-card-split-layout">
          <div class="milestone-card-split-half milestone-card-split-image">
            <img
              class="milestone-image"
              src={publicUrl("img/surgeon_riot.jpg")}
              alt="Edinburgh Surgeon's Hall"
            />
          </div>
          <div class="milestone-card-split-half milestone-card-split-text">
            <div class="milestone-card-title">
              A crowd of several hundred gathered as seven women medical
              students arrived for an anatomy exam, facing mud, abuse, and
              blocked gates.
            </div>
            <div class="milestone-map-section">
              <p class="milestone-map-credit">
                Map: {surgeonsHallRiotMapCredit}
              </p>
            </div>
          </div>
        </div>
      {:else if year === 1875}
        <div class="milestone-card-split-layout">
          <div class="milestone-card-split-half milestone-card-split-image">
            <img
              class="milestone-image"
              src={publicUrl("img/gayfield_house.jpg")}
              alt="John Gray McKendrick"
            />
          </div>
          <div class="milestone-card-split-half milestone-card-split-text">
            <div class="milestone-card-title">
              After the 'Edinburgh Seven' were refused graduation, there were
              still professors who supported women in their pursuit to study
              medicine. John Gray McKendrick started teaching physiology to
              women at Gayfield House (18 East London Street) in 1875.
            </div>
            <div class="milestone-map-section">
              <p class="milestone-map-credit">
                Map: {physiologyStudentsMapCredit}
              </p>
            </div>
          </div>
        </div>
      {:else if year === 1886}
        <div class="milestone-card-split-layout">
          <div class="milestone-card-split-half milestone-card-split-image">
            <img
              class="milestone-image"
              src={publicUrl("img/esmw.jpg")}
              alt="Women Doctors"
            />
          </div>
          <div class="milestone-card-split-half milestone-card-split-text">
            <div class="milestone-card-title">
              In 1886 Sophia Jex-Blake, the leading figure of the Edinburgh
              Seven/Forty, established the School of Medicine for Women where
              women could obtain a full medical education, being taught in the
              Extra-Mural School of Medicine because University teaching was
              closed to them.
            </div>
            <div class="milestone-map-section">
              <p class="milestone-map-credit">
                Map: {schoolForWomenMapCredit}
              </p>
            </div>
          </div>
        </div>
      {:else if year === 1889}
        <div class="milestone-card-split-layout">
          <div class="milestone-card-split-half milestone-card-split-image">
            <img
              class="milestone-image"
              src={publicUrl("img/ecmw.png")}
              alt="Women Doctors"
            />
          </div>
          <div class="milestone-card-split-half milestone-card-split-text">
            <div class="milestone-card-title">
              Edinburgh College of Medicine for Women was established by The
              Scottish Association for the Medical Education of Women whose
              leading members included John Inglis, the father of Elsie Inglis.
              Elsie Inglis went on to become a leader in the suffrage movement
              and found the Scottish Women's Hospital.
            </div>
            <div class="milestone-map-section">
              <p class="milestone-map-credit">
                Map: {collegeForWomenMapCredit}
              </p>
            </div>
          </div>
        </div>
      {:else if year === 1911}
        <div class="milestone-card-split-layout">
          <div class="milestone-card-split-half milestone-card-split-image">
            <img
              id="women-doctors-1911-photo"
              class="milestone-image"
              src={publicUrl("img/photo_outside_efi.jpg")}
              alt="Women doctors outside the Edinburgh Futures Institute"
            />
          </div>
          <div class="milestone-card-split-half milestone-card-split-text">
            <div class="milestone-card-title">
              By 1911, 300 women have qualified as doctors from the Edinburgh's
              School of Medicine and College of Medicine for Women. [Picture
              taken from outside the now Edinburgh Futures Institute, then the
              Edinburgh Royal Infirmary]
            </div>
          </div>
        </div>
      {:else if year === 1915}
        <div class="career-chart">
          <div class="milestone-card-title">
            The School and College for Medicine students ended up practicing all
            around the world:
          </div>
          {#if careerCountryCounts.length > 0}
            <div class="career-country-list">
              {#each careerCountryCounts as country (country.country)}
                <div class="career-country-row">
                  <div class="career-country-name">{country.country}</div>
                  <div
                    class="career-country-track"
                    aria-label={`${country.country}: ${country.count} women`}
                  >
                    <div
                      class="career-country-fill"
                      style:width={`${country.percent}%`}
                    ></div>
                  </div>
                  <div class="career-country-count">{country.count}</div>
                </div>
              {/each}
            </div>
          {:else}
            <div class="career-chart-empty">No 1915 career data</div>
          {/if}
        </div>
      {:else if year === 1916}
        <div class="milestone-card-text-only">
          <div class="milestone-card-title">
            After decades of separate medical education, wartime pressure and
            campaigning led the University to admit women to its medical
            classes, but even then, for several years, women were often taught
            separately from men.
          </div>
        </div>
        <!-- 1919 milestone temporarily disabled.
      {:else if year === womenDoctorsWarMilestoneYear}
        <div class="milestone-card-split-layout">
          <div class="milestone-card-split-half milestone-card-split-image">
            <img
              class="milestone-image"
              src={publicUrl("img/women_war.jpg")}
              alt="Women Doctors"
            />
          </div>
          <div class="milestone-card-split-half milestone-card-split-text">
            <div class="milestone-card-title">
              During the First World War, women doctors served in various
              capacities, including in military hospitals and overseas. The
              image above shows a group of women doctors during the war.
            </div>
          </div>
        </div>
      -->
        <!-- {:else if year === 1892}
        <div class="milestone-text">{milestoneLabels.get(year) ?? ""}</div>
        <img
          class="milestone-image"
          src={publicUrl("img/ordinance_1892.png")}
          alt="Women Admitted to Universities"
        /> -->
      {:else}
        <!-- {milestoneLabels.get(year) ?? ""} -->
      {/if}
      {#if cardImageCredit.trim()}
        <div class="milestone-image-section">
          <p class="milestone-image-credit">Image: {cardImageCredit}</p>
        </div>
      {/if}
    </div>
  {/each}
</main>

<!-- Share one logo so its size and position stay consistent across screens. -->
{#if hasDismissedLoading}
  <img
    class="site-logo"
    src={publicUrl("img/efi_logo_white.svg")}
    alt="Edinburgh Futures Institute"
  />
{/if}

{#if !hasDismissedLoading}
  <AppLoadingScreen
    progress={loadingProgress}
    status={loadingStatus}
    ready={isReadyToEnter}
    error={loadError}
    onEnter={handleLoadingEnter}
    onRetry={handleRetry}
  />
{:else if introVisible}
  <AppIntro onExplore={handleExplore} />
{/if}

{#if hasEnteredExperience && guideVisible}
  <ExperienceGuide
    bind:stepIndex={guideStepIndex}
    onComplete={handleGuideComplete}
  />
{/if}

<style>
  main {
    width: 100%;
    height: 100vh;
    position: relative;
  }

  .site-logo {
    position: fixed;
    top: 10px;
    left: 10px;
    z-index: 21;
    width: auto;
    height: 60px;
    pointer-events: none;
  }

  main:not(.experience-active) .page-title {
    opacity: 0;
  }

  .timeline-map-credit.milestone-map-credit {
    position: absolute;
    top: 20px;
    left: 50%;
    z-index: 2;
    width: max-content;
    max-width: calc(100vw - 32px);
    margin: 0;
    padding: 5px 10px;
    border-radius: 5px;
    background-color: rgba(0, 0, 0, 0.7);
    transform: translateX(-50%);
    pointer-events: none;
  }

  .map-image-credits {
    position: absolute;
    top: 0;
    left: 50%;
    z-index: 3;
    box-sizing: border-box;
    width: max-content;
    max-width: calc(100vw - 32px);
    height: 40px;
    padding: 0 16px;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: #ffffffdc;
    background-color: #000;
    font-size: 14px;
    line-height: 1.2;
    text-align: center;
    pointer-events: none;
    gap: 2px;
  }

  .milestone-card {
    --milestone-card-padding: 12px;
    --milestone-content-gap: 10px;
    --milestone-reference-gap: 8px;
    position: absolute;
    top: var(--milestone-card-top);
    z-index: 2;
    width: 30px;
    box-sizing: border-box;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: rgb(202, 202, 202);
    font-size: 10px;
    border-radius: 5px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
    background-color: #151c24;
    opacity: 0;
    pointer-events: none;
    overflow: hidden;
    border: 2px solid rgba(109, 109, 109, 0.24);
  }

  .milestone-card.is-active {
    opacity: 1;
  }

  .milestone-card.is-active {
    width: 400px;
    height: auto;
    max-height: var(--milestone-card-max-height);
    pointer-events: auto;
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
  }

  .milestone-card--edinburgh-forty.is-active {
    width: min(500px, calc(100vw - 32px));
    height: var(--milestone-card-max-height);
    container-type: size;
    /* The credits tab sits outside the card's lower-right edge. */
    overflow: visible;
  }

  .milestone-card--women-doctors-1911.is-active {
    width: min(500px, calc(100vw - 32px));
  }

  .milestone-card--chart-note.is-active {
    width: 300px;
    padding: var(--milestone-card-padding);
    gap: 0;
  }

  .milestone-card--chart-right {
    /* Keep the card above the count badge, with a clear gap between them. */
    transform: translateY(calc(-100% - 24px));
  }

  .milestone-card--chart-note .milestone-card-title {
    margin: 0;
  }

  .milestone-card--chart-note .milestone-map-credit {
    font-style: normal;
  }

  .milestone-card--chart-note .milestone-map-section {
    padding-bottom: 0;
  }

  .milestone-card-heading {
    flex: 0 0 auto;
    margin: var(--milestone-card-padding) var(--milestone-card-padding)
      var(--milestone-content-gap);
    color: #fff;
    font-size: 18px;
    font-weight: 700;
    line-height: 1.1;
    text-align: center;
  }

  .edinburgh-forty-intro {
    flex: 0 0 auto;
    margin: 0 var(--milestone-card-padding) var(--milestone-content-gap);
    color: rgb(202, 202, 202);
    font-size: 14px;
    line-height: 1.25;
  }

  .edinburgh-seven-label {
    display: inline-block;
    padding: 0.05em 0.35em;
    border-radius: 3px;
    color: #fff;
    white-space: nowrap;
  }

  .milestone-card--split {
    padding: 0;
  }

  .milestone-card-text-only {
    width: 100%;
    flex: 0 0 auto;
    box-sizing: border-box;
    padding: 0 var(--milestone-card-padding) var(--milestone-card-padding);
    text-align: left;
  }

  .milestone-card--university-founded {
    align-items: stretch;
    justify-content: flex-start;
    padding: 0;
    background-color: #151c24;
  }

  .milestone-card--university-founded.is-active {
    width: min(90vw, 800px);
    flex-direction: column;
    padding: var(--milestone-card-padding);
  }

  .milestone-card--university-founded .milestone-card-heading {
    margin: 0 0 var(--milestone-content-gap);
  }

  .milestone-card--university-founded > .milestone-map-credit {
    margin: var(--milestone-content-gap) 0 0;
  }

  .university-founded-card-image {
    width: 100%;
    min-height: 0;
    flex: 1 1 auto;
    margin: 0;
    background-color: #000;
    background-position: center;
    background-repeat: no-repeat;
    background-size: contain;
  }

  .milestone-map-credit,
  .milestone-image-credit {
    flex: 0 0 auto;
    margin: 8px 5px 5px;
    color: rgb(202, 202, 202);
    font-size: 12px;
    font-style: italic;
    line-height: 1.25;
  }

  .milestone-map-section {
    margin-top: var(--milestone-content-gap);
    padding: var(--milestone-reference-gap) 0;
  }

  .milestone-map-section,
  .milestone-image-section {
    border-top: 1px solid rgba(150, 150, 150, 0.5);
  }

  .milestone-image-section {
    flex: 0 0 auto;
    margin: 0 var(--milestone-card-padding);
    padding: var(--milestone-reference-gap) 0 var(--milestone-card-padding);
  }

  /* The last reference uses the outer inset when there is no following divider. */
  .milestone-card-text-only:last-child > .milestone-map-section,
  .milestone-card-split-layout:last-child .milestone-map-section {
    padding-bottom: var(--milestone-card-padding);
  }

  .milestone-map-section .milestone-map-credit,
  .milestone-image-section .milestone-image-credit {
    margin: 0;
    font-style: italic;
  }

  .milestone-card--split .milestone-card-split-layout {
    width: 100%;
    height: auto;
    flex: 0 1 auto;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .milestone-card--split .milestone-card-split-half {
    min-height: 0;
    min-width: 0;
    box-sizing: border-box;
    display: flex;
    justify-content: center;
  }

  .milestone-card--split .milestone-card-split-image {
    /* Reserve the text's natural height and shrink the image area first. */
    flex: 0 1 auto;
    width: 100%;
    max-height: 45vh;
    padding: 0 var(--milestone-card-padding);
    overflow: hidden;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    place-items: center;
  }

  .milestone-card--split .milestone-card-split-text {
    flex: 0 0 auto;
    flex-direction: column;
    align-items: stretch;
    padding: var(--milestone-content-gap) var(--milestone-card-padding)
      var(--milestone-card-padding);
    text-align: left;
  }

  /* Reference sections supply their own bottom gap before the next divider. */
  .milestone-card-text-only:has(> .milestone-map-section),
  .milestone-card-split-text:has(> .milestone-map-section) {
    padding-bottom: 0;
  }

  .milestone-card-title {
    font-size: 14px;
    text-align: left;
  }

  .milestone-image {
    width: auto;
    height: auto;
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    display: block;
    flex: 0 0 auto;
    min-height: 0;
    border-radius: 3px;
  }

  .career-chart {
    width: 100%;
    height: auto;
    flex: 1 1 auto;
    min-height: 0;
    box-sizing: border-box;
    padding: 0 var(--milestone-card-padding) var(--milestone-card-padding);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    text-align: left;
  }

  .career-country-list {
    display: flex;
    flex-direction: column;
    flex: 0 1 auto;
    min-height: 0;
    gap: clamp(1px, 0.4vh, 5px);
  }

  .career-chart .milestone-card-title {
    flex: 0 0 auto;
    margin-bottom: var(--milestone-content-gap);
  }

  .career-country-row {
    display: grid;
    grid-template-columns: minmax(92px, 1fr) minmax(110px, 2.25fr) 28px;
    gap: 8px;
    align-items: center;
    flex: 0 1 20px;
    min-height: 0;
  }

  .career-country-name {
    min-width: 0;
    color: rgba(255, 255, 255, 0.9);
    font-size: clamp(8px, 1.5vh, 11px);
    line-height: 1.15;
    overflow-wrap: anywhere;
  }

  .career-country-track {
    height: 10px;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.16);
  }

  .career-country-fill {
    height: 100%;
    min-width: 2px;
    background: #fff;
  }

  .career-country-count {
    color: rgba(255, 255, 255, 0.88);
    font-size: clamp(8px, 1.5vh, 11px);
    font-variant-numeric: tabular-nums;
    line-height: 1;
    text-align: right;
  }

  .career-chart-empty {
    color: rgba(255, 255, 255, 0.74);
    font-size: 12px;
    line-height: 1.4;
  }

  .edinburgh_forty {
    width: 100%;
    min-height: 0;
    box-sizing: border-box;
    flex: 1 1 0;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    grid-template-rows: repeat(8, minmax(0, 1fr));
    gap: clamp(1px, 0.4cqh, 3px);
    padding: 0 var(--milestone-card-padding) var(--milestone-card-padding);
    overflow: hidden;
  }

  .edinburgh-forty-credits {
    flex: 1 1 0;
    min-height: 0;
    padding: 0 var(--milestone-card-padding) var(--milestone-card-padding);
    overflow-y: auto;
    color-scheme: dark;
    overscroll-behavior-y: contain;
    color: #c7cdd4;
    font-size: 14px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .edinburgh-forty-credits h2 {
    margin: 0 0 var(--milestone-content-gap);
    color: #fff;
    font-size: 16px;
  }

  .edinburgh-forty-credits ul {
    margin: 0;
    padding-left: 1.25rem;
  }

  .edinburgh-forty-credits li + li {
    margin-top: var(--milestone-content-gap);
  }

  .edinburgh-forty-credits p {
    margin: 0;
  }

  .edinburgh-forty-credits-tab {
    position: absolute;
    right: -2px;
    bottom: -2px;
    transform: translateX(100%);
    width: 1.75rem;
    min-height: 7.5rem;
    padding: 8px 4px;
    border: 0px solid rgba(255, 255, 255, 0.35);
    border-left: 0;
    border-radius: 0 5px 5px 0;
    background: #495563;
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    writing-mode: vertical-rl;
    text-orientation: mixed;
    cursor: pointer;
  }

  .edinburgh-forty-credits-tab:hover,
  .edinburgh-forty-credits-tab[aria-pressed="true"] {
    filter: brightness(1.2);
  }

  .edinburgh-forty-credits-tab:focus-visible,
  .edinburgh-forty-credits:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
  }

  .edinburgh_forty-item {
    min-width: 0;
    min-height: 0;
    box-sizing: border-box;
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    justify-items: center;
    align-items: center;
    gap: clamp(1px, 0.35cqh, 3px);
    padding: clamp(1px, 0.35cqh, 3px);
    background: #0d1116;
    border-radius: 3px;
    overflow: hidden;
  }

  .edinburgh_forty-item--edinburgh-seven,
  .edinburgh-seven-label {
    background: #495563;
  }

  .edinburgh_forty-circle {
    width: auto;
    height: 100%;
    max-width: 100%;
    min-height: 0;
    aspect-ratio: 1;
    border-radius: 50%;
    flex: 0 0 auto;
    background: rgba(56, 56, 56, 0.82);
    background-position: center;
    background-size: cover;
    background-repeat: no-repeat;
  }

  .edinburgh_forty-name {
    width: 100%;
    min-width: 0;
    color: #fff;
    font-size: clamp(5px, 1.5cqh, 10px);
    line-height: 1.05;
    text-align: center;
    overflow-wrap: anywhere;
    font-weight: 400;
  }

  .step-navigation {
    position: fixed;
    inset: 0;
    z-index: 10;
    pointer-events: none;
  }

  .milestone-arrow {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    display: grid;
    place-items: center;
    width: 3.5rem;
    height: 3.5rem;
    padding: 0.75rem;
    border: 0;
    border-radius: 50%;
    background: rgba(8, 8, 8, 0.8);
    color: #fff;
    cursor: pointer;
    pointer-events: auto;
  }

  .milestone-arrow--back {
    left: max(0.25rem, env(safe-area-inset-left));
  }

  .milestone-arrow--next {
    right: max(0.25rem, env(safe-area-inset-right));
  }

  .milestone-arrow svg {
    width: 2rem;
    height: 2rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .reset-button {
    position: absolute;
    top: 80px;
    left: 10px;
    width: 5rem;
    min-height: 2.5rem;
    border: none;
    border-radius: 0.2rem;
    background: #001c23;
    box-shadow: 0 0 5px rgb(235 245 255 / 15%);
    color: rgb(241, 238, 238);
    font-weight: 600;
    font-size: 1.3rem;
    cursor: pointer;
    pointer-events: auto;
  }

  .reset-button:hover {
    filter: brightness(1.14);
  }

  .reset-button:active {
    transform: translateY(2px);
    box-shadow:
      inset 0 2px 4px rgb(0 0 0 / 45%),
      0 0 8px rgb(235 245 255 / 30%);
  }

  .step-error {
    position: absolute;
    top: 1rem;
    left: 50%;
    transform: translateX(-50%);
    width: max-content;
    max-width: calc(100% - 2rem);
    padding: 0.75rem 1rem;
    border-radius: 3px;
    background: #141414;
    color: #fff;
    text-align: center;
    pointer-events: auto;
  }

  .step-error p {
    margin: 0 0 0.5rem;
    font-size: 0.875rem;
  }

  .retry-button {
    padding: 0.5rem 0.75rem;
    border: 1px solid rgba(255, 255, 255, 0.4);
    background: rgba(20, 20, 20, 0.75);
    color: #fff;
    font: inherit;
    cursor: pointer;
    border-radius: 3px;
  }

  .milestone-arrow:focus-visible,
  .reset-button:focus-visible,
  .retry-button:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
  }
</style>
