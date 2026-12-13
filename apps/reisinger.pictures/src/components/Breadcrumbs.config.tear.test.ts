import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import { expect } from "vitest";

import { testimonialTypes } from "../data/testimonialTypes";
import { buildBreadcrumbs, extractTestimonialId } from "./Breadcrumbs.config";

// Segment alphabet without "/", so generated ids stay single path segments.
const segment = gen.stringOf(gen.constantFrom("a", "b", "c", "1", "2", "-", "_"), {
  minLength: 1,
  maxLength: 6
});

const ancestorsGen = gen.array(
  gen.record({
    pathSegment: segment,
    name: gen.stringOf(gen.constantFrom("A", "B", "x", " "), { minLength: 1, maxLength: 6 })
  }),
  { maxLength: 4 }
);

propTest(
  "extractTestimonialId: returns the captured id for /testimonials/<id>",
  property(segment, (id) => {
    expect(extractTestimonialId(`/testimonials/${id}`)).toBe(id);
  })
);

propTest(
  "extractTestimonialId: undefined for non-matching shapes (trailing slash, extra segment, other prefix)",
  property(segment, gen.constantFrom("trailingSlash", "extraSegment", "otherPrefix", "barePrefix", "prefixedLookalike"), (id, shape) => {
    const path =
      shape === "trailingSlash"
        ? `/testimonials/${id}/`
        : shape === "extraSegment"
          ? `/testimonials/${id}/extra`
          : shape === "otherPrefix"
            ? `/other/${id}`
            : shape === "barePrefix"
              ? "/testimonials"
              : `/testimonialsx/${id}`;
    expect(extractTestimonialId(path)).toBeUndefined();
  })
);

propTest(
  "buildBreadcrumbs: /testimonials yields [] for any generated ancestors",
  property(ancestorsGen, (ancestors) => {
    expect(buildBreadcrumbs("/testimonials", ancestors.map((a) => ({ path: `/${a.pathSegment}`, name: a.name })))).toEqual([]);
  })
);

propTest(
  "buildBreadcrumbs: generic paths return the ancestors unchanged, in order",
  property(
    gen.constantFrom("/shootings/akt", "/portfolio/x", "/preise", "/about"),
    ancestorsGen,
    (pathname, ancestors) => {
      const links = ancestors.map((a) => ({ path: `/${a.pathSegment}`, name: a.name }));
      expect(buildBreadcrumbs(pathname, links)).toEqual(links);
    }
  )
);

propTest(
  "buildBreadcrumbs: testimonial detail with a known type ends at /shootings/<type>/testimonials",
  property(segment, gen.constantFrom(...Object.keys(testimonialTypes)), (id, detailType) => {
    const result = buildBreadcrumbs(`/testimonials/${id}`, [], detailType);
    for (const entry of result) expect(entry.path.startsWith("/")).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(result[result.length - 1]?.path.endsWith("/testimonials")).toBe(true);
    expect(result[result.length - 1]?.path).toBe(`/shootings/${detailType}/testimonials`);
  })
);
