import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import { formatExactPrice, roundToPsychologicalValue } from "@reisinger/shared/utils";
import { calculateFlexPrice, calculateStandardPrice, type StandardPriceInput } from "@reisinger/shared/utils/pricing";
import { expect } from "vitest";

// Whole-contract properties for the centralized pricing logic
// (packages/shared/utils/pricing.ts + utils/index.ts). Generator domains stay
// in the realistic slider ranges so band boundaries collide often.

const standardInput = gen.record({
  // Slider domain: 0.5 steps between 0.5h and 8h.
  hours: gen.int({ min: 1, max: 16 }).map((halfHours) => halfHours / 2),
  images: gen.int({ min: 1, max: 50 }),
  location: gen.constantFrom("indoor", "outdoor"),
  isStudent: gen.bool(),
  isFriend: gen.bool()
});

const flexInput = gen.record({
  extraImages: gen.int({ min: 0, max: 30 }),
  setup: gen.constantFrom("outdoor", "outdoor_flash", "indoor"),
  isPrivacyOption: gen.bool()
});

function parseDeAtAmount(formatted: string): number {
  // de-AT uses "." as thousands separator and "," as decimal separator.
  const numeric = formatted.replace(/[^\d.,]/g, "").replace(/\./g, "").replace(",", ".");
  return Number.parseFloat(numeric);
}

propTest(
  "roundToPsychologicalValue: result is an integer >= 1 for inputs 0..5000",
  property(gen.int({ min: 0, max: 5000 }), (value) => {
    const result = roundToPsychologicalValue(value);
    expect(Number.isInteger(result)).toBe(true);
    expect(result).toBeGreaterThanOrEqual(1);
  })
);

propTest(
  "roundToPsychologicalValue: within 26 of inputs >= 12 (nearest-50 band plus the minus-1 rule)",
  property(gen.int({ min: 12, max: 5000 }), (value) => {
    expect(Math.abs(roundToPsychologicalValue(value) - value)).toBeLessThanOrEqual(26);
  })
);

propTest(
  "roundToPsychologicalValue: exact integer rounding below 12",
  property(gen.int({ min: 0, max: 110 }).map((tenths) => tenths / 10), (value) => {
    expect(roundToPsychologicalValue(value)).toBe(Math.max(1, Math.round(value)));
  })
);

propTest(
  "roundToPsychologicalValue: idempotent on 0..5000",
  property(gen.int({ min: 0, max: 5000 }), (value) => {
    const once = roundToPsychologicalValue(value);
    expect(roundToPsychologicalValue(once)).toBe(once);
  })
);

propTest(
  "calculateStandardPrice: finalPrice <= packagePrice and finalPrice >= 1",
  property(standardInput, (input: StandardPriceInput) => {
    const result = calculateStandardPrice(input);
    expect(result.finalPrice).toBeLessThanOrEqual(result.packagePrice);
    expect(result.finalPrice).toBeGreaterThanOrEqual(1);
  })
);

propTest(
  "calculateStandardPrice: raising images by k never lowers finalPrice",
  property(standardInput, gen.int({ min: 1, max: 10 }), (base, extra) => {
    const raised: StandardPriceInput = { ...base, images: base.images + extra };
    expect(calculateStandardPrice(raised).finalPrice).toBeGreaterThanOrEqual(calculateStandardPrice(base).finalPrice);
  })
);

propTest(
  "calculateStandardPrice: raising hours never lowers finalPrice",
  property(standardInput, gen.int({ min: 1, max: 4 }).map((halfSteps) => halfSteps / 2), (base, extraHours) => {
    const raised: StandardPriceInput = { ...base, hours: base.hours + extraHours };
    expect(calculateStandardPrice(raised).finalPrice).toBeGreaterThanOrEqual(calculateStandardPrice(base).finalPrice);
  })
);

propTest(
  "calculateStandardPrice: an active discount never exceeds the no-discount final price",
  property(standardInput, (input) => {
    const discounted = calculateStandardPrice(input);
    const plain = calculateStandardPrice({ ...input, isStudent: false, isFriend: false });
    expect(discounted.finalPrice).toBeLessThanOrEqual(plain.finalPrice);
  })
);

propTest(
  "calculateStandardPrice: packagePrice equals finalPrice when no discount is active",
  property(standardInput, (input) => {
    const result = calculateStandardPrice({ ...input, isStudent: false, isFriend: false });
    expect(result.packagePrice).toBe(result.finalPrice);
  })
);

propTest(
  "calculateFlexPrice: monotonic in extraImages",
  property(flexInput, gen.int({ min: 1, max: 10 }), (base, extra) => {
    const raised = { ...base, extraImages: base.extraImages + extra };
    expect(calculateFlexPrice(raised)).toBeGreaterThanOrEqual(calculateFlexPrice(base));
  })
);

propTest(
  "calculateFlexPrice: privacy costs at least as much, indoor equals outdoor_flash, outdoor is cheapest",
  property(gen.int({ min: 0, max: 30 }), gen.bool(), (extraImages, isPrivacyOption) => {
    const withPrivacy = calculateFlexPrice({ extraImages, setup: "outdoor", isPrivacyOption: true });
    const withoutPrivacy = calculateFlexPrice({ extraImages, setup: "outdoor", isPrivacyOption: false });
    expect(withPrivacy).toBeGreaterThanOrEqual(withoutPrivacy);
    const indoor = calculateFlexPrice({ extraImages, setup: "indoor", isPrivacyOption });
    const flash = calculateFlexPrice({ extraImages, setup: "outdoor_flash", isPrivacyOption });
    const outdoor = calculateFlexPrice({ extraImages, setup: "outdoor", isPrivacyOption });
    expect(indoor).toBe(flash);
    expect(outdoor).toBeLessThanOrEqual(indoor);
  })
);

propTest(
  "formatExactPrice: de-AT output round-trips to the cent value",
  property(gen.int({ min: 0, max: 200000 }).map((cents) => cents / 100), (value) => {
    expect(Math.abs(parseDeAtAmount(formatExactPrice(value)) - value)).toBeLessThanOrEqual(0.005);
  })
);
