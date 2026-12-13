import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import { expect } from "vitest";

import { PORTFOLIO_TAGS, type PortfolioTag } from "./portfolio-tags";
import { getPortfolioPrefix, getRelatedPostsConfig, selectRelatedPosts, sortAreasByPriority } from "./shooting-areas";

// Small realistic id universe: collisions and prefix overlaps happen often.
const POST_PREFIXES = [
  "sport/football",
  "sport/fussball/bundesliga",
  "sport/fussball/oefb",
  "sport/acsl",
  "sport/eishockey/ice",
  "sport/volleyball",
  "akt",
  "beauty"
] as const;

const EPOCH = Date.UTC(2026, 0, 1);
const DAY_MS = 86_400_000;
const dateFromDay = (day: number) => new Date(EPOCH + day * DAY_MS);

const postParts = gen.record({
  base: gen.constantFrom(...POST_PREFIXES),
  suffix: gen.stringOf(gen.constantFrom("a", "b", "c", "1", "2", "-"), { minLength: 1, maxLength: 3 }),
  bare: gen.bool(),
  day: gen.int({ min: 0, max: 28 })
});

function assertSubMultiset<T>(input: readonly T[], result: readonly T[]): void {
  const counts = new Map<T, number>();
  for (const item of input) counts.set(item, (counts.get(item) ?? 0) + 1);
  for (const item of result) {
    const remaining = counts.get(item) ?? 0;
    expect(remaining).toBeGreaterThan(0);
    counts.set(item, remaining - 1);
  }
}

function assertNewestFirst<T extends { data: { date: Date } }>(result: readonly T[]): void {
  for (let i = 1; i < result.length; i += 1) {
    expect(result[i - 1]?.data.date.valueOf()).toBeGreaterThanOrEqual(result[i]?.data.date.valueOf() ?? 0);
  }
}

propTest(
  "selectRelatedPosts prefix mode: prefix-only, newest-first, limited, sub-multiset, input untouched, deterministic",
  property(
    gen.array(postParts, { maxLength: 8 }),
    gen.constantFrom(...POST_PREFIXES, "sport"),
    gen.int({ min: 0, max: 6 }),
    (parts, prefix, limit) => {
      const posts = parts.map((part) => ({
        id: part.bare ? part.base : `${part.base}/${part.suffix}`,
        data: { date: dateFromDay(part.day) }
      }));
      const snapshot = posts.map((post) => ({ id: post.id, time: post.data.date.valueOf() }));

      const result = selectRelatedPosts(posts, prefix, limit);
      for (const post of result) expect(post.id.startsWith(prefix)).toBe(true);
      assertNewestFirst(result);
      expect(result.length).toBeLessThanOrEqual(limit);
      assertSubMultiset(posts, result);
      expect(posts.map((post) => ({ id: post.id, time: post.data.date.valueOf() }))).toEqual(snapshot);
      expect(selectRelatedPosts(posts, prefix, limit)).toEqual(result);
    }
  )
);

const taggedPostParts = gen.record({
  base: gen.constantFrom(...POST_PREFIXES),
  suffix: gen.stringOf(gen.constantFrom("a", "b", "1", "-"), { minLength: 1, maxLength: 3 }),
  day: gen.int({ min: 0, max: 28 }),
  tags: gen.array(gen.constantFrom(...PORTFOLIO_TAGS), { maxLength: 2 })
});

propTest(
  "selectRelatedPosts tag mode: every result carries the tag, untagged never leak in, empty without matches",
  property(
    gen.array(taggedPostParts, { maxLength: 8 }),
    gen.constantFrom(...PORTFOLIO_TAGS),
    gen.int({ min: 0, max: 6 }),
    (parts, tag: PortfolioTag, limit) => {
      const posts = parts.map((part) => ({
        id: `${part.base}/${part.suffix}`,
        data: { date: dateFromDay(part.day), tags: part.tags }
      }));
      const result = selectRelatedPosts(posts, "sport", limit, tag);
      for (const post of result) expect(post.data.tags).toContain(tag);
      assertNewestFirst(result);
      expect(result.length).toBeLessThanOrEqual(limit);
      assertSubMultiset(posts, result);
      if (!posts.some((post) => post.data.tags.includes(tag))) {
        expect(result).toEqual([]);
      }
    }
  )
);

propTest(
  "sortAreasByPriority: permutation, priorities non-increasing, stable for equal priorities, input untouched",
  property(
    gen
      .array(
        gen.record({
          priority: gen.constantFrom(0, 1, 2, 3, 9999),
          label: gen.int({ min: 0, max: 9 })
        }),
        { maxLength: 8 }
      )
      .map((parts) => parts.map((part, index) => ({ id: `area-${index}-${part.label}`, data: { priority: part.priority } }))),
    (areas) => {
      const inputOrder = areas.map((area) => area.id);
      const sorted = sortAreasByPriority(areas);
      expect([...sorted.map((area) => area.id)].sort()).toEqual([...inputOrder].sort());
      for (let i = 1; i < sorted.length; i += 1) {
        expect(sorted[i - 1]?.data.priority).toBeGreaterThanOrEqual(sorted[i]?.data.priority ?? 0);
      }
      // Stability: equal-priority pairs keep their relative input order.
      const outputIndex = new Map(sorted.map((area, index) => [area.id, index]));
      for (let i = 0; i < areas.length; i += 1) {
        for (let j = i + 1; j < areas.length; j += 1) {
          if (areas[i]?.data.priority === areas[j]?.data.priority) {
            expect(outputIndex.get(areas[i]?.id ?? "")).toBeLessThan(outputIndex.get(areas[j]?.id ?? "") ?? -1);
          }
        }
      }
      expect(areas.map((area) => area.id)).toEqual(inputOrder);
    }
  )
);

propTest(
  "getPortfolioPrefix/getRelatedPostsConfig: non-empty prefix for sport/mapped ids, limit in {3,6}, sport overview limit 6",
  property(
    gen
      .array(gen.constantFrom("sport", "akt", "beauty", "fussball", "lask", "dragons", "unknown"), {
        minLength: 1,
        maxLength: 3
      })
      .map((segments) => segments.join("/")),
    gen.constantFrom("Name", "Sport", "Team"),
    (areaId, name) => {
      const prefix = getPortfolioPrefix(areaId);
      expect(prefix).not.toBeNull();
      expect((prefix ?? "").length).toBeGreaterThan(0);
      const config = getRelatedPostsConfig(areaId, name);
      expect(config.prefix).toBe(prefix);
      expect([3, 6]).toContain(config.limit);
      if (areaId === "sport") expect(config.limit).toBe(6);
    }
  )
);
