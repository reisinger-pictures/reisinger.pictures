import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import { expect } from "vitest";

import {
  type FeedItem,
  feedUrls,
  filterPostsForOverview,
  isRootOverview,
  mediaContentXml,
  portfolioFeedDiscoveryLinks,
  recencyOf,
  sortByRecency,
  xmlEscape} from "./feed-model";
import { buildJsonFeed } from "./json-feed";
import { toRssItems } from "./rss";

const EPOCH = Date.UTC(2026, 0, 1);
const DAY_MS = 86_400_000;
const dateFromDay = (day: number) => new Date(EPOCH + day * DAY_MS);

const ID_SEGMENTS = ["sport", "akt", "beauty", "fussball", "eishockey"] as const;

const postsGen = gen
  .array(
    gen.record({
      segment: gen.constantFrom(...ID_SEGMENTS),
      subsegment: gen.constantFrom(...ID_SEGMENTS),
      nested: gen.bool(),
      day: gen.int({ min: 0, max: 28 })
    }),
    { maxLength: 8 }
  )
  .map((parts) =>
    parts.map((part, index) => ({
      id: part.nested ? `${part.segment}/${part.subsegment}/${index}` : `${part.segment}/${index}`,
      data: { date: dateFromDay(part.day) }
    }))
  );

propTest(
  "filterPostsForOverview: root returns all, otherwise exactly the prefix matches",
  property(postsGen, gen.constantFrom("", "/", "sport", "akt", "sport/fussball", "beauty"), (posts, overviewId) => {
    const result = filterPostsForOverview(posts, overviewId);
    if (isRootOverview(overviewId)) {
      expect(result.map((post) => post.id)).toEqual(posts.map((post) => post.id));
    } else {
      for (const post of result) expect(post.id.startsWith(overviewId)).toBe(true);
      expect(result.map((post) => post.id)).toEqual(
        posts.filter((post) => post.id.startsWith(overviewId)).map((post) => post.id)
      );
    }
  })
);

const recencyEntriesGen = gen
  .array(
    gen.record({
      day: gen.int({ min: 0, max: 28 }),
      updatedDay: gen.option(gen.int({ min: 0, max: 28 }), { nil: undefined })
    }),
    { maxLength: 8 }
  )
  .map((parts) =>
    parts.map((part, index) => ({
      id: `entry-${index}`,
      data: {
        date: dateFromDay(part.day),
        updated: part.updatedDay === undefined ? undefined : dateFromDay(part.updatedDay)
      }
    }))
  );

propTest(
  "sortByRecency: permutation, recency non-increasing, input untouched",
  property(recencyEntriesGen, (entries) => {
    const inputOrder = entries.map((entry) => entry.id);
    const sorted = sortByRecency(entries);
    expect([...sorted.map((entry) => entry.id)].sort()).toEqual([...inputOrder].sort());
    for (let i = 1; i < sorted.length; i += 1) {
      const previous = sorted[i - 1];
      const current = sorted[i];
      if (previous && current) expect(recencyOf(previous)).toBeGreaterThanOrEqual(recencyOf(current));
    }
    expect(entries.map((entry) => entry.id)).toEqual(inputOrder);
  })
);

