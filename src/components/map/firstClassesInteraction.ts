import mapboxgl from "mapbox-gl";

// Mapbox's click event also handles taps, without opening details during a drag.
export function addFirstClassesTapInteraction(
  map: mapboxgl.Map,
  sourceId: string,
  layerId: string,
) {
  let popup: mapboxgl.Popup | null = null;
  let selectedFeatureIds: Array<string | number> = [];
  // A 48px target lets a finger reach the small circles without hiding the map.
  const tapRadius = 24;

  function clearSelection() {
    if (map.getSource(sourceId)) {
      for (const id of selectedFeatureIds) {
        map.removeFeatureState({ source: sourceId, id }, "selected");
      }
    }
    selectedFeatureIds = [];
  }

  function handleTap(event: mapboxgl.MapMouseEvent) {
    if (!map.getLayer(layerId)) return;

    const { x, y } = event.point;
    const candidates = map.queryRenderedFeatures(
      [[x - tapRadius, y - tapRadius], [x + tapRadius, y + tapRadius]],
      { layers: [layerId] },
    );
    const nearbyFeatures = new Map<
      string | number,
      { feature: mapboxgl.MapboxGeoJSONFeature; distance: number }
    >();

    for (const feature of candidates) {
      if (feature.geometry.type !== "Point" || feature.id === undefined) continue;

      const point = map.project(feature.geometry.coordinates as [number, number]);
      const distance = Math.hypot(point.x - x, point.y - y);
      // Deduplicate tiled features, while retaining everyone at shared addresses.
      if (distance <= tapRadius) {
        nearbyFeatures.set(feature.id, { feature, distance });
      }
    }

    popup?.remove();
    popup = null;

    const students = [...nearbyFeatures.values()]
      .sort((first, second) => first.distance - second.distance)
      .map(({ feature }) => feature);
    if (students.length === 0) return;

    const content = document.createElement("div");
    const heading = document.createElement("h2");
    heading.textContent = students.length === 1
      ? "Student details"
      : `${students.length} people near this point`;
    content.append(heading);

    const list = document.createElement("ul");
    for (const student of students) {
      const item = document.createElement("li");
      const name = document.createElement("strong");
      const address = document.createElement("p");
      // Text nodes keep the recorded names and addresses safe to display.
      name.textContent = String(student.properties?.name ?? "Unknown student");
      address.textContent = String(student.properties?.address ?? "").trim()
        || "Address not recorded";
      item.append(name, address);
      list.append(item);
    }
    content.append(list);

    const nearestStudent = students[0];
    if (nearestStudent.geometry.type !== "Point") return;

    popup = new mapboxgl.Popup({
      closeButton: true,
      closeOnClick: false,
      closeOnMove: false,
      focusAfterOpen: false,
      offset: 14,
      maxWidth: "340px",
      className: "first-classes-student-popup",
    })
      .setLngLat(nearestStudent.geometry.coordinates as [number, number])
      .setDOMContent(content)
      .on("close", clearSelection)
      .addTo(map);

    selectedFeatureIds = students.map((student) => student.id!);
    for (const id of selectedFeatureIds) {
      map.setFeatureState({ source: sourceId, id }, { selected: true });
    }
  }

  function showPointer() {
    map.getCanvas().style.cursor = "pointer";
  }

  function hidePointer() {
    map.getCanvas().style.cursor = "";
  }

  map.on("click", handleTap);
  map.on("mouseenter", layerId, showPointer);
  map.on("mouseleave", layerId, hidePointer);

  return () => {
    map.off("click", handleTap);
    map.off("mouseenter", layerId, showPointer);
    map.off("mouseleave", layerId, hidePointer);
    popup?.remove();
    popup = null;
    clearSelection();
    hidePointer();
  };
}
