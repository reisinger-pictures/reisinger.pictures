import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import { expect } from "vitest";

import {
  parsePricingUrl,
  type PricingUrlState,
  serializePricingUrl,
  switchPricingTariff} from "./pricing-url-state";

// Junk-ish value alphabet: numeric fragments, boolean/env words and separators,
// so clamping, quantization and enum fallbacks all collide.
const junkValue = gen.stringOf(
  gen.constantFrom("0", "1", "2", "7", "9", "-", ".", "t", "r", "u", "e", "f", "a", "l", "s", "i", "n", "o", "d", "x"),
  { maxLength: 6 }
);

const junkParams = gen.record({
  tarif: gen.option(junkValue, { nil: undefined }),
  h: gen.option(junkValue, { nil: undefined }),
  img: gen.option(junkValue, { nil: undefined }),
  location: gen.option(junkValue, { nil: undefined }),
  student: gen.option(junkValue, { nil: undefined }),
  code: gen.option(junkValue, { nil: undefined }),
  friend: gen.option(junkValue, { nil: undefined }),
  type: gen.option(junkValue, { nil: undefined }),
  setup: gen.option(junkValue, { nil: undefined }),
  extra: gen.option(junkValue, { nil: undefined }),
  private: gen.option(junkValue, { nil: undefined })
});

function toSearchParams(junk: Record<string, string | undefined>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(junk)) {
    if (value !== undefined) params.set(key, value);
  }
  return params;
}

const VALID_TARIFFS = ["standard", "flex"] as const;
const VALID_LOCATIONS = ["indoor", "outdoor"] as const;
const VALID_SHOOTING_TYPES = ["portrait", "couples", "akt"] as const;
const VALID_SETUPS = ["outdoor", "outdoor_flash", "indoor"] as const;

propTest(
  "parsePricingUrl output is always in bounds and internally consistent",
  property(junkParams, (junk) => {
    const state = parsePricingUrl(toSearchParams(junk));
    expect(VALID_TARIFFS).toContain(state.tariff);
    expect(state.standard.hours).toBeGreaterThanOrEqual(1);
    expect(state.standard.hours).toBeLessThanOrEqual(8);
    expect(Number.isInteger(state.standard.hours * 2)).toBe(true);
    expect(Number.isInteger(state.standard.images)).toBe(true);
    expect(state.standard.images).toBeGreaterThanOrEqual(1);
    expect(state.standard.images).toBeLessThanOrEqual(50);
    expect(VALID_LOCATIONS).toContain(state.standard.location);
    expect(Number.isInteger(state.flex.extraImages)).toBe(true);
    expect(state.flex.extraImages).toBeGreaterThanOrEqual(0);
    expect(state.flex.extraImages).toBeLessThanOrEqual(30);
    expect(VALID_SHOOTING_TYPES).toContain(state.flex.shootingType);
    expect(VALID_SETUPS).toContain(state.flex.setupType);
    if (state.standard.isFriend) expect(state.standard.friendCode).toBe(true);
    if (state.flex.isFullyPrivate) expect(state.flex.shootingType).toBe("akt");
  })
);

propTest(
  "parse -> serialize -> parse is idempotent for arbitrary junk params",
  property(junkParams, (junk) => {
    const params = toSearchParams(junk);
    const first = parsePricingUrl(params);
    const serialized = serializePricingUrl(new URL("https://reisinger.pictures/preise/"), first);
    expect(parsePricingUrl(serialized.searchParams)).toEqual(first);
  })
);

propTest(
  "serializePricingUrl owns only calculator keys, preserves foo/hash and omits defaults",
  property(junkParams, (junk) => {
    const state = parsePricingUrl(toSearchParams(junk));
    const source = new URL(
      "https://reisinger.pictures/preise/?foo=bar&keep=1&h=1&img=15&location=outdoor&student=false&extra=0#anker"
    );
    const result = serializePricingUrl(source, state);
    expect(result.searchParams.get("foo")).toBe("bar");
    expect(result.searchParams.get("keep")).toBe("1");
    expect(result.hash).toBe("#anker");
    expect(result.searchParams.get("tarif")).toBe(state.tariff);

    const defaults: Record<string, { value: string | number | boolean; isDefault: boolean }> = {
      h: { value: state.standard.hours, isDefault: state.standard.hours === 1 },
      img: { value: state.standard.images, isDefault: state.standard.images === 15 },
      location: { value: state.standard.location, isDefault: state.standard.location === "outdoor" },
      student: { value: state.standard.isStudent, isDefault: state.standard.isStudent === false },
      code: { value: state.standard.friendCode ? "friend" : "", isDefault: state.standard.friendCode === false },
      friend: {
        value: state.standard.friendCode && state.standard.isFriend,
        isDefault: !(state.standard.friendCode && state.standard.isFriend)
      },
      type: { value: state.flex.shootingType, isDefault: state.flex.shootingType === "portrait" },
      setup: { value: state.flex.setupType, isDefault: state.flex.setupType === "outdoor" },
      extra: { value: state.flex.extraImages, isDefault: state.flex.extraImages === 0 },
      private: {
        value: state.flex.shootingType === "akt" && state.flex.isFullyPrivate,
        isDefault: !(state.flex.shootingType === "akt" && state.flex.isFullyPrivate)
      }
    };
    for (const [key, { value, isDefault }] of Object.entries(defaults)) {
      if (isDefault) {
        expect(result.searchParams.has(key), `${key} must be absent at its default`).toBe(false);
      } else {
        expect(result.searchParams.get(key), `${key} must be serialized`).toBe(String(value));
      }
    }
    // The input URL object is not mutated.
    expect(source.searchParams.get("foo")).toBe("bar");
    expect(source.searchParams.has("tarif")).toBe(false);
  })
);

const validState = gen.record({
  tariff: gen.constantFrom("standard", "flex"),
  standard: gen.record({
    hours: gen.int({ min: 2, max: 16 }).map((halfHours) => halfHours / 2),
    images: gen.int({ min: 1, max: 50 }),
    location: gen.constantFrom("indoor", "outdoor"),
    isStudent: gen.bool(),
    isFriend: gen.bool(),
    friendCode: gen.bool()
  }),
  flex: gen.record({
    shootingType: gen.constantFrom("portrait", "couples", "akt"),
    setupType: gen.constantFrom("outdoor", "outdoor_flash", "indoor"),
    extraImages: gen.int({ min: 0, max: 30 }),
    isFullyPrivate: gen.bool()
  })
});

propTest(
  "switchPricingTariff: same-tariff is equal, non-target untouched, total images preserved in [15..45] band",
  property(validState, (state: PricingUrlState) => {
    expect(switchPricingTariff(state, state.tariff)).toEqual(state);

    const other = state.tariff === "standard" ? "flex" : "standard";
    const switched = switchPricingTariff(state, other);
    if (other === "flex") {
      expect(switched.standard).toEqual(state.standard);
      expect(switched.flex.extraImages).toBeGreaterThanOrEqual(0);
      expect(switched.flex.extraImages).toBeLessThanOrEqual(30);
    } else {
      expect(switched.flex).toEqual(state.flex);
      expect(switched.standard.images).toBeGreaterThanOrEqual(15);
      expect(switched.standard.images).toBeLessThanOrEqual(45);
    }

    if (state.tariff === "standard" && state.standard.images >= 15 && state.standard.images <= 45) {
      const roundTrip = switchPricingTariff(switchPricingTariff(state, "flex"), "standard");
      expect(roundTrip.standard.images).toBe(state.standard.images);
      expect(roundTrip.flex).toEqual(switched.flex);
    }
  })
);