function xmlUnescape(value: string): string {
  // &amp; must be unescaped last, or escaped entities would double-decode.
  return value
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

propTest(
  "xmlEscape: no raw special characters and unescaping round-trips",
  property(
    gen.stringOf(gen.constantFrom("<", ">", "&", '"', "'", "a", "b", "1", " ", "="), { maxLength: 20 }),
    (value) => {
      const escaped = xmlEscape(value);
      expect(escaped).not.toMatch(/[<>"']/);
      expect(escaped.replaceAll(/&(amp|lt|gt|quot|apos);/g, "")).not.toContain("&");
      expect(xmlUnescape(escaped)).toBe(value);
    }
  )
);

propTest(
  "feedUrls/portfolioFeedDiscoveryLinks: rss+json pair, category path preserved",
  property(gen.constantFrom("", "/", "sport", "sport/fussball", "akt"), gen.constantFrom("Feed", "Portfolio"), (categoryPath, title) => {
    const urls = feedUrls(categoryPath);
    expect(urls.rss.endsWith("/rss.xml")).toBe(true);
    expect(urls.json.endsWith("/feed.json")).toBe(true);
    if (isRootOverview(categoryPath)) {
      expect(urls).toEqual({ rss: "/portfolio/rss.xml", json: "/portfolio/feed.json" });
    } else {
      expect(urls.rss).toBe(`/portfolio/${categoryPath}/rss.xml`);
      expect(urls.json).toBe(`/portfolio/${categoryPath}/feed.json`);
    }
    const links = portfolioFeedDiscoveryLinks(categoryPath, title);
    expect(links).toHaveLength(2);
    expect(links[0]).toEqual({ href: urls.rss, type: "application/rss+xml", title: `${title} (RSS)` });
    expect(links[1]).toEqual({ href: urls.json, type: "application/feed+json", title: `${title} (JSON Feed)` });
  })
);

propTest(
  "mediaContentXml: width/height attributes iff provided, url xml-escaped",
  property(
    gen.record({
      url: gen.stringOf(gen.constantFrom("a", "/", ".", "-", "&", '"', "<", ">"), { minLength: 1, maxLength: 12 }),
      width: gen.option(gen.int({ min: 1, max: 2000 }), { nil: undefined }),
      height: gen.option(gen.int({ min: 1, max: 2000 }), { nil: undefined })
    }),
    (image) => {
      const xml = mediaContentXml(image);
      expect(xml.startsWith("<media:content ")).toBe(true);
      expect(xml.endsWith("/>")).toBe(true);
      expect(xml).toContain(`url="${xmlEscape(image.url)}"`);
      if (image.width === undefined) expect(xml).not.toContain("width=");
      else expect(xml).toContain(`width="${image.width}"`);
      if (image.height === undefined) expect(xml).not.toContain("height=");
      else expect(xml).toContain(`height="${image.height}"`);
    }
  )
);

const feedItemsGen = gen
  .array(
    gen.record({
      day: gen.int({ min: 0, max: 28 }),
      modifiedDay: gen.int({ min: 0, max: 28 }),
      category: gen.constantFrom("sport", "akt", "beauty"),
      withImage: gen.bool(),
      width: gen.int({ min: 1, max: 2000 })
    }),
    { maxLength: 6 }
  )
  .map((parts) =>
    parts.map((part, index): FeedItem => {
      const link = `https://reisinger.pictures/portfolio/${part.category}/${index}`;
      return {
        id: `item-${index}`,
        title: `Titel ${index}`,
        description: `Beschreibung ${index}`,
        link,
        pubDate: dateFromDay(part.day),
        dateModified: dateFromDay(part.modifiedDay),
        categories: [part.category],
        image: part.withImage ? { url: `${link}.webp`, width: part.width, height: part.width } : undefined
      };
    })
  );

propTest(
  "buildJsonFeed/toRssItems: count and link/title mapping preserved 1:1",
  property(feedItemsGen, (items) => {
    const feed = buildJsonFeed({
      title: "Portfolio",
      homePageUrl: "https://reisinger.pictures/portfolio/",
      feedUrl: "https://reisinger.pictures/portfolio/feed.json",
      items
    });
    expect(feed.items).toHaveLength(items.length);
    feed.items.forEach((item, index) => {
      const source = items[index];
      if (!source) return;
      expect(item.id).toBe(source.link);
      expect(item.url).toBe(source.link);
      expect(item.title).toBe(source.title);
      expect(item.summary).toBe(source.description);
      expect(item.date_published).toBe(source.pubDate.toISOString());
      expect(item.date_modified).toBe(source.dateModified.toISOString());
      expect(item.tags).toEqual(source.categories);
      expect(item.image).toBe(source.image?.url);
    });

    const rssItems = toRssItems(items);
    expect(rssItems).toHaveLength(items.length);
    rssItems.forEach((item, index) => {
      const source = items[index];
      if (!source) return;
      expect(item.title).toBe(source.title);
      expect(item.link).toBe(source.link);
      expect(item.pubDate).toBe(source.dateModified);
      if (source.image) expect(item.customData).toBe(mediaContentXml(source.image));
      else expect(item.customData).toBeUndefined();
    });
  })
);
