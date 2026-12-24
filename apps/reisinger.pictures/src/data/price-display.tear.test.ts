import { assume, gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import { calculateStandardPrice } from "@reisinger/shared/utils/pricing";
import { expect } from "vitest";

import { sortFaqEntries } from "./faq";
import { formatFlexPrice, formatStandardPrice, resolvePriceTokens } from "./price-display";

// Whole-contract properties for the editorial price-display layer. Tokens are
// the documented resolvers; amounts come from the central pricing module.

const KNOWN_TOKENS = [
  "price:standard:richtwert",
  "price:standard:personal-branding",
  "price:flex:ab"
] as const;

propTest(
  "resolvePriceTokens: text without {{ is returned unchanged",
  property(
    gen.stringOf(gen.constantFrom("a", "b", "1", " ", ".", ",", "€", ":", "/"), { maxLength: 20 }),
    (text) => {
      expect(resolvePriceTokens(text)).toBe(text);
    }
  )
);

propTest(
  "resolvePriceTokens: known tokens are replaced, leaving no {{ and a € amount",
  property(
    gen.record({
      token: gen.constantFrom(...KNOWN_TOKENS),
      prefix: gen.stringOf(gen.constantFrom("a", " ", "K"), { maxLength: 6 }),
      suffix: gen.stringOf(gen.constantFrom("b", " ", "!"), { maxLength: 6 })
    }),
    ({ token, prefix, suffix }) => {
      const result = resolvePriceTokens(`${prefix} {{${token}}} ${suffix}`);
      expect(result).not.toContain("{{");
      expect(result).not.toContain("}}");
      expect(result).toContain("€");
      expect(result.startsWith(prefix)).toBe(true);
      expect(result.endsWith(suffix)).toBe(true);
    }
  )
);

propTest(
  "resolvePriceTokens: an unknown token throws",
  property(
    gen.stringOf(gen.constantFrom("a", "b", ":", "1", "-", "x"), { minLength: 1, maxLength: 8 }),
    (token) => {
      assume(!(KNOWN_TOKENS as readonly string[]).includes(token.trim()));
      expect(() => resolvePriceTokens(`Preis: {{${token}}}`)).toThrow("Unbekannter Preis-Token");
    }
  )
);

propTest(
  "formatStandardPrice/formatFlexPrice: output contains a digit and the € sign",
  property(
    gen.record({
      hours: gen.int({ min: 1, max: 16 }).map((halfHours) => halfHours / 2),
      images: gen.int({ min: 1, max: 50 }),
      location: gen.constantFrom("indoor", "outdoor"),
      setup: gen.constantFrom("outdoor", "outdoor_flash", "indoor"),
      extraImages: gen.int({ min: 0, max: 30 }),
      isPrivacyOption: gen.bool()
    }),
    (input) => {
      const standard = formatStandardPrice(input.hours, input.images, input.location);
      expect(standard).toMatch(/\d/);
      expect(standard).toContain("€");
      const flex = formatFlexPrice(input.setup, input.extraImages, input.isPrivacyOption);
      expect(flex).toMatch(/\d/);
      expect(flex).toContain("€");
    }
  )
);

propTest(
  "formatStandardPrice: more images never lower the price (numeric comparison via calculateStandardPrice)",
  property(
    gen.record({
      hours: gen.int({ min: 1, max: 16 }).map((halfHours) => halfHours / 2),
      images: gen.int({ min: 1, max: 40 }),
      location: gen.constantFrom("indoor", "outdoor")
    }),
    gen.int({ min: 1, max: 10 }),
    (base, extra) => {
      const fewer = calculateStandardPrice(base).finalPrice;
      const more = calculateStandardPrice({ ...base, images: base.images + extra }).finalPrice;
      expect(more).toBeGreaterThanOrEqual(fewer);
      const formatted = formatStandardPrice(base.hours, base.images + extra, base.location);
      expect(formatted).toMatch(/\d/);
      expect(formatted).toContain("€");
    }
  )
);

propTest(
  "sortFaqEntries: permutation, (order, question) ascending per the de locale comparator, input untouched",
  property(
    gen
      .array(
        gen.record({
          order: gen.int({ min: 0, max: 3 }),
          question: gen.stringOf(gen.constantFrom("a", "b", "c", "A", "B", " "), { minLength: 1, maxLength: 5 })
        }),
        { maxLength: 8 }
      )
      .map((parts) => parts.map((part, index) => ({ id: `faq-${index}`, data: part }))),
    (entries) => {
      const inputOrder = entries.map((entry) => entry.id);
      const sorted = sortFaqEntries(entries);
      expect([...sorted.map((entry) => entry.id)].sort()).toEqual([...inputOrder].sort());
      for (let i = 1; i < sorted.length; i += 1) {
        const previous = sorted[i - 1];
        const current = sorted[i];
        if (!previous || !current) continue;
        const orderDelta = previous.data.order - current.data.order;
        expect(orderDelta).toBeLessThanOrEqual(0);
        if (previous.data.order === current.data.order) {
          expect(previous.data.question.localeCompare(current.data.question, "de")).toBeLessThanOrEqual(0);
        }
      }
      expect(entries.map((entry) => entry.id)).toEqual(inputOrder);
    }
  )
);
