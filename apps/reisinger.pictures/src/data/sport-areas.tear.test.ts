import { assume, gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import { expect } from "vitest";

import {
  groupSportAreas,
  orderSportAreas,
  SPORT_ART_HUBS,
  SPORT_CHILDREN,
  sportChildIds,
  sportCollectionIds,
  UNSET_PRIORITY
} from "./sport-areas";

// Whole-contract properties over small subsets of the real hub/child map plus
// a few unknown ids, so grouping and ordering boundaries collide often.
const KNOWN_IDS = [...SPORT_ART_HUBS, ...sportChildIds()] as const;
const ENTRY_IDS = [...KNOWN_IDS, "sport", "akt", "sport/unknown"] as const;
const UNKNOWN_PAGE_IDS = ["", "unknown", "sport/unknown", "akt", "sport/lask"] as const;

const entryParts = gen.record({
  id: gen.constantFrom(...ENTRY_IDS),
  priority: gen.constantFrom(0, 1, 2, 3, UNSET_PRIORITY)
});

const entriesGen = gen
  .array(entryParts, { maxLength: 10 })
  .map((parts) => parts.map((part) => ({ id: part.id, data: { priority: part.priority } })));

function sortedIds(ids: readonly string[]): string[] {
  return [...ids].sort();
}

propTest(
  "orderSportAreas: permutation, ranked before sentinel, ranked priorities ascending, input untouched",
  property(entriesGen, (areas) => {
    const inputOrder = areas.map((area) => area.id);
    const ordered = orderSportAreas(areas);
    expect(sortedIds(ordered.map((area) => area.id))).toEqual(sortedIds(inputOrder));

    const rankedIndices = ordered
      .map((area, index) => (area.data.priority !== UNSET_PRIORITY ? index : -1))
      .filter((index) => index !== -1);
    const sentinelIndices = ordered
      .map((area, index) => (area.data.priority === UNSET_PRIORITY ? index : -1))
      .filter((index) => index !== -1);
    if (rankedIndices.length > 0 && sentinelIndices.length > 0) {
      expect(Math.max(...rankedIndices)).toBeLessThan(Math.min(...sentinelIndices));
    }
    const ranked = ordered.filter((area) => area.data.priority !== UNSET_PRIORITY);
    for (let i = 1; i < ranked.length; i += 1) {
      expect(ranked[i - 1]?.data.priority).toBeLessThanOrEqual(ranked[i]?.data.priority ?? 0);
    }
    expect(areas.map((area) => area.id)).toEqual(inputOrder);
  })
);

propTest(
  "orderSportAreas: with all-distinct ranked priorities any input permutation yields the same output",
  property(
    gen
      .array(gen.int({ min: 0, max: 20 }), { maxLength: 6 })
      .map((priorities) => priorities.map((priority, index) => ({ id: `area-${index}`, data: { priority } }))),
    (areas) => {
      assume(new Set(areas.map((area) => area.data.priority)).size === areas.length);
      const forward = orderSportAreas(areas).map((area) => area.id);
      const reversed = orderSportAreas([...areas].reverse()).map((area) => area.id);
      expect(reversed).toEqual(forward);
    }
  )
);

propTest(
  "groupSportAreas: hubs from the map, children under their assigned hub, no duplicates, unknown ids excluded",
  property(entriesGen, (areas) => {
    const inputIds = new Set(areas.map((area) => area.id));
    const groups = groupSportAreas(areas);
    const outputIds: string[] = [];
    for (const group of groups) {
      expect(SPORT_ART_HUBS).toContain(group.hub.id);
      expect(inputIds.has(group.hub.id)).toBe(true);
      outputIds.push(group.hub.id);
      for (const child of group.children) {
        expect(SPORT_CHILDREN[group.hub.id as (typeof SPORT_ART_HUBS)[number]]).toContain(child.id);
        expect(inputIds.has(child.id)).toBe(true);
        outputIds.push(child.id);
      }
    }
    expect(new Set(outputIds).size).toBe(outputIds.length);
    for (const id of outputIds) expect(KNOWN_IDS).toContain(id);
  })
);

propTest(
  "sportCollectionIds: overview = present hubs+children, hub = its present children, unknown = empty",
  property(entriesGen, gen.constantFrom(...SPORT_ART_HUBS), gen.constantFrom(...UNKNOWN_PAGE_IDS), (areas, hubId, unknownId) => {
    const present = new Set(areas.map((area) => area.id));

    const overview = sportCollectionIds(areas, "sport");
    const expectedOverview = KNOWN_IDS.filter(
      (id) =>
        present.has(id) &&
        ((SPORT_ART_HUBS as readonly string[]).includes(id) ||
          SPORT_ART_HUBS.some((hub) => present.has(hub) && SPORT_CHILDREN[hub].includes(id)))
    );
    expect(sortedIds(overview)).toEqual(sortedIds(expectedOverview));
    expect(new Set(overview).size).toBe(overview.length);

    const hubChildren = sportCollectionIds(areas, hubId);
    const expectedChildren = present.has(hubId) ? SPORT_CHILDREN[hubId].filter((child) => present.has(child)) : [];
    expect(sortedIds(hubChildren)).toEqual(sortedIds(expectedChildren));

    expect(sportCollectionIds(areas, unknownId)).toEqual([]);
  })
);
