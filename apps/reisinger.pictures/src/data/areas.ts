import { type CollectionEntry, getCollection } from "astro:content";

import { getRelatedPostsConfig } from "./shooting-areas";
import { orderSportAreas,SPORT_ART_HUBS, SPORT_CHILDREN } from "./sport-areas";

export type AreaEntry = CollectionEntry<"privateAreas"> | CollectionEntry<"sportAreas">;

/**
 * The Areas collections hold the technical/fachliche Zuordnung only: stable
 * ids, names, SEO metadata, image pools, featured testimonials and hierarchy.
 * Individual pages live in the `simple` collection and reference an area by id.
 */
export async function getAllAreas(): Promise<AreaEntry[]> {
  const [privateAreas, sportAreas] = await Promise.all([
    getCollection("privateAreas"),
    getCollection("sportAreas")
  ]);
  return [...privateAreas, ...sportAreas];
}

export async function getArea(areaId: string): Promise<AreaEntry | undefined> {
  const areas = await getAllAreas();
  return areas.find(area => area.id === areaId);
}

export function isSportArea(area: AreaEntry): area is CollectionEntry<"sportAreas"> {
  return area.id === "sport" || area.id.startsWith("sport/");
}

export function getChildAreas<T extends { id: string; data: { priority: number } }>(
  allAreas: readonly T[],
  areaId: string
): T[] {
  const byId = new Map(allAreas.map(area => [area.id, area]));
  const ids = areaId === "sport"
    ? [...SPORT_ART_HUBS]
    : SPORT_CHILDREN[areaId as keyof typeof SPORT_CHILDREN] ?? [];
  return orderSportAreas(ids.flatMap(id => {
    const child = byId.get(id);
    return child ? [child] : [];
  }));
}

export function getAreaRelatedPostsConfig(area: AreaEntry) {
  return getRelatedPostsConfig(area.id, area.data.name);
}
