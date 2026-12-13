import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import {
  type ContactFormPrefill,
  generateContactLink,
  groupBy,
  slugToName} from "@reisinger/shared/utils";
import {
  computeSizes,
  CONTAINER_SIZES,
  mergeBreakpoints,
  type NumericBreakpoints,
  TAILWIND_BREAKPOINTS} from "@reisinger/shared/utils/Breakpoints";
import { expect } from "vitest";

// Whole-contract properties for the shared utility modules. Domains are the
// documented ones (realistic group keys, contact fields, breakpoint counts).

const groupItemsGen = gen
  .array(
    gen.record({
      key: gen.constantFrom("a", "b", "c"),
      value: gen.int({ min: 0, max: 9 })
    }),
    { maxLength: 8 }
  )
  .map((parts) => parts.map((part) => ({ key: part.key, value: part.value })));

propTest(
  "groupBy: flattening yields the input multiset, keys are the distinct extracted keys, empty input gives {}",
  property(groupItemsGen, (items) => {
    const grouped = groupBy(items, (item) => item.key);
    const flattened = Object.values(grouped).flat();
    expect(flattened).toHaveLength(items.length);
    for (const item of items) expect(flattened).toContain(item);
    for (const [key, group] of Object.entries(grouped)) {
      for (const item of group) expect(item.key).toBe(key);
    }
    expect(Object.keys(grouped).sort()).toEqual([...new Set(items.map((item) => item.key))].sort());
    if (items.length === 0) expect(grouped).toEqual({});
  })
);

const SUBJECT_PREFIXES = [
  "BUSINESS",
  "BEAUTY",
  "AKT",
  "COUPLES",
  "TANZ",
  "TFP",
  "REVIEW",
  "HOCHZEIT",
  "REPORTAGE",
  "SPORT"
] as const;

const shortText = gen.stringOf(gen.constantFrom("a", "b", "1", "@", ".", " "), { maxLength: 6 });

propTest(
  "generateContactLink: query round-trips exactly the non-empty fields and ends with #kontakt",
  property(
    gen.record({
      subject_prefix: gen.option(gen.constantFrom(...SUBJECT_PREFIXES), { nil: undefined }),
      name: gen.option(shortText, { nil: undefined }),
      email: gen.option(shortText, { nil: undefined }),
      phone: gen.option(shortText, { nil: undefined }),
      message: gen.option(shortText, { nil: undefined })
    }),
    (input: ContactFormPrefill) => {
      const link = generateContactLink(input);
      expect(link.endsWith("#kontakt")).toBe(true);
      expect(generateContactLink({})).toBe("#kontakt");

      const expected: Record<string, string> = {};
      for (const [key, value] of Object.entries(input)) {
        if (value) expected[key] = value;
      }
      if (Object.keys(expected).length === 0) {
        expect(link).toBe("#kontakt");
      } else {
        const query = link.slice(1, link.indexOf("#"));
        expect(Object.fromEntries(new URLSearchParams(query))).toEqual(expected);
      }
    }
  )
);

propTest(
  "slugToName: first character uppercased, remainder unchanged (precondition: non-empty slug)",
  property(
    gen.record({
      first: gen.constantFrom("a", "b", "m", "z"),
      rest: gen.stringOf(gen.constantFrom("a", "b", "1", "-", "x"), { maxLength: 8 })
    }),
    ({ first, rest }) => {
      // NOTE: slugToName("") throws (slug[0] is undefined); the documented
      // domain is non-empty slugs, so the generator always supplies a letter.
      const slug = `${first}${rest}`;
      const result = slugToName(slug);
      expect(result[0]).toBe(first.toUpperCase());
      expect(result.slice(1)).toBe(slug.slice(1));
      expect(result).toHaveLength(slug.length);
    }
  )
);

const BREAKPOINT_KEYS = ["sm", "md", "lg", "xl", "2xl"] as const;

const partialBreakpoints = gen.record({
  sm: gen.option(gen.int({ min: 0, max: 3 }), { nil: undefined }),
  md: gen.option(gen.int({ min: 0, max: 3 }), { nil: undefined }),
  lg: gen.option(gen.int({ min: 0, max: 3 }), { nil: undefined }),
  xl: gen.option(gen.int({ min: 0, max: 3 }), { nil: undefined }),
  "2xl": gen.option(gen.int({ min: 0, max: 3 }), { nil: undefined })
});

function asBreakpoints(partial: Record<string, number | undefined>): NumericBreakpoints {
  return partial as unknown as NumericBreakpoints;
}

propTest(
  "mergeBreakpoints: commutative, per-key products with ?? 1 defaults, exact key set",
  property(partialBreakpoints, partialBreakpoints, (a, b) => {
    const mergedAB = mergeBreakpoints(asBreakpoints(a), b);
    const mergedBA = mergeBreakpoints(asBreakpoints(b), a);
    expect(mergedAB).toEqual(mergedBA);
    expect(Object.keys(mergedAB).sort()).toEqual([...BREAKPOINT_KEYS].sort());
    for (const key of BREAKPOINT_KEYS) {
      expect(mergedAB[key]).toBe((a[key] ?? 1) * (b[key] ?? 1));
    }
    const mergedWithUndefined = mergeBreakpoints(asBreakpoints(a), undefined);
    const mergedWithEmpty = mergeBreakpoints(asBreakpoints(a), {});
    for (const key of BREAKPOINT_KEYS) {
      expect(mergedWithUndefined[key]).toBe(a[key] ?? 1);
      expect(mergedWithEmpty[key]).toBe(a[key] ?? 1);
    }
  })
);

propTest(
  "computeSizes: starts with the sm fallback and contains every breakpoint width, container and column count",
  property(
    gen.record({
      sm: gen.int({ min: 1, max: 8 }),
      md: gen.int({ min: 1, max: 8 }),
      lg: gen.int({ min: 1, max: 8 }),
      xl: gen.int({ min: 1, max: 8 }),
      "2xl": gen.int({ min: 1, max: 8 })
    }),
    (columns) => {
      const sizes = computeSizes(columns);
      expect(sizes.startsWith("(max-width: 640px) 100vw")).toBe(true);
      for (const key of BREAKPOINT_KEYS) {
        expect(sizes).toContain(TAILWIND_BREAKPOINTS[key]);
        expect(sizes).toContain(CONTAINER_SIZES[key]);
        expect(sizes).toContain(`${CONTAINER_SIZES[key]} / ${columns[key]}`);
      }
    }
  )
);
